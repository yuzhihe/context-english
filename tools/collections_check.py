"""Exercise the study collections against local articles and a mock session."""
from functools import partial
from http.server import ThreadingHTTPServer
from threading import Thread

from playwright.sync_api import expect, sync_playwright
from edition_check import LocalFiles, ROOT


def picker_motion(page):
    trigger = page.locator("#vocabulary-article")
    menu = page.locator("#vocabulary-article-menu")
    trigger.click()
    menu.evaluate("el => Promise.all(el.getAnimations().map(a => a.finished))")
    expect(trigger).to_have_css("box-shadow", "none")
    selected = menu.locator('[aria-selected="true"]')
    preview = menu.locator('[data-value="04"]')
    preview.hover()
    expect(menu.locator(".is-active")).to_have_id(preview.get_attribute("id"))
    page.mouse.move(2, 2)
    expect(menu.locator(".is-active")).to_have_id(selected.get_attribute("id"))
    expect(preview).to_have_css("background-color", "rgba(0, 0, 0, 0)")
    page.evaluate("""() => {
      const menu = document.querySelector('#vocabulary-article-menu');
      window.fade = [];
      document.addEventListener('pointerdown', () => {
        function sample() {
          if (menu.hidden) return;
          fade.push(Number(getComputedStyle(menu).opacity));
          requestAnimationFrame(sample);
        }
        sample();
      }, {once:true});
    }""")
    page.mouse.click(2, 2)
    expect(menu).to_be_hidden()
    fade = page.evaluate("fade")
    assert any(.05 < v < .95 for v in fade) and fade[-1] < .1, fade
    assert all(b <= a for a, b in zip(fade, fade[1:])), fade
    trigger.click()
    page.keyboard.press("Escape")
    trigger.click()
    expect(menu).to_have_css("opacity", "1")
    page.keyboard.press("Escape")
    expect(menu).to_be_hidden()
    expect(trigger).to_be_focused()
    trigger.evaluate("el => { el.click(); el.click(); }")
    assert menu.evaluate("el => el.hidden")
    page.emulate_media(reduced_motion="reduce")
    trigger.click()
    assert menu.evaluate("el => el.getAnimations().length") == 0
    page.keyboard.press("Escape")
    expect(menu).to_be_hidden()
    page.emulate_media(reduced_motion="no-preference")
    print("PASS: picker hover exit, outside close, reversal and reduced motion", len(fade), "frames")


