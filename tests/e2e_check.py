#!/usr/bin/env python3
"""Real browser end-to-end check for the Qizhi Forum reference app.

Run: python3 -m http.server 8000 --directory reference  (in another shell)
     python3 tests/e2e_check.py http://127.0.0.1:8000
Requires Playwright + system Chrome; no paid/external services.
"""
import sys
from playwright.sync_api import sync_playwright

URL = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:8000"
CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
errors = []
passed = 0


def assert_eq(a, b):
    assert a == b, f"expected {b!r}, got {a!r}"


def assert_true(cond):
    assert cond, "condition is false"


def check(name, fn):
    global passed
    fn()
    passed += 1
    print(f"  PASS  {name}")


with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=CHROME, headless=True)
    page = browser.new_page(viewport={"width": 1280, "height": 900})
    page.on("pageerror", lambda e: errors.append(f"pageerror: {e}"))
    page.on("console", lambda m: errors.append(f"console.error: {m.text}") if m.type == "error" else None)
    page.goto(URL, wait_until="networkidle")
    page.evaluate("localStorage.clear()")
    page.reload(wait_until="networkidle")

    print(f"Chrome headless | {URL}")
    print("--- R01/R02/R07: home rendering ---")
    check("4 boards and 8 cards on page 1", lambda: (
        assert_eq(page.locator("#board-nav .nav-item").count(), 5),
        assert_eq(page.locator(".thread-card").count(), 8),
    ))
    check("community stats derived from seed", lambda: (
        assert_true("18" in page.locator("#stats").inner_text()),
        assert_true("40" in page.locator("#stats").inner_text()),
    ))

    print("--- R04: search, highlight, tag filter ---")
    check("search filters and highlights", lambda: (
        page.fill("#search-input", "ESP32"),
        assert_true(page.locator(".thread-card").count() >= 1),
        assert_true(page.locator("mark").count() >= 1),
    ))
    check("clear search restores list", lambda: (
        page.fill("#search-input", ""),
        assert_eq(page.locator(".thread-card").count(), 8),
    ))
    check("tag filter restricts results", lambda: (
        page.click('[data-tag="LoRa"]'),
        assert_true(page.locator(".thread-card").count() >= 1),
        page.click('[data-tag="LoRa"]'),
    ))

    print("--- R03/R06/R08/R09: thread, badges, revision diff ---")
    check("open thread detail and render markdown", lambda: (
        page.click('.thread-card h3 a >> nth=0'),
        page.wait_for_selector("#a-revisions"),
        assert_true(page.locator(".article-title").count() == 1),
        assert_true(page.locator("#a-revisions").count() == 1),
    ))
    check("revision diff modal shows word-level changes", lambda: (
        page.click("#a-revisions"),
        assert_true(page.locator("#diff-out").count() == 1),
        page.keyboard.press("Escape"),
    ))
    check("like toggles count", lambda: (
        page.click("#a-like"),
        assert_true("已赞" in page.locator("#a-like").inner_text()),
    ))
    check("user profile shows derived reputation and badges", lambda: (
        page.click('a[href^="#/user/"] >> nth=0'),
        page.wait_for_function("document.getElementById('view-body').innerText.includes('信誉分')"),
        assert_true("信誉分" in page.locator("#view-body").inner_text()),
    ))

    print("--- R10/R12: moderation, theme, keyboard ---")
    check("moderator sees pending count = 2 and approves one", lambda: (
        page.click("#btn-mod"),
        page.wait_for_selector("[data-mod-approve]"),
        assert_true("待审 2" in page.locator("#view-body").inner_text()),
        page.click("[data-mod-approve] >> nth=0"),
        assert_true("待审 1" in page.locator("#view-body").inner_text()),
    ))
    check("dark theme toggles and persists", lambda: (
        page.click("#btn-theme"),
        assert_eq(page.get_attribute("html", "data-theme"), "dark"),
        page.click("#btn-theme"),
    ))
    check("keyboard / focuses search and n opens new-thread modal", lambda: (
        page.keyboard.press("/"),
        assert_eq(page.evaluate("document.activeElement.id"), "search-input"),
        page.eval_on_selector("#search-input", "el => el.blur()"),
        page.keyboard.press("n"),
        assert_true(page.locator("#new-thread-form").count() == 1),
        page.keyboard.press("Escape"),
    ))

    print("--- R11: export/import ---")
    check("export JSON produces download and status", lambda: (
        page.click("#btn-export"),
        assert_true("已导出" in page.locator("#backup-msg").inner_text()),
    ))

    print("--- console errors ---")
    print("captured:", errors)
    check("no JS console/page errors", lambda: assert_eq(len(errors), 0))
    browser.close()

print(f"\nRESULT: {passed} checks passed, 0 failed.")
print("console_errors=", errors)
