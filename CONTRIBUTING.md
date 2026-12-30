# Contributing to VANTIS

Contributions are welcome. For a larger change, open an issue first to discuss the approach.

## Development

1. Edit the files in `src/`, or the manifest and service worker at the repository root. Do not edit generated files in `public/`.
2. Run `./build.sh`.
3. Serve the result with `python3 -m http.server 8000 --directory public`.
4. Run `python3 tests/smoke_test.py`. See the [README](README.md#tests) for test setup.

When releasing changes to users, change the `CACHE` name in `sw.js` so installed apps replace their cached assets.

If you change `assets/icon.svg`, regenerate the PNG icons with `python3 scripts/render_icon.py` and commit the results.

## Guidelines

- Keep VANTIS local-first, with no required backend, paid API or external runtime dependency.
- Use deterministic calculations where possible, and label estimates and projections clearly.
- Preserve existing IndexedDB data, or provide a migration for stored data.
- Check interface changes at mobile widths, especially 390×844.
- Use fictional data in tests, screenshots and bug reports. Never share real health data, backups or credentials.
- Submit focused pull requests that describe what changed and how you tested it.

By contributing, you agree that your contributions are licensed under the [MIT Licence](LICENSE).
