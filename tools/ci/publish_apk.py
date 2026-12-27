"""Publish verified branch builds or update a same-repository PR's download card."""
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import sys
from urllib.parse import quote

APK = 'Orbital-Frontier-3D-debug.apk'
MARKER = '<!-- orbital-frontier:android-preview -->'


def tag_for(branch):
    if branch == 'main':
        return 'apk-main'
    # Slashes, case and punctuation must not alias another branch or main.
    slug = re.sub('[^a-z0-9]+', '-', branch.lower()).strip('-')[:55] or 'branch'
    return f'apk-{slug}-{hashlib.sha256(branch.encode()).hexdigest()[:12]}'


def gh(*args, **kwargs):
    return subprocess.run(['gh', *args], check=True, **kwargs)


def api(path, *args, optional=False):
    result = subprocess.run(['gh', 'api', f'repos/{os.environ["GH_REPO"]}/{path}', *args],
                            capture_output=True, text=True)
    if result.returncode:
        if optional and 'HTTP 404' in result.stderr:
            return None
        sys.exit(result.stderr)
    return json.loads(result.stdout)


def summary(text):
    with open(os.environ['GITHUB_STEP_SUMMARY'], 'a') as report:
        print(text, file=report)


def publish(branch, tag, link, repo_url):
    sha = os.environ['GITHUB_SHA']
    # Only the branch head may update its rolling release, even on a manual re-run.
    asset = api('actions/artifacts/' + os.environ['APK_ID'])
    if (asset['workflow_run']['id'] != int(os.environ['GITHUB_RUN_ID'])
            or asset['name'] != APK or asset['expired']):
        sys.exit('Unexpected Android artifact')
    # Raw Actions artifact, never unpack or execute it in this privileged job.
    with open(APK, 'wb') as dest:
        gh('api', f'repos/{os.environ["GH_REPO"]}/actions/artifacts/{asset["id"]}/zip', stdout=dest)
    digest = hashlib.sha256(Path(APK).read_bytes()).hexdigest()
    if asset['digest'] != 'sha256:' + digest:
        sys.exit('Downloaded APK failed the Actions digest check')

    release = api(f'releases/tags/{tag}', optional=True)
    ref = api(f'git/ref/tags/{tag}', optional=True)
    if (release and MARKER not in (release['body'] or '')) or (ref and not release):
        sys.exit(f'Refusing to replace an unmanaged release or tag: {tag}')
    head = api('git/ref/heads/' + quote(branch, safe='/'), optional=True)
    if not head or head['object']['sha'] != sha:
        summary('A newer push superseded this build. The existing release is unchanged.')
        return

    label = branch.replace('`', '').replace('@', '＠')
    title = f'Android debug · {label}'
    body = (f'{MARKER}\n[**Download Android APK**]({link})\n\n'
            f'Latest successful debug build of `{label}` for Android 8.0 or later. '
            f'[Source {sha[:8]}]({repo_url}/commit/{sha}) · '
            f'[Actions run]({repo_url}/actions/runs/{os.environ["GITHUB_RUN_ID"]})\n\n'
            f'This preview uses a debug signing key. A new build can have a different key. '
            f'Uninstalling an older build removes its local saves.\n\nSHA-256 `{digest}`')
    options = ['--title', title, '--notes', body]
    if branch != 'main':
        options += ['--prerelease', '--latest=false']
    else:
        options += ['--latest']
    if not release:
        gh('release', 'create', tag, APK, '--target', sha, *options)
    else:
        gh('release', 'upload', tag, APK, '--clobber')
        if ref and ref['object']['sha'] != sha:
            api(f'git/refs/tags/{tag}', '--method', 'PATCH', '-f', f'sha={sha}', '-F', 'force=true')
        gh('release', 'edit', tag, *options)
    summary(f'### Public Android build\n[Download {APK}]({link}) · [Release]({repo_url}/releases/tag/{tag})')


def review(pr, link, repo_url):
    number = pr['number']
    live = api(f'pulls/{number}')
    if (live['state'] != 'open' or live['head']['sha'] != pr['head']['sha']
            or live['head']['repo']['full_name'] != os.environ['GH_REPO']):
        return
    body = (f'{MARKER}\n### Android preview\n'
            f'[Download the latest successful branch APK]({link}) · '
            f'[Build details]({repo_url}/actions/runs/{os.environ["GITHUB_RUN_ID"]})\n\n'
            'The public link updates when the branch build passes. '
            f'For the tested merge of `{pr["head"]["sha"][:8]}`, '
            f'[download the Actions artifact]({os.environ["APK_URL"]}) while signed in.')
    comments = api(f'issues/{number}/comments?per_page=100', '--paginate', '--slurp')
    old = next((c for page in comments for c in page
                if c['user']['login'] == 'github-actions[bot]' and c['body'].startswith(MARKER)), None)
    endpoint = f'issues/comments/{old["id"]}' if old else f'issues/{number}/comments'
    api(endpoint, '--method', 'PATCH' if old else 'POST', '-f', 'body=' + body)
    summary(body)


if __name__ == '__main__':
    event = json.loads(Path(os.environ['GITHUB_EVENT_PATH']).read_text())
    pr = event.get('pull_request')
    branch = pr['head']['ref'] if pr else os.environ['GITHUB_REF_NAME']
    tag = tag_for(branch)
    url = os.environ['GITHUB_SERVER_URL'] + '/' + os.environ['GH_REPO']
    link = f'{url}/releases/download/{tag}/{APK}'
    if pr:
        review(pr, link, url)
    else:
        publish(branch, tag, link, url)
