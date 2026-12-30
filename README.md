<p align="center">
  <img src="assets/icon.svg" alt="VANTIS logo" width="88" height="88">
</p>

<h1 align="center">VANTIS</h1>

<p align="center"><strong>Your digital twin for training, nutrition and body progress.</strong></p>

VANTIS is a mobile-first, offline-capable fitness Progressive Web App. It brings workouts, food, body measurements and recovery together around an interactive anatomical figure. Everything runs on your device: there is no backend, no account to create and no external API.

<p align="center">
  <img src="docs/welcome.png" alt="VANTIS welcome screen" width="300">
  &nbsp;&nbsp;
  <img src="docs/home.png" alt="VANTIS home screen with a sample profile for Alex" width="300">
</p>

<p align="center"><sub>Screenshots show a fresh account using a fictional profile.</sub></p>

## Features

- **Initial assessment:** guided setup covering body measurements, body fat estimate, training experience, goals, activity, sleep, diet, injuries and equipment. Optional progress photos can be added, and the profile can be edited later.
- **Interactive body:** a layered 2D SVG anatomical figure with front, side and back views. Zoom in, inspect individual muscles, and distinguish primary from secondary muscle activation. Separate views show estimated recovery, temporary post-workout pump and longer-term development, with a timeline and before-and-after comparison.
- **Workout tracking:** log weights, sets, repetitions, rest periods, effort, bodyweight exercises and cardio. Use the searchable exercise library, create custom exercises and routines, or describe a workout in plain text and confirm the parsed result.
- **Workout reports:** training volume, stimulated muscles, estimated calories, personal records, fatigue, recovery suggestions and targets for the next session.
- **Nutrition:** log food by text or manually, and track calories, macronutrients, fibre, water and available micronutrients. Save meals and favourite foods, and repeat previous entries. Targets adapt to goals and weight trends.
- **Body science:** estimated body composition, BMI, BMR, TDEE, one-rep maximums, strength ratios, training volume, sleep and recovery trends, and hypothetical projections.
- **Daily briefing and motivation:** a personalised daily briefing, XP and levels, muscle progression, missions, weekly challenges, achievements, rest-aware streaks and progress reports.
- **Installable and offline:** add VANTIS to your home screen and keep logging without a connection after the first load. Uses kilograms, centimetres and UK date and number conventions.

## Privacy

All personal data stays on your device in the browser's IndexedDB. VANTIS has no analytics, advertising or cloud sync, and it does not send your data to a server. You can choose to protect your data with a passcode during setup or in Settings. When a passcode is set, VANTIS encrypts your data and progress photos with AES-GCM, using a key derived from the passcode with PBKDF2-SHA-256. Without a passcode, data is stored locally without encryption.

- **Back up regularly.** There is no cloud copy. Clearing browser data, removing the app or losing your device can permanently erase your records. Use **Encrypted backup** in Settings to save a backup file, or **Plain JSON export** to download readable data.
- **Move between devices** by restoring a backup with **Restore from backup**.
- **Forgotten passcodes cannot be recovered.** Keep your backup password safe too.
- **Delete everything** from Settings to erase the data stored by the app in that browser.

Plain JSON exports are not encrypted, so store them securely. Data is separate for each browser and web origin; on iPhone, Safari and a home screen app may use separate storage.

## Health disclaimer

VANTIS provides evidence-based estimates and hypothetical projections for general fitness purposes. It is not medical advice, diagnosis or a substitute for professional guidance. Body composition, calories, fatigue and muscle development are approximations, and nutritional values are approximate.

## Tech stack

Vanilla HTML, CSS and JavaScript, SVG, IndexedDB, Web Crypto and a service worker. No runtime dependencies or external APIs. Node.js is used only to build the app.

## Quick start

From the repository root, with Bash and Node.js installed (Python 3 is optional for serving locally):

```bash
./build.sh
python3 -m http.server 8000 --directory public
```

Open <http://localhost:8000>. You can use any static server; serve the files over HTTP rather than opening `index.html` directly.

## Tests

```bash
python3 -m pip install -r tests/requirements.txt
python3 -m playwright install chromium
./build.sh
python3 tests/smoke_test.py
```

The smoke test starts a local server, uses a fresh mobile browser at 390×844, and checks onboarding, workout and food logging, persistence, passcode locking, exports, offline use and deletion.

- `python3 tests/smoke_test.py --url http://localhost:8000/` tests an existing server.
- `python3 tests/smoke_test.py --screenshots` regenerates the screenshots in `docs/`.

## Deploy and install

1. Run `./build.sh`.
2. Upload the **contents** of `public/` to any static HTTPS host, such as GitHub Pages, Netlify, Cloudflare Pages or your own web server.
3. On iPhone, open the HTTPS address in **Safari**, tap **Share**, then **Add to Home Screen**. Launch VANTIS from the new icon to use it full-screen.

HTTPS, or localhost for development, is required for service workers and Web Crypto. All asset paths are relative, so VANTIS can be hosted at a domain root or in a subdirectory.

The build optionally accepts `SITE_URL`, which sets the link shown if the app cannot run JavaScript. By default that link is relative:

```bash
SITE_URL=https://fitness.example.com/ ./build.sh
```

## Project structure

```text
VANTIS/
├── src/                  App source: JavaScript, style.css and shell.html
├── assets/               App icons and the source icon.svg
├── fonts/                Self-hosted fonts and their licences
├── scripts/render_icon.py Optional script to regenerate PNG icons
├── tests/                Playwright smoke test
├── docs/                 README screenshots
├── build.sh              Builds the deployable app into public/ (git-ignored)
├── manifest.webmanifest  PWA manifest
└── sw.js                 Service worker for offline caching
```

## Roadmap

- **3D body model:** a future, fully rotatable 3D anatomical model. The current body is a 2D SVG figure.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for development instructions.

## Licence

VANTIS is released under the [MIT Licence](LICENSE). The bundled fonts are available under the SIL Open Font License 1.1; see [THIRD_PARTY.md](THIRD_PARTY.md).
