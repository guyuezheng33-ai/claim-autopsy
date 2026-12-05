"""Check how the built page explains itself when no AI endpoint answers.

This is the state a reviewer sees on GitHub Pages while the hosted endpoint is
not deployed. It opens web/index.html in a real browser (Edge, else Chromium)
twice: once as a plain static copy, and once with `?api=` pointed at a closed
loopback port, which is what the public page does when its hosted endpoint is
unreachable. It asserts that:

  - the offline note is visible on load and names the local run command;
  - nothing is labelled live, and the court reaches HOSTED API OFFLINE quickly;
  - "Build dossier" on edited text says the text was not run instead of
    presenting the recorded example pack as its result;
  - the court refuses to present a recorded dossier as the result of new text;
  - the 390 px judge path still has no horizontal overflow.

Usage: python tools/check_offline_page.py [--shots DIR]
Prints one JSON object; exit 0 when every check passes, 1 otherwise,
2 when Playwright is not installed (nothing was checked).
"""
import json
import os
import sys
import time

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGE = "file:///" + os.path.join(ROOT, "web", "index.html").replace("\\", "/")
DEAD_API = "http://127.0.0.1:9"   # discard port: nothing listens, the request is refused
LOCAL_CMD = "python serve.py"


def main():
    shots = None
    if "--shots" in sys.argv:
        shots = sys.argv[sys.argv.index("--shots") + 1]
        os.makedirs(shots, exist_ok=True)
    try:
        from playwright.sync_api import sync_playwright
    except Exception:
        print(json.dumps({"skipped": "playwright_not_installed"}))
        return 2

    checks = {}
    detail = {}
    with sync_playwright() as p:
        try:
            browser = p.chromium.launch(channel="msedge")
            detail["browser"] = "edge"
        except Exception:
            browser = p.chromium.launch()
            detail["browser"] = "chromium"
        errors = []

        # 1. Static copy: the note is part of the HTML, visible before any script result.
        page = browser.new_page(viewport={"width": 1440, "height": 900})
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto(PAGE)
        page.wait_for_timeout(600)
        note = page.evaluate("""() => {
            const n = document.getElementById('offlineNote');
            const r = n ? n.getBoundingClientRect() : null;
            return {text: n ? n.innerText : '', visible: !!n && getComputedStyle(n).display !== 'none',
                    top: r ? Math.round(r.top) : -1};
        }""")
        detail["note_static"] = note["text"][:160]
        checks["note_visible_on_load"] = note["visible"] and note["top"] < 120
        checks["note_says_not_a_fault"] = "not a fault" in note["text"].lower()
        checks["note_has_local_command"] = LOCAL_CMD in note["text"] and "git clone" in note["text"]
        if shots:
            page.screenshot(path=os.path.join(shots, "offline-first-screen.png"))

        origin0 = page.evaluate("(document.querySelector('#dossierOut .dossier-origin')||{}).textContent||''")
        detail["dossier_initial_label"] = origin0
        checks["dossier_initial_labelled_recorded"] = origin0.startswith("RECORDED EXAMPLE PACK")
        page.fill("#dossierReport", "Coffee stunts growth in children.")
        page.click("#dossierBtn")
        page.wait_for_timeout(400)
        origin1 = page.evaluate("(document.querySelector('#dossierOut .dossier-origin')||{}).textContent||''")
        detail["dossier_edited_label"] = origin1
        checks["dossier_edited_says_not_run"] = origin1.startswith("YOUR TEXT WAS NOT RUN")
        page.close()

        # 2. Hosted endpoint configured but unreachable: what the public page does today.
        page = browser.new_page(viewport={"width": 1440, "height": 900})
        page.on("pageerror", lambda e: errors.append(str(e)))
        t0 = time.time()
        page.goto(PAGE + "?api=" + DEAD_API)
        page.evaluate("() => { var b = document.getElementById('openCourt'); if (b) b.click(); }")
        badge = ""
        seen = []
        for _ in range(60):
            badge = page.evaluate("(document.getElementById('courtModeBadge')||{}).textContent||''")
            cls = page.evaluate("(document.getElementById('courtModeBadge')||{}).className||''")
            seen.append((badge, cls))
            if badge == "HOSTED API OFFLINE":
                break
            page.wait_for_timeout(250)
        offline_s = round(time.time() - t0, 1)
        detail["badges_seen"] = sorted({b for b, _ in seen})
        detail["seconds_to_offline"] = offline_s
        checks["court_reaches_offline"] = badge == "HOSTED API OFFLINE"
        checks["offline_within_10s"] = offline_s <= 10
        checks["never_green_before_confirmation"] = not any(
            "live" in c.split() for b, c in seen)
        status = page.evaluate("(document.getElementById('courtStatus')||{}).textContent||''")
        detail["court_status"] = status
        checks["court_status_explains"] = "not a fault" in status and LOCAL_CMD in status
        note2 = page.evaluate("(document.getElementById('offlineNote')||{}).innerText||''")
        checks["note_still_visible_offline"] = "not a fault" in note2.lower()
        if shots:
            page.screenshot(path=os.path.join(shots, "offline-court.png"))
        page.fill("#courtClaim", "Venus is the hottest planet in the Solar System.")
        page.fill("#courtSource", "Venus has the highest mean surface temperature of any planet.")
        page.click("#courtRun")
        page.wait_for_timeout(500)
        err = page.evaluate("(document.getElementById('courtError')||{}).textContent||''")
        detail["court_new_text_message"] = err
        checks["court_new_text_not_faked"] = err.startswith("Your text was not run")
        page.close()

        # 3. Judge path on a phone width with the endpoint unreachable.
        page = browser.new_page(viewport={"width": 390, "height": 844})
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto(PAGE + "?judge=1&api=" + DEAD_API)
        page.wait_for_timeout(3500)
        overflow = page.evaluate("document.documentElement.scrollWidth - window.innerWidth")
        detail["mobile_overflow_px"] = overflow
        checks["mobile_no_overflow"] = overflow <= 0
        if shots:
            page.screenshot(path=os.path.join(shots, "offline-judge-390.png"))
        page.close()
        browser.close()

    checks["no_js_errors"] = not errors
    detail["js_errors"] = errors[:5]
    ok = all(checks.values())
    print(json.dumps({"pass": ok, "checks": checks, "detail": detail}, ensure_ascii=False, indent=2))
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