def collections(page, origin):
    find = page.locator
    page.goto(origin + "favorites/")
    expect(find("#favorites-empty")).to_be_visible()
    expect(find(".favorites-meta-row")).to_be_hidden()
    expect(find("#favorites-mode")).to_be_hidden()
    page.goto(origin + "vocabulary/?a=06")
    expect(find(".vocabulary-reset")).to_be_visible()
    find(".vocabulary-reset").click()
    expect(find(".vocabulary-entry").first).to_be_visible()
    picker_motion(page)
    count = find(".vocabulary-entry").count()
    assert count > 10
    find(".vocabulary-listen").first.click()
    page.wait_for_function("window.heardAudio")
    find(".vocabulary-summary").first.click()
    expect(find(".vocabulary-context.is-open .vocabulary-context-jump")).to_be_visible()
    expect(find(".vocabulary-context-label")).to_have_count(0)
    terms = find(".vocabulary-word").all_text_contents()[:2]
    for i in (0, 1):
        find(".vocabulary-bookmark").nth(i).click()
    saved = page.get_by_role("switch", name="只看已收藏")
    centers = find(".vocabulary-meta-actions .switch-track").evaluate_all(
        "els => els.map(e => {const r=e.getBoundingClientRect();return r.x+r.width/2})")
    assert len(centers) == 2 and max(centers) - min(centers) < .5, centers
    assert find(".vocabulary-meta").evaluate("""el =>
        Math.abs(el.getBoundingClientRect().right -
                 el.querySelector('.vocabulary-word-size').getBoundingClientRect().right) < .5""")
    saved.press("Space")
    expect(saved).to_be_checked()
    expect(saved).to_have_css("outline-style", "none")
    expect(find(".vocabulary-entry")).to_have_count(2)
    find("#vocabulary-search").fill("nothing-matches-123")
    find(".vocabulary-reset").click()
    expect(saved).not_to_be_checked()
    expect(find(".vocabulary-entry")).to_have_count(count)
    direction = find(".vocabulary-direction")
    for switch in (direction, saved):
        expect(switch.locator(".switch-track")).to_have_css("cursor", "pointer")
    direction.press("ArrowRight")
    expect(direction).to_be_checked()
    direction.press("ArrowLeft")
    expect(direction).not_to_be_checked()
    find('[data-vocab-mode="zh-en"]').click()
    expect(find(".vocabulary-word-zh").first).to_be_visible()
    find('[data-word-size-step="1"]').click()
    find(".vocabulary-summary").first.click()
    expect(find(".vocabulary-answer-word").first).to_have_text(terms[0])
    find("#vocabulary-next").click()
    expect(find("#vocabulary-article-value")).to_contain_text("第7幕")
    find("#vocabulary-article").click()
    page.keyboard.press("ArrowUp")
    page.keyboard.press("Enter")
    expect(find("#vocabulary-article-value")).to_contain_text("第6幕")
    expect(find('.vocabulary-heading a[href*="favorites"]')).to_have_count(0)
    find(".account-open:visible").first.click()
    find(".account-fav-link:visible").click()
    expect(find(".fav-row")).to_have_count(2)
    expect(find(".fav-prompt-zh").first).to_be_visible()
    find('[data-fav-mode="en-zh"]').click()
    find("#wordbook-sort").click()
    assert find(".fav-term").all_text_contents() == sorted(terms)
    find("#wordbook-search").fill("no-such-word-123")
    expect(find(".wordbook-no-match")).to_be_visible()
    find("#wordbook-search").fill(terms[0].upper())
    expect(find(".fav-row:visible")).to_have_count(1)
    find(".fav-row:visible").press("Enter")
    find(".fav-remove-action:visible").click()
    expect(find(".wordbook-no-match")).to_be_visible()
    find("#fav-toast-undo").click()
    expect(find(".fav-row:visible")).to_have_count(1)
    find(".fav-source-capsule:visible").click()
    expect(find('.article[data-article="06"]')).to_be_visible()
    page.goto(origin + "sentences/")
    expect(find(".sentence-entry")).to_have_count(100)
    find("#sentence-translation").click()
    expect(find(".sentence-chinese").first).to_be_hidden()
    find("#sentence-filter").fill("个人简历")
    expect(find("#sentence-1")).to_be_visible()
    find("#sentence-filter").fill("nothing-matches-123")
    expect(find("#sentence-empty")).to_be_visible()
    find(".search-clear").click()
    expect(find("#sentence-count")).to_have_text("100 句")
    find("#sentence-translation").click()
    expect(find(".sentence-chinese").first).to_be_visible()
    expect(find('.sentence-entry a[href*="articles/"]')).to_have_count(0)
    back = page.get_by_role("button", name="返回阅读库", exact=True)
    page.evaluate("scrollTo({top:document.body.scrollHeight,behavior:'instant'})")
    position = page.evaluate("scrollY")
    back.click()
    expect(find(".library-dialog")).to_be_visible()
    page.keyboard.press("Escape")
    expect(find(".library-dialog")).to_be_hidden()
    expect(back).to_be_focused()
    assert abs(page.evaluate("scrollY") - position) < 2
    print("PASS: retry, listen, chapter, search, mode, bookmarks, undo, independent sentences, translations")


