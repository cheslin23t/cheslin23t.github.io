"""Optional local Chromium checks. Requires Playwright for Python."""
import os
import subprocess
import sys
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]


def check_access(page, base):
    """Use contradictory session data to check both permission conditions."""
    allowed = base + "/go/"
    for signed_in, permitted in [(False, True), (True, False), (True, True)]:
        def session(route):
            tools = [base + "/calendar/"]
            if permitted:
                tools.append(allowed)
            route.fulfill(json={"authenticated": signed_in, "toolUrls": tools})

        page.route("**/site-auth/session", session)
        page.goto(base + "/")
        if signed_in:
            expect(page.locator(".account-tools")).to_have_js_property("hidden", False)
        else:
            expect(page.locator("[data-account-login]")).to_be_visible()
        count = int(signed_in and permitted)
        expect(page.locator(f'a[href="{allowed}"]')).to_have_count(count)
        page.get_by_role("button", name="Quick search").click()
        page.locator('[aria-label="Search commands"]').fill("Ches Links")
        results = page.locator('#ches-keys-dialog [role="option"]')
        expect(results).to_have_count(count)
        page.keyboard.press("Escape")
        page.unroute("**/site-auth/session", session)


def check_printed(page, base, touch):
    """Exercise the real form fields without touching a customer or backend."""
    def activate(control):
        if touch:
            control.tap()
        else:
            control.click()

    page.goto(base + "/projects/printed/")
    page.locator('[aria-controls="storefront-screen"]').focus()
    page.keyboard.press("ArrowRight")
    expect(page.locator("#order-screen")).to_be_visible()
    activate(page.locator("#order-screen [data-zoom]"))
    if touch:
        size = page.get_by_role("button", name="Actual size")
        activate(size)
        expect(size).to_have_attribute("aria-pressed", "true")
        assert page.locator(".viewer-frame img").evaluate("e => e.clientWidth === e.naturalWidth")
        activate(size)
        expect(size).to_have_attribute("aria-pressed", "false")
    page.keyboard.press("ArrowRight")
    expect(page.locator(".viewer-nav [role=status]")).to_have_text("Dashboard")
    page.keyboard.press("Escape")
    expect(page.locator("#dashboard-screen [data-zoom]")).to_be_focused()

    root = base + "/projects/printed/storefront/"
    requests = []

    def record(request):
        if request.frame != page.main_frame or request.method != "GET" or request.post_data:
            requests.append((request.method, request.url))

    page.on("request", record)
    activate(page.locator("#launch-store"))
    frame = page.frame_locator("#store-demo iframe")
    activate(frame.locator("#open-order-form"))
    for name, value in [("fullName", "Example"), ("email", "sample"),
                        ("thingiverseUrl", "1244"), ("budget", "24")]:
        frame.locator(f'[name="{name}"]').fill(value)
    submit = frame.locator('[type="submit"]')
    status = frame.locator("#order-status")
    activate(submit)
    expect(status).to_be_visible()
    frame.locator("#customModelAddon").select_option("yes")
    expect(frame.locator("#basic-url")).to_be_disabled()
    expect(status).to_be_hidden()
    frame.locator("#modelImage").fill("https://example.com/test")
    frame.locator("#modelDetails").fill("A sample part")
    frame.locator("#modelSize").fill("30 mm")
    activate(submit)
    expect(status).to_be_visible()
    page.keyboard.press("Escape")
    expect(page.locator("#store-demo")).to_be_hidden()
    expect(page.locator("#launch-store")).to_be_focused()
    activate(page.locator('[aria-controls="order-screen"]'))
    activate(page.locator("#launch-store"))
    expect(frame.locator("#order-form")).to_be_visible()
    expect(frame.locator('[name="fullName"]')).to_have_value("")
    activate(page.locator("#store-demo [data-close]"))
    expect(page.locator("#store-demo")).to_be_hidden()
    page.remove_listener("request", record)
    resources = {root + file for file in ("", "bootstrap.min.css", "fonts.css", "printed.css")}
    assert requests and all(verb == "GET" and url in resources for verb, url in requests), requests


def run(browser, base, touch):
    context = browser.new_context(
        viewport={"width": 390 if touch else 1440, "height": 860},
        is_mobile=touch, has_touch=touch, reduced_motion="reduce",
        color_scheme="light" if touch else "dark",
    )
    # Fail closed if a local page ever tries to contact a live service.
    blocked = []
    errors = []

    def local_only(route):
        if urlsplit(route.request.url).netloc == urlsplit(base).netloc:
            route.continue_()
        else:
            blocked.append(route.request.url)
            route.abort()

    context.route("**/*", local_only)
    page = context.new_page()
    page.set_default_timeout(6000)
    page.on("pageerror", lambda error: errors.append(str(error)))
    check_access(page, base)
    check_printed(page, base, touch)
    assert not errors and not blocked, (errors, blocked)
    context.close()
    print("Passed", "touch" if touch else "desktop")


if __name__ == "__main__":
    with subprocess.Popen(
        [sys.executable, "demo.py", "0"], cwd=ROOT,
        stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, text=True,
    ) as server:
        try:
            base = server.stdout.readline().split()[-1].rstrip("/")
            assert base.startswith("http://127.0.0.1:")
            with sync_playwright() as playwright:
                chromium = playwright.chromium.launch(executable_path=os.getenv("CHROMIUM_EXECUTABLE"))
                try:
                    run(chromium, base, False)
                    run(chromium, base, True)
                finally:
                    chromium.close()
        finally:
            server.terminate()
