#!/usr/bin/env python3
"""Render PNG app icons from assets/icon.svg. Requires Playwright and Chromium."""
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "assets"


def main():
    svg = (ASSETS / "icon.svg").read_text(encoding="utf-8")
    with sync_playwright() as p:
        browser = p.chromium.launch()
        try:
            for size in (180, 192, 512):
                page = browser.new_page(viewport={"width": size, "height": size}, device_scale_factor=1)
                page.set_content(
                    f'<html><body style="margin:0;background:transparent">'
                    f'<div style="width:{size}px;height:{size}px">'
                    f'{svg.replace("<svg ", "<svg width=\"100%\" height=\"100%\" ", 1)}'
                    f'</div></body></html>'
                )
                page.screenshot(path=str(ASSETS / f"icon-{size}.png"), omit_background=False)
                page.close()
        finally:
            browser.close()


if __name__ == "__main__":
    main()
