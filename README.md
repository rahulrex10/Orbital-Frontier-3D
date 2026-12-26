# Orbital Frontier 3D · The Hollow Gate

A landscape flight game built around coasting past a moving moon. Explore three districts, escort Atlas, choose a rescue route, compare two relay records and restore the gate network across twelve short missions.

![Orbital Frontier main menu](docs/home.png)

[Watch Orbit Practice](docs/orbit.mp4) · 7.4 seconds of gameplay, captured at a fixed 15 frames per second. The pilot coasts past the moon, steers, boosts and brakes. This clip shows simulation time and does not benchmark device performance.

## Play locally

Use Flutter 3.32.8 with Dart 3.8, Node.js 22 or newer, npm and Python 3. From the repository root run

```sh
npm ci
flutter pub get
npm run build
python3 tools/play.py
```

Open the address printed by the launcher. Use a browser with WebGL 2 and hardware acceleration. No application server, external game assets or account is required. Serve the build from the root of its own origin. Progress is local to that origin.

## Flight controls

- Choose **Start Flight → Launch**. Tap a marker to guide the ship toward it. Tap open space to plot a detour around the moon. Drag the stick or press WASD for manual thrust. Release to coast.
- **Brake** (B) slows the craft. **Boost** (space) spends charge for a forward impulse. At rank three, hold brake and steer to rotate while carrying momentum.
- Hold **Pulse** (F) near the patrol or a vulnerable guardian. Hold **Link** (E) inside a scan or rescue ring at safe speed. Wait for FINAL before crossing. Escape opens the pause screen.
- **Hangar → Orbit Practice** starts a free flight with near-circular initial velocity relative to the moon. Cyan dots predict an unpowered coast. Gold dots point to an objective and do not account for obstacles.
- Drag the hangar ship to inspect its hull. Earn one credit on first completion of each mission from 2 through 11. Buy and swap plating, capacitor, fins, boost efficiency and scanner modules. Checkpoints track the last completed objective. Mission replay cannot farm credits.

![Flight over Nocturne](docs/dock.png)

## How the game works

The scene uses Blender meshes with Three.js and WebGL 2. Flutter Web provides the UI, touch controls, mission state and a fixed-step Dart simulation. The camera is orthographic. Like the design bible, steering is constrained to a plane while models rotate and bank in 3D. Distant towers, planet rings and fragments provide visual depth and have no colliders. The moon, arena boundaries, objective rings and encounter zones use gameplay colliders.

- **blender/Frontier.blend** contains 17 named models. **tools/models.py** builds their geometry and materials with Blender Python. The game loads **web/frontier.glb** directly. The file contains six ships, six helmet busts, three districts, one guardian and one moon. The planet atmosphere, cloud bands and star field are computed in **scene/renderer.js**. No image textures or illustrated backgrounds are used. The launcher icons come from a Blender gate render.
- **lib/orbit.dart** integrates a prescribed moving gravity source using velocity Verlet. **lib/flight.dart** applies controls, collision response and mission rules at 60 Hz. The reference tests check analytic circular motion and a constant-velocity flyby. The campaign moon follows an animated ephemeris. This is an arcade simulation in scaled units, not a full solar-system model.
- **assets/story.json** holds editable objectives and dialogue. **lib/main.dart** owns ranks, medals, equipment, saves, pause and the archive decision. **lib/art.dart** draws the flight instruments over the 3D scene.

## Build models and test

Blender 4.3.2 is needed only to regenerate the assets. The generator overwrites both the Blender scene and GLB. Save any manual work separately.

```sh
blender -b -t 4 --python-exit-code 1 -P tools/models.py
python3 tools/check_meshes.py
flutter analyze
flutter test
```

After building the web release, install Python Playwright and Chromium to run `python3 tools/smoke.py`. The script starts a loopback-only server, exercises the release with touch input, and writes screenshots under build/screens. It expects Chromium at /usr/bin/chromium.

## Android development

The standalone Gradle project in **mobile/** embeds the bundled game in Android WebView and serves its assets locally. Build the web release first. With Android SDK 35, JDK 17 and a current WebGL 2 capable System WebView, run

```sh
cd mobile
./gradlew assembleDebug
```

The expected output is app/build/outputs/apk/debug/app-debug.apk. The Android host is unverified on device. No release signing configuration is included. This prototype has short encounters, helmet portraits and text dialogue. Full-length cutscenes, voice acting, full-body character rigs and unrestricted six-axis flight are outside this version.

Three.js licensing is in web/THREE-LICENSE.txt. Barlow and Roboto font licenses are in assets/.
