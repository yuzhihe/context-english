"""Run against the local site. Use Chrome's real back/forward cache and fake sessions."""
from playwright.sync_api import sync_playwright, expect

ROOT = "http://127.0.0.1:8175/"
ARTICLE = "articles/22/index.html"
READING = "JSON.parse(localStorage.getItem('context-guest-reading'))"


def new_page(browser, signed_in=False, has_touch=True):
    context = browser.new_context(viewport={"width": 390, "height": 844}, has_touch=has_touch)
    # Request routing can disable caching. Mock only the service calls inside this context.
    context.add_init_script("""
      addEventListener('pageshow', e => window.restoredFromCache = e.persisted);
      const originalFetch = window.fetch;
      window.fetch = async (url, options) => {
        const target = new URL(url, location.href);
        if (!target.pathname.startsWith('/api/')) return originalFetch(url, options);
        const user = sessionStorage.getItem('context-session') ? {email:'reader@example.test'} : null;
        return Response.json({user, state:{progress:{}, lastArticle:null, preferences:null}});
      };
    """)
    page = context.new_page()
    page.set_default_timeout(5000)
    if signed_in:
        page.goto(ROOT)
        page.evaluate("sessionStorage.setItem('context-session','mock')")
    return page


def back(page):
    page.go_back(wait_until="commit")
    page.wait_for_function("window.restoredFromCache === true")


def progress(browser):
    p = new_page(browser)
    p.goto(ROOT)
    p.locator(".reel-resume").click()
    p.wait_for_selector("#part-2")
    p.evaluate("document.getElementById('part-2').scrollIntoView({behavior:'instant'})")
    p.wait_for_function(f"{READING}?.progress['25']?.part === 'part-2'")
    back(p)
    expect(p.locator(".reel-resume")).to_have_attribute("aria-label", "继续阅读，第25幕")
    p.locator(".theme-btn").click()
    p.locator('.theme-menu-item[data-theme-choice="dark"]').click()
    p.wait_for_function(f"{READING}.preferences?.theme === 'dark'")
    assert p.evaluate(READING)["progress"]["25"]["part"] == "part-2"
    p.goto(ROOT + ARTICLE)
    other = p.context.new_page()
    other.goto(ROOT + "articles/24/index.html#part-2")
    other.wait_for_function(f"{READING}.progress['24']?.part === 'part-2'")
    p.bring_to_front()
    p.locator(".mobile-toc-open").tap()
    p.locator('.mobile-toc-dialog a[href="#part-2"]').tap()
    p.wait_for_function(f"{READING}.progress['22']?.part === 'part-2'")
    assert set(p.evaluate(READING)["progress"]) == {"22", "24", "25"}
    p.context.close()
    print("PASS: cached homepage, theme change and two reading tabs")


def logout(browser):
    p = new_page(browser, True)
    p.reload()
    expect(p.locator(".account-open")).to_have_attribute("aria-label", "你的账号与同步状态")
    p.locator(".reel-resume").click()
    p.locator(".account-open").click()
    p.locator(".account-logout").click()
    expect(p.locator(".account-open")).to_have_attribute("aria-label", "注册或登录")
    back(p)
    expect(p.locator(".account-open")).to_have_attribute("aria-label", "注册或登录")
    p.locator(".account-open").click()
    expect(p.locator("#auth-email")).to_be_visible()
    expect(p.locator(".account-email")).to_be_empty()
    p.context.close()
    print("PASS: cached account after logout")


def phone(browser):
    p = new_page(browser)
    p.goto(ROOT + ARTICLE + "#part-2")
    p.wait_for_function(f"{READING}?.progress['22']?.part === 'part-2'")
    p.locator(".dock-ai").tap()
    expect(p.locator(".assistant-panel")).to_have_attribute("aria-modal", "true")
    for key in ["Tab"] * 6 + ["Shift+Tab"] * 5:
        p.keyboard.press(key)
        assert p.evaluate("!!document.activeElement.closest('.assistant-panel')")
    p.locator(".assistant-login").click()
    expect(p.locator("#auth-email")).to_be_visible()
    for selector in [".account-dialog", ".assistant-panel"]:
        p.keyboard.press("Escape")
        expect(p.locator(selector)).to_be_hidden()
    expect(p.locator(".dock-ai")).to_be_focused()
    assert p.evaluate("window.readerPosition.capture().paragraph") == 0
    p.goto(ROOT + "vocabulary/?article=all")
    for mode in ["en-zh", "zh-en"]:
        p.locator(f'[data-vocab-mode="{mode}"]').click()
        expect(p.locator(".vocabulary-entry")).to_have_count(1847, timeout=15000)
        expect(p.locator('[aria-label*="undefined"]')).to_have_count(0)
    p.context.close()
    print("PASS: mobile focus, nested login, vocabulary labels")