def panels(page, origin):
    page.goto(origin + "missing-page")
    find = page.locator
    expect(find(".not-found")).to_be_visible()
    find(".not-found .library-open").click()
    expect(find(".library-dialog")).to_be_visible()
    page.keyboard.press("Escape")
    expect(find(".library-dialog")).to_be_hidden()
    find(".not-found .btn-primary").click()
    expect(find(".reel")).to_be_visible()
    page.goto(origin + "sentences/")
    find(".account-open").click()
    assert find("#auth-form").evaluate("""form => {
      const {offsetWidth:w,offsetHeight:h} = form.querySelector('#auth-email');
      const password = form.querySelector('#auth-password');
      const remember = form.querySelector('#auth-remember');
      return h === 48 && password.offsetWidth === w && password.offsetHeight === h &&
        remember.offsetHeight === 18 && remember.offsetWidth === 18;
    }"""), "Password or checkbox inherited the wrong field dimensions"
    find(".auth-submit").click()
    expect(find(".auth-field-error:visible")).to_have_count(2)
    find(".auth-switch").click()
    expect(find("#account-title")).to_have_text("注册")
    find("#auth-remember").uncheck()
    expect(find("#auth-remember")).not_to_be_checked()
    for selector in (".account-dialog", ".settings-dialog:not(.theme-popover)"):
        if selector.startswith(".settings-dialog"):
            find(".settings-open").click()
        dialog = find(selector)
        expect(dialog).to_be_visible()
        assert dialog.evaluate("""d => {
          const r = d.getBoundingClientRect();
          return r.left >= 10 && r.right <= document.body.clientWidth - 10 &&
            d.scrollWidth <= d.clientWidth && r.bottom <= innerHeight;
        }"""), selector
        page.keyboard.press("Escape")
        expect(dialog).to_be_hidden()
    page.add_init_script("""window.ZyuluxAuth = {
        callback:()=>null, start:async()=>{throw Error('offline')}
    }""")
    page.reload()
    find(".account-open").click()
    expect(find("#auth-form")).to_be_hidden()
    find("[data-zyulux-login]").click()
    expect(find(".zyulux-login .is-error")).to_be_visible()
    expect(find("[data-zyulux-signup]")).to_be_enabled()
    print("PASS: 404, login, validation, register, remember, settings, unified login failure")


def navigation(page, origin):
    for width in (1024, 1440):
        page.set_viewport_size({"width":width,"height":844})
        positions = []
        for path in ("", "articles/13/", "favorites/", "sentences/", "vocabulary/?a=25"):
            page.goto(origin + path)
            positions.append(page.evaluate("""() => [...document.querySelectorAll('.header-end .btn-icon')]
                .filter(b=>b.offsetWidth && getComputedStyle(b).position!=='fixed')
                .map(b=>{const r=b.getBoundingClientRect();return [r.x,r.y,r.width,r.height]})"""))
            assert len(positions[-1]) == 2 and positions[-1] == positions[0], (width, path, positions)
            expect(page.locator(".header-end .settings-open,.header-end .theme-btn")).to_have_count(1)
        print(f"PASS: aligned menu and account at {width}px")
    page.set_viewport_size({"width": 390, "height": 510})
    for path in ("", "articles/06/", "favorites/", "sentences/", "vocabulary/?a=25"):
        page.goto(origin + path)
        page.wait_for_function("""() => {
          const buttons = [...document.querySelectorAll('.header-end button')].filter(b=>b.offsetWidth);
          return buttons.length === 3 && buttons.every((b,i)=>{
            const rect = b.getBoundingClientRect();
            return b.offsetWidth === 44 && b.offsetHeight === 44 &&
              Math.abs(rect.top-20)<1 && Math.abs(rect.right-(document.body.clientWidth-24-(2-i)*44))<1;
          });
        }""")
    page.locator("#vocabulary-article").click()
    menu = page.locator("#vocabulary-article-menu")
    expect(menu).to_be_visible()
    assert menu.evaluate("m=>m.getBoundingClientRect().bottom<=innerHeight && m.getBoundingClientRect().top>=0")
    page.keyboard.press("Escape")
    expect(menu).to_be_hidden()
    print("PASS: shared mobile navigation and short-screen chapter list")


