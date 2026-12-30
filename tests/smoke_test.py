#!/usr/bin/env python3
"""Mobile browser smoke test. Run ./build.sh first, then python3 tests/smoke_test.py."""
import argparse
import functools
import http.server
import json
import threading
from pathlib import Path
from urllib.parse import urljoin
from urllib.request import urlopen

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / "public"
PIN = "246810"


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format, *args):
        pass


def run(base_url, screenshots):
    errors = []
    external = []

    def check(label):
        print(f"PASS: {label}", flush=True)

    def fetch(path):
        with urlopen(urljoin(base_url, path), timeout=10) as response:
            assert response.status == 200, path
            return response.read()

    manifest = json.loads(fetch("manifest.webmanifest"))
    assert manifest["short_name"] == "VANTIS"
    assert manifest["display"] == "standalone"
    for icon in manifest["icons"]:
        assert fetch(icon["src"]).startswith(b"\x89PNG"), icon["src"]
    assert b"service worker" in fetch("sw.js").lower()
    check("manifest, icons and service worker are served")

    with sync_playwright() as p:
        browser = p.chromium.launch()
        try:
            ctx = browser.new_context(
                viewport={"width": 390, "height": 844},
                device_scale_factor=2,
                is_mobile=True,
                has_touch=True,
                accept_downloads=True,
                reduced_motion="reduce",
            )
            pg = ctx.new_page()
            pg.set_default_timeout(15000)
            pg.on("console", lambda m: errors.append(f"console {m.type}: {m.text}") if m.type in ("error", "warning") else None)
            pg.on("pageerror", lambda e: errors.append(f"pageerror: {e}"))

            def track(request):
                if request.url.startswith(("http://", "https://")) and not request.url.startswith(base_url):
                    external.append(request.url)

            pg.on("request", track)

            def capture(name):
                if screenshots:
                    pg.evaluate("document.fonts.ready")
                    pg.evaluate("window.scrollTo(0, 0)")
                    pg.wait_for_timeout(1200)
                    (ROOT / "docs").mkdir(exist_ok=True)
                    pg.screenshot(path=str(ROOT / "docs" / name), animations="disabled")

            def next_step():
                pg.click('.foot [data-obnav="1"]')

            def choose(field, value):
                pg.click(f'[data-ob="{field}"][data-v="{value}"]')

            def nav(view):
                pg.click(f'.nav [data-go="{view}"]')
                assert pg.locator(f"#s-{view}").is_visible()

            def enter_pin(pin):
                for digit in pin:
                    pg.click(f'#lock [data-k="{digit}"]')

            def unlocked():
                pg.wait_for_function("() => document.querySelector('#nav').style.display !== 'none' && !document.querySelector('#lock').classList.contains('on') && Vault.state && Vault.state.profile")

            def assert_data(workouts=True):
                state = pg.evaluate("() => ({name: Vault.state.profile.name, workouts: Vault.state.workouts.length, foods: Vault.state.foods.length})")
                assert state["name"] == "Alex", state
                assert state["workouts"] == (1 if workouts else 0), state
                if workouts:
                    assert state["foods"] == 3, state
                else:
                    assert state["foods"] == 0, state
                    assert pg.evaluate("Vault.state.photos.length") == 0

            def assert_welcome():
                pg.wait_for_selector('#s-ob [data-obnav="1"]', state="visible")
                assert pg.is_visible("#s-ob")
                assert not pg.is_visible("#nav")
                assert pg.evaluate("kvGet('state').then(v => v == null)")

            pg.goto(base_url)
            assert_welcome()
            capture("welcome.png")
            check("empty state shows the welcome screen")

            pg.click('[data-obnav="1"]')
            pg.fill('[data-obf="name"]', "Alex")
            pg.fill('[data-obf="age"]', "30")
            choose("sex", "male")
            next_step()
            pg.fill('[data-obf="height"]', "175")
            pg.fill('[data-obf="weight"]', "75")
            next_step()
            choose("bf", "18")
            next_step()
            pg.fill('[data-obf="meas.waist"]', "80")
            next_step()
            choose("experience", "intermediate")
            pg.fill('[data-obf="lifts.bench"]', "70")
            next_step()
            choose("shape", "athletic")
            choose("fatDist", "midsection")
            next_step()
            choose("goal", "muscle")
            choose("physiqueGoal", "muscular")
            next_step()
            choose("activity", "moderate")
            next_step()
            choose("sleepQuality", "good")
            next_step()
            choose("diet", "halal")
            next_step()
            pg.click('[data-inj="none"]')
            next_step()
            pg.click('[data-eq="gym"]')
            next_step()
            pg.click('.foot [data-obnav="skip"]')
            next_step()
            pg.wait_for_timeout(300)
            next_step()
            unlocked()
            assert_data(workouts=False)
            assert pg.locator("#s-body svg.bodysvg").count() > 0
            capture("home.png")
            check("onboarding creates an empty personalised account")

            nav("train")
            pg.fill("#nlText", "Bench press 70kg 3 sets of 10, incline dumbbell press 24kg each 3 sets of 8 and 7 pull-ups")
            pg.click("#nlParse")
            pg.click("#nlSave")
            pg.wait_for_selector("#repClose", state="visible")
            assert pg.evaluate("Vault.state.workouts.length") == 1
            assert pg.evaluate("Vault.state.workouts[0].exercises.length") == 3
            pg.click("#repClose")
            pg.wait_for_timeout(300)
            if pg.locator("#celClose").is_visible():
                pg.click("#celClose")
            check("text workout logging")

            nav("fuel")
            pg.fill("#foodText", "2 eggs, 100g chicken breast, banana")
            pg.click("#foodParse")
            pg.click("#foodSave")
            pg.wait_for_function("Vault.state.foods.length === 3")
            check("text food logging")

            for view in ("science", "you", "body"):
                nav(view)
            pg.evaluate("saveNow()")
            pg.reload()
            unlocked()
            assert_data()
            check("workouts and food persist after reload")

            pg.click("#settingsBtn")
            pg.click("#pinToggle")
            enter_pin(PIN)
            enter_pin(PIN)
            pg.wait_for_function("() => Vault.meta && Vault.meta.locked && !document.querySelector('#lock').classList.contains('on')")
            stored = pg.evaluate("kvGet('state')")
            assert set(stored) == {"iv", "ct"}, stored.keys()
            assert "Alex" not in json.dumps(stored)

            pg.click("#settingsBtn")
            pg.click("#lockNow")
            pg.wait_for_selector("#lock", state="visible")
            enter_pin(PIN)
            unlocked()

            pg.reload()
            pg.wait_for_selector("#lock", state="visible")
            enter_pin("111111")
            pg.wait_for_function("document.querySelector('#lock').textContent.includes('Wrong passcode')")
            assert pg.is_visible("#lock")
            enter_pin(PIN)
            unlocked()
            assert_data()
            check("encrypted storage, manual lock, rejected wrong passcode and unlock")

            pg.click("#settingsBtn")
            with pg.expect_download() as download:
                pg.click("#expPlain")
            exported = json.loads(Path(download.value.path()).read_text(encoding="utf-8"))
            assert exported["app"] == "VANTIS"
            assert exported["state"]["profile"]["name"] == "Alex"
            assert len(exported["state"]["workouts"]) == 1
            assert len(exported["state"]["foods"]) == 3

            pg.click("#expEnc")
            pg.fill("#bkPw", "test-backup-password")
            with pg.expect_download() as download:
                pg.click("#bkGo")
            encrypted = json.loads(Path(download.value.path()).read_text(encoding="utf-8"))
            assert encrypted["encrypted"] is True
            assert encrypted["ct"] and encrypted["iv"] and encrypted["salt"]
            assert "state" not in encrypted
            check("plain JSON export and encrypted backup")

            pg.evaluate("saveNow()")
            pg.evaluate("navigator.serviceWorker.ready.then(() => true)")
            pg.reload()
            pg.wait_for_selector("#lock", state="visible")
            assert pg.evaluate("!!navigator.serviceWorker.controller")
            cached = pg.evaluate("""async () => {
                const keys = await caches.keys();
                const out = [];
                for (const key of keys) {
                    const cache = await caches.open(key);
                    for (const req of await cache.keys()) out.push(new URL(req.url).pathname);
                }
                return out;
            }""")
            for asset in ("index.html", "manifest.webmanifest", "fonts/manrope.woff2", "fonts/orbitron.woff2"):
                assert any(path.endswith("/" + asset) for path in cached), asset
            ctx.set_offline(True)
            pg.reload()
            pg.wait_for_selector("#lock", state="visible")
            enter_pin(PIN)
            unlocked()
            assert_data()
            ctx.set_offline(False)
            check("service worker cache and offline reload")

            pg.click("#settingsBtn")
            pg.click("#wipeBtn")
            pg.click('#sheetPanel [data-c="1"]')
            pg.wait_for_function("document.querySelector('#sheetPanel').textContent.includes('Are you sure?')")
            pg.click('#sheetPanel [data-c="1"]')
            pg.wait_for_timeout(500)
            assert_welcome()
            pg.reload()
            assert_welcome()
            assert pg.evaluate("kvGet('meta').then(v => v == null)")
            assert pg.evaluate("""async () => {
                const db = await idb();
                return await new Promise(resolve => {
                    const req = db.transaction(STORE).objectStore(STORE).count();
                    req.onsuccess = () => resolve(req.result);
                });
            }""") == 0
            check("delete all data returns to the empty welcome screen")

            assert not external, f"Unexpected external requests: {external}"
            assert not errors, f"Browser errors or warnings: {errors}"
            check("no console errors or warnings and no external requests")
        finally:
            if errors:
                print("Browser messages:", *errors, sep="\n", flush=True)
            browser.close()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--url", help="Use an already running server instead of starting one locally")
    parser.add_argument("--screenshots", action="store_true", help="Regenerate the README screenshots in docs/")
    args = parser.parse_args()

    if args.url:
        run(args.url if args.url.endswith("/") else args.url + "/", args.screenshots)
        return

    if not (PUBLIC / "index.html").is_file():
        parser.error("Build output not found. Run ./build.sh first.")
    handler = functools.partial(QuietHandler, directory=str(PUBLIC))
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    try:
        run(f"http://127.0.0.1:{server.server_address[1]}/", args.screenshots)
    finally:
        server.shutdown()
        server.server_close()


if __name__ == "__main__":
    main()