def desktop(browser):
    p = new_page(browser, True)
    p.goto(ROOT + ARTICLE)
    for width in [1024, 1200, 1366, 1440, 1536, 1920]:
        p.set_viewport_size({"width": width, "height": 820})
        maximum = 0
        for target in [".article-hero", "#part-2", ".next-scene"]:
            p.evaluate("""async target => {
              await document.fonts.ready;
              document.querySelector(target).scrollIntoView({behavior:'instant'});
              await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
              const nodes = ['.site-header','.article-plate','.article','#part-2','.next-scene','.desktop-modes']
                .map(s => document.querySelector(s));
              const measure = () => [scrollY, document.body.scrollHeight, ...nodes.flatMap(node => {
                const r = node.getBoundingClientRect(); return [r.x,r.y,r.width,r.height];
              })];
              const initial = measure();
              window.drift = 0;
              function tick() {
                const delta = measure().map((n,i) => Math.abs(initial[i]-n));
                window.drift = Math.max(window.drift, ...delta);
                window.sample = requestAnimationFrame(tick);
              }
              tick();
            }""", target)
            p.locator(".assistant-open:visible").first.click()
            expect(p.locator("#assistant-question")).to_be_visible()
            expect(p.locator(".site-header .assistant-open")).to_be_hidden()
            p.wait_for_timeout(320)
            assert p.evaluate("""() => {
              const panel = document.querySelector('.assistant-panel').getBoundingClientRect();
              return panel.left >= document.querySelector('.article').getBoundingClientRect().right
                && panel.right <= innerWidth;
            }"""), width
            p.locator(".chat-close").click()
            expect(p.locator(".assistant-panel")).to_be_hidden()
            p.wait_for_timeout(220)
            drift = p.evaluate("() => {cancelAnimationFrame(sample);return drift}")
            maximum = max(maximum, drift)
            assert drift < 0.5, (width, target, drift)
        print("PASS: desktop assistant open/close at", width, "max drift (px)", maximum)
    p.context.close()


def library(browser):
    p = new_page(browser)
    for width in (1440, 1024, 390):
        p.set_viewport_size({"width": width, "height": 860})
        p.goto(ROOT + "vocabulary/?a=22")
        p.evaluate("""() => {
          const dialog = document.querySelector('.library-dialog');
          const photo = dialog.querySelector('.library-print');
          window.tops = []; window.clips = new Set();
          function sample() {
            if (dialog.open) {
              tops.push(photo.getBoundingClientRect().top);
              if (dialog.matches('.closing')) clips.add(getComputedStyle(dialog.querySelector('.library-shell')).clipPath);
            }
            requestAnimationFrame(sample);
          }
          sample();
        }""")
        opener = p.locator(".library-open:visible").first
        opener.press("Enter")
        p.wait_for_timeout(850)
        p.keyboard.press("ArrowDown")
        expect(p.locator(".library-heading")).to_have_css("box-shadow", "none")
        assert p.locator(".library-destinations a").evaluate_all(
            "links => new Set(links.map(el => getComputedStyle(el).color)).size === 1")
        if width >= 1024:
            expect(p.locator(".library-print img")).to_be_visible()
            assert p.evaluate("Math.max(...tops) - Math.min(...tops)") < .5
        p.keyboard.press("Tab")
        expect(p.locator(".library-destinations a").first).to_be_focused()
        p.locator(".library-dialog .ov-close").click()
        expect(p.locator(".library-dialog")).to_be_hidden()
        assert p.evaluate("clips.size") > 5
        expect(opener).to_be_focused()
        print("PASS: library photo, navigation and animated close", width)
    p.context.close()


def suggestions(browser):
    p = new_page(browser, True)
    for act in range(1, 26):
        p.goto(ROOT + f"articles/{act:02d}/index.html", wait_until="domcontentloaded")
        questions = p.locator(".chat-suggestion").all_text_contents()
        assert len(questions) == 3 and all("undefined" not in q for q in questions), act
        if act in (4, 23):
            assert "改写" in questions[0]
        if act == 15:
            assert "articulate 和 communicate" in questions[0]
        if act == 22:
            assert "arterial road 和 collector road" in questions[0]
    p.context.close()
    print("PASS: all 25 sets of assistant suggestions")


def rail_motion(browser):
    p = new_page(browser, True, has_touch=False)
    p.set_viewport_size({"width": 1440, "height": 800})
    p.goto(ROOT + ARTICLE + "#part-2")
    tab = p.locator(".site-header .assistant-open")
    panel = p.locator(".assistant-panel")
    tab.hover()
    expect(tab).to_have_css("height", "124px")
    tab.evaluate("""tab => {
      tab.click();
      const panel = document.querySelector('.assistant-panel');
      window.reveal = panel.getAnimations().find(a => a.effect.getKeyframes()[0].clipPath);
      reveal.currentTime = reveal.effect.getTiming().duration * .4;
      window.partialMask = getComputedStyle(panel).clipPath;
      panel.querySelector('.chat-close').click();
    }""")
    assert p.evaluate("reveal.playbackRate < 0 && partialMask.startsWith('inset(')")
    expect(panel).to_be_hidden()
    expect(tab).to_be_focused()
    tab.press("Enter")
    expect(panel).to_be_visible()
    p.emulate_media(reduced_motion="reduce")
    p.wait_for_function("!document.querySelector('.assistant-panel').getAnimations().length")
    p.keyboard.press("Escape")
    expect(panel).to_be_hidden()
    tab.press("Enter")
    assert panel.evaluate("el => el.open && !el.getAnimations().length")
    p.context.close()
    print("PASS: desktop tab, interrupted close, keyboard and reduced motion")


if __name__ == "__main__":
    with sync_playwright() as pw:
        chrome = pw.chromium.launch(channel="chrome", ignore_default_args=["--disable-back-forward-cache"])
        progress(chrome)
        logout(chrome)
        phone(chrome)
        library(chrome)
        desktop(chrome)
        rail_motion(chrome)
        suggestions(chrome)
        chrome.close()
