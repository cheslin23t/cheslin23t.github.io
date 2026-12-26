"""Optional local Chromium checks. Requires Playwright for Python."""
import os
import subprocess
import sys
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]


def check_access(page, base):
    """Use contradictory session data to check both permission conditions."""
    allowed = base + "/go/"
    for signed_in, permitted in [(False, True), (True, False), (True, True)]:
        def session(route):
            tools = []
            if permitted:
                tools.extend([allowed, base + "/calendar/", "https://images.ches.dev/admin",
                              "https://convert.ches.dev/"])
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
        field = page.locator('[aria-label="Search commands"]')
        results = page.locator('#ches-keys-dialog [role="option"]')
        for query in ["Ches Links", "Ches Drop", "Ches Convert", "Calendar", "file library"]:
            field.fill(query)
            expect(results).to_have_count(count)
        for query in ["login", "log in", "Log-in", "signin", "SSO"]:
            field.fill(query)
            if signed_in:
                expect(results).to_have_count(0)
            else:
                expect(results.first).to_contain_text("Sign in")
        page.keyboard.press("Escape")
        page.unroute("**/site-auth/session", session)


def check_public(page, base):
    now = datetime.now(timezone.utc).isoformat()
    inventory = [
        dict(id="a", name="A", active=True, state="disabled", category="web"),
        dict(id="b", name="B", active=True, state="running", category="minecraft"),
        dict(id="c", name="C", active=False, state="running", category="minecraft"),
        dict(id="d", name="D", active=True, state="running", category="web",
             publicUrl="https://images.ches.dev/"),
    ]
    page.route("**/v1/services", lambda route: route.fulfill(json=dict(
        generatedAt=now, stale=False,
        services=[dict(item, checkedAt=now) for item in inventory])))
    page.goto(base + "/")
    expect(page.locator("[data-account-login]")).to_be_visible()
    expect(page.locator('.account-tools')).to_be_hidden()
    assert page.evaluate("""() => !!(document.querySelector('#availability')
      .compareDocumentPosition(document.querySelector('#about')) & Node.DOCUMENT_POSITION_FOLLOWING)""")
    page.locator("#services").scroll_into_view_if_needed()
    expect(page.locator(".service-name")).to_have_text(["B", "D", "C", "A"])
    expect(page.locator("#services-list a")).to_have_count(0)
    expect(page.locator("#services-list time").first).to_be_hidden()
    page.locator("#service-detail").click()
    expect(page.locator("#services-list time").first).to_be_visible()
    expect(page.locator("#services-status")).to_contain_text("2 of 4")
    page.locator("#availability").scroll_into_view_if_needed()
    expect(page.locator("#availability-week-grid")).to_be_visible()
    page.keyboard.press("Control+k")
    page.locator('[aria-label="Search commands"]').fill("login")
    page.keyboard.press("Enter")
    expect(page.locator(".account-tools")).to_have_js_property("hidden", False)
    menu = page.locator(".ches-nav-menu > summary")
    if menu.is_visible():
        menu.click()
    expect(page.locator(".account-tools")).to_be_visible()
    page.locator(".account-tools summary").click()
    expect(page.locator('.account-tools a[href$="/calendar/"]')).to_be_visible()
    page.locator('[data-account-logout]').click()
    expect(page.locator("[data-account-login]")).to_be_visible()
    page.unroute("**/v1/services")


def check_navigation(page, base):
    """Use real history, including fragments, without cancelling navigation."""
    page.goto(base + "/")
    page.locator(".photo-info").click()
    credit = page.locator(".photo-credit")
    expect(credit).to_contain_text("By Colin Heslin")
    original = credit.inner_text()
    page.get_by_role("button", name="Next photo").click()
    expect(credit).not_to_have_text(original)
    page.keyboard.press("Escape")
    expect(page.locator(".photo-info")).to_be_focused()
    page.locator("#project-printed h3 a").click()
    expect(page).to_have_url(base + "/projects/printed/")
    page.go_back()
    expect(page).to_have_url(base + "/")
    if page.evaluate("!!window.navigation?.activation"):
        expect(page.locator("html")).to_have_attribute("data-travel", "back")
    page.go_forward()
    expect(page).to_have_url(base + "/projects/printed/")
    expect(page.locator("html")).to_have_attribute("data-travel", "forward")
    page.locator(".return-work").click()
    expect(page).to_have_url(base + "/#project-printed")
    expect(page.locator("#project-printed")).to_be_in_viewport()


def check_cpu_chapters(page, base):
    # The renderer can take longer on software-only Chromium.
    page.set_default_timeout(20000)
    page.goto(base + "/cpu/")
    page.keyboard.press("Control+k")
    page.locator('[aria-label="Search commands"]').fill("login")
    expect(page.locator('#ches-keys-dialog [role="option"]').first).to_contain_text("Sign in", timeout=10000)
    page.keyboard.press("Escape")
    for term, anchor in [("ROM", "rom"), ("Recorded replay", "run")]:
        page.locator(".ches-keys-trigger").click()
        page.locator('[aria-label="Search commands"]').fill(term)
        expect(page.locator('#ches-keys-dialog [role="option"]').first).to_contain_text(term)
        page.keyboard.press("Enter")
        expect(page).to_have_url(base + "/cpu/#" + anchor)
    page.go_back()
    expect(page.locator("#rom")).to_be_visible()
    page.go_forward()
    expect(page.locator("#run")).to_be_visible()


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
    activate(page.locator("#add-sample"))
    activate(frame.locator("#sample-fill"))
    expect(frame.locator('[name="fullName"]')).to_have_value("Sample Customer")
    frame.locator("#customModelAddon").select_option("yes")
    frame.locator("#payment").select_option("Cash")
    activate(submit)
    activate(frame.locator("#review-order"))
    expect(page.locator("#pending-count")).to_have_text("3")
    expect(page.locator("#store-demo iframe")).to_have_count(0)
    expect(page.locator("#request-1045")).to_contain_text("Stand for a phone")
    expect(page.locator("#print-queue")).not_to_contain_text("Sample Customer")
    activate(page.get_by_role("button", name="Approve submission #1045"))
    expect(page.locator("#print-1045")).to_contain_text("$18 · Cash · Unpaid")
    expect(page.locator("#print-1045")).to_be_focused()
    activate(page.get_by_role("button", name="Deny submission #1043"))
    expect(page.locator("#pending-count")).to_have_text("1")
    expect(page.locator("#active-count")).to_have_text("1")
    activate(page.get_by_role("button", name="Hide print #1045"))
    expect(page.locator("#active-empty")).to_be_visible()
    activate(page.locator("#reset-samples"))
    expect(page.locator("#pending-count")).to_have_text("2")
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
    check_public(page, base)
    check_navigation(page, base)
    check_access(page, base)
    check_printed(page, base, touch)
    check_cpu_chapters(page, base)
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
