// Level-aware pre-render asset loader and exception-isolation helpers.
// Ensures each level's assets finish loading and validating through a bounded
// concurrency queue (preventing simultaneous fetch timeouts under load) before
// the first rendered frame, with graceful fallbacks when an optional asset fails.

export function validateRenderable(obj) {
  if (!obj || typeof obj !== 'object') return { ok: false, reason: 'missing-object' };
  const p = obj.position;
  const s = obj.scale;
  if (p && ![p.x, p.y, p.z].every(Number.isFinite)) return { ok: false, reason: 'non-finite-position' };
  if (s && ![s.x, s.y, s.z].every((v) => Number.isFinite(v) && v !== 0)) return { ok: false, reason: 'invalid-scale' };
  let badGeom = false;
  if (typeof obj.traverse === 'function') {
    obj.traverse((child) => {
      if (badGeom || !child?.isMesh) return;
      const pos = child.geometry?.attributes?.position;
      if (!pos || pos.count <= 0) { badGeom = true; return; }
      const arr = pos.array;
      if (arr && arr.length >= 3) {
        // Sample start/mid/end for NaN/Infinity without paying full O(N) on huge meshes.
        for (const i of [0, Math.floor(arr.length / 2), arr.length - 1]) {
          if (!Number.isFinite(arr[i])) { badGeom = true; break; }
        }
      }
    });
  }
  if (badGeom) return { ok: false, reason: 'corrupt-geometry' };
  return { ok: true, reason: null };
}

export function safeAttach(parent, obj, fallbackFn = null) {
  const check = validateRenderable(obj);
  if (check.ok && parent && typeof parent.add === 'function') {
    try {
      parent.add(obj);
      return { ok: true, usedFallback: false, object: obj };
    } catch (err) {
      return { ok: false, usedFallback: false, reason: String(err?.message || err) };
    }
  }
  if (typeof fallbackFn === 'function') {
    try {
      const fb = fallbackFn(check.reason);
      if (fb && parent && typeof parent.add === 'function') parent.add(fb);
      return { ok: Boolean(fb), usedFallback: true, reason: check.reason, object: fb || null };
    } catch (err) {
      return { ok: false, usedFallback: true, reason: String(err?.message || err), object: null };
    }
  }
  return { ok: false, usedFallback: false, reason: check.reason, object: null };
}

function withTimeout(promise, ms, label) {
  if (!Number.isFinite(ms) || ms <= 0) return promise;
  return new Promise((resolve, reject) => {
    const id = setTimeout(() => reject(new Error(`Preload timeout after ${ms}ms: ${label}`)), ms);
    Promise.resolve(promise).then(
      (v) => { clearTimeout(id); resolve(v); },
      (e) => { clearTimeout(id); reject(e); },
    );
  });
}

// Run a bounded-concurrency preload batch before rendering a level.
// Items: [{ key, load: () => Promise<any>, required?: boolean, fallback?: () => any }]
export async function preloadLevelAssets(items, {
  maxConcurrent = 3,
  timeoutMs = 15000,
  retries = 1,
  onProgress = null,
  signal = null,
} = {}) {
  const list = Array.isArray(items) ? items.filter((it) => it && typeof it.load === 'function') : [];
  const total = list.length;
  const loaded = new Map();
  const failed = [];
  const fallbacks = [];
  let done = 0;
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const limit = Math.max(1, Math.min(8, Math.floor(maxConcurrent) || 3));

  const runOne = async (item) => {
    if (signal?.aborted) {
      failed.push({ key: item.key, reason: 'aborted', required: !!item.required });
      return;
    }
    let lastErr = null;
    for (let attempt = 0; attempt <= Math.max(0, retries); attempt++) {
      if (signal?.aborted) { lastErr = new Error('aborted'); break; }
      try {
        const res = await withTimeout(item.load(), timeoutMs, item.key);
        if (res === null || res === undefined) throw new Error('empty asset result');
        loaded.set(item.key, res);
        lastErr = null;
        break;
      } catch (err) {
        lastErr = err;
        if (attempt < retries) {
          await new Promise((r) => setTimeout(r, 80 * (attempt + 1)));
        }
      }
    }
    if (lastErr) {
      failed.push({ key: item.key, reason: String(lastErr?.message || lastErr), required: !!item.required });
      if (typeof item.fallback === 'function') {
        try {
          const fb = item.fallback(lastErr);
          if (fb !== undefined && fb !== null) {
            loaded.set(item.key, fb);
            fallbacks.push(item.key);
          }
        } catch (fbErr) {
          failed.push({ key: item.key + ':fallback', reason: String(fbErr?.message || fbErr), required: false });
        }
      }
    }
    done++;
    if (typeof onProgress === 'function') {
      try { onProgress({ done, total, key: item.key, ok: !lastErr, pct: total ? done / total : 1 }); } catch (_) { /* ignore UI observer error */ }
    }
  };

  let cursor = 0;
  const workers = Array.from({ length: Math.min(limit, Math.max(1, total)) }, async () => {
    while (cursor < total) {
      const idx = cursor++;
      await runOne(list[idx]);
    }
  });
  await Promise.all(workers);

  const requiredFailed = failed.filter((f) => f.required);
  const elapsedMs = (typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0;
  return {
    ready: requiredFailed.length === 0 && !signal?.aborted,
    total,
    done,
    loaded,
    failed,
    fallbacks,
    elapsedMs,
  };
}