def reading_size(page, origin):
    page.goto(origin + "articles/13/index.html#part-2")
    find = page.locator
    expect(find(".header-part-number")).to_have_text("02")
    # The chapter indicator can change before smooth fragment navigation ends.
    page.evaluate("""async () => {
      await document.fonts.ready;
      let previous = scrollY, stable = 0;
      for (let frame = 0; frame < 240; frame++) {
        await new Promise(requestAnimationFrame);
        stable = previous === scrollY ? stable + 1 : 0;
        if (stable >= 4) return;
        previous = scrollY;
      }
      throw new Error("Chapter scroll did not settle");
    }""")
    find(".settings-open").click()
    minus = find("button[data-reading-size=small]")
    plus = find("button[data-reading-size=large]")
    reset = find("button[data-reading-size=normal]")
    start = find("#part-2").bounding_box()["y"]
    for step in range(1,7):
        plus.click()
        expect(reset).to_have_text(f"+{step}")
        delta = find("#part-2").bounding_box()["y"] - start
        assert abs(delta) < 3, (step, delta)
    expect(plus).to_be_disabled()
    expect(find(".header-part-number")).to_have_text("02")
    page.reload()
    expect(find("html")).to_have_attribute("data-size-offset","6")
    find(".settings-open").click()
    for _ in range(9):
        minus.click()
    expect(minus).to_be_disabled()
    expect(reset).to_have_text("-3")
    reset.click()
    expect(find("html")).to_have_attribute("data-size-offset","0")
    print("PASS: ten font sizes, position, limits, reload and reset")


def all_terms(page, origin):
    page.add_init_script("""window.longTasks = [];
      new PerformanceObserver(list=>longTasks.push(...list.getEntries().map(e=>Math.round(e.duration))))
        .observe({type:'longtask'})""")
    page.goto(origin + "vocabulary/?article=all", wait_until="domcontentloaded")
    page.wait_for_selector(".vocabulary-entry", timeout=20000)
    first = page.evaluate("performance.now()")
    page.wait_for_selector("#vocabulary-results:not([aria-busy])", timeout=20000)
    total = page.locator(".vocabulary-entry").count()
    assert total > 1000
    expect(page.locator(".vocabulary-article")).to_have_count(25)
    expect(page.locator("#vocabulary-read")).to_be_hidden()
    print("All articles:", total, "entries; first visible", round(first), "ms; longest task",
          page.evaluate("Math.max(0,...longTasks)"), "ms")
    page.locator("#vocabulary-search").fill("siren")
    page.locator("#vocabulary-search-clear").click()
    page.locator("#vocabulary-search").fill("nothing-matches-123")
    expect(page.locator(".vocabulary-notice")).to_be_visible()
    expect(page.locator(".vocabulary-entry")).to_have_count(0)


def main():
    with ThreadingHTTPServer(("127.0.0.1", 0), partial(LocalFiles, directory=str(ROOT))) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever, daemon=True).start()
        origin = f"http://127.0.0.1:{server.server_port}/"
        browser = pw.chromium.launch(channel="chrome")
        errors = []
        for width in (1440, 360):
            print("Testing", width)
            page = browser.new_page(viewport={"width": width, "height": 820}, has_touch=width < 1024,
                                    color_scheme="dark" if width < 1024 else "light")
            page.set_default_timeout(6000)
            page.on("pageerror", lambda exc: errors.append(str(exc)))
            page.add_init_script("""const play = HTMLMediaElement.prototype.play;
              HTMLMediaElement.prototype.play = function(){
                this.muted=true;
                this.addEventListener('playing',()=>window.heardAudio=true,{once:true});
                return play.call(this);
              }""")

            def local(route):
                url = route.request.url
                if not url.startswith(origin):
                    return route.abort()
                if url.startswith(origin + "api/"):
                    return route.fulfill(json={"user": None})
                if url == origin + "missing-page":
                    return route.fulfill(path=ROOT / "index.html")
                return route.continue_()

            page.route("**/*", local)
            page.route("**/articles/06/index.html", lambda r: r.fulfill(status=503, body=""), times=1)
            collections(page, origin)
            panels(page, origin)
            reading_size(page, origin)
            if width == 1440:
                all_terms(page, origin)
            else:
                navigation(page, origin)
            page.close()
        browser.close()
        server.shutdown()
        assert not errors, errors


if __name__ == "__main__":
    main()
