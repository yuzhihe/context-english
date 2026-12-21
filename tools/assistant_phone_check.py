"""Mobile and desktop assistant checks using only local sample replies."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright, expect
from reader_state_check import new_page, ROOT, ARTICLE


def check(browser, width, height, theme):
    desktop = width >= 1024
    page = new_page(browser, signed_in=True, has_touch=not desktop)
    page.set_viewport_size({"width": width, "height": height})
    page.emulate_media(color_scheme=theme)
    errors = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.add_init_script("""
      const baseFetch = window.fetch;
      window.fetch = (url, options) => {
        if (new URL(url,location.href).pathname.endsWith('/ai-progress')) {
          return Promise.resolve(Response.json({reply:'intuitive 的本意是“凭直觉的”。'}));
        }
        if (!new URL(url,location.href).pathname.endsWith('/ai')) return baseFetch(url, options);
        window.sent = JSON.parse(options.body);
        return new Promise((resolve,reject) => {
          options.signal.addEventListener('abort',()=>reject(new DOMException('Stopped','AbortError')));
          window.finishReply = () => resolve(Response.json({result:{
            reply:'intuitive 的本意是“凭直觉的”。在描述软件、界面或设计时，常引申为“直观的、容易上手的”。\\n\\n这里的 highly intuitive for end-users 是说“让最终用户觉得非常直观易用”。\\n\\n例如：The app is intuitive to use. 这款应用用起来很顺手。'
          }}));
        });
      };
    """)
    page.goto(ROOT + ARTICLE + "#part-2")
    loc = page.locator

    def activate(selector):
        button = loc(selector)
        button.click() if desktop else button.tap()

    def capture(name):
        if len(sys.argv) > 1:
            page.screenshot(path=Path(sys.argv[1]) / f"ask-{width}-{name}.png")

    paragraph = loc('#part-2 .mode-panel:not([hidden]) p[data-paragraph]:visible').first
    paragraph.evaluate("p=>p.scrollIntoView({block:'center',behavior:'instant'})")
    page.wait_for_timeout(450)
    quote = paragraph.evaluate("""p=>{
      const t=document.createTreeWalker(p,NodeFilter.SHOW_TEXT);
      let n; while((n=t.nextNode()) && n.length<4) {}
      getSelection().setBaseAndExtent(n,0,n,Math.min(20,n.length));
      return getSelection().toString().trim();
    }""")
    activate(".selection-explain")
    expect(loc(".context-quote")).to_have_text(quote)
    expect(loc(".chat-suggestion").first).to_contain_text("这段话")
    expect(loc("#assistant-question")).to_be_visible()
    page.wait_for_timeout(520)
    assert page.evaluate("CSS.highlights.has('reader-selection')") == desktop
    if not desktop:
        assert page.evaluate("getSelection().isCollapsed")
    def check_header():
        expect(loc(".assistant-head .sheet-display")).to_be_visible()
        assert loc(".assistant-head").evaluate("""head => {
          const title = head.querySelector('h2');
          const line = new Range();
          line.selectNodeContents(title);
          return getComputedStyle(head).backgroundImage.includes('22.webp') &&
            line.getBoundingClientRect().right < head.querySelector('.assistant-head-actions').getBoundingClientRect().left;
        }""")
    check_header()
    capture("quote")
    entry = loc("#assistant-question")
    send = loc(".chat-send")
    def check_button():
        assert send.evaluate("""b => {
          const form = b.closest('form'), style = getComputedStyle(b);
          return b.offsetWidth === 44 && b.offsetHeight === 44 &&
            b.clientWidth === 38 && b.clientHeight === 38 &&
            style.backgroundClip === 'padding-box' && form.offsetHeight === 54;
        }""")
    check_button()
    expect(send).to_be_disabled()
    assert send.evaluate("b=>getComputedStyle(b).backgroundColor!=='rgba(0, 0, 0, 0)'")
    capture("empty")
    activate("#assistant-question")
    entry.press("Space")
    expect(send).to_be_disabled()
    entry.fill("怎么理解？" if desktop else "这里怎么理解？")
    entry.press("Space")
    assert entry.evaluate("""t=>[t,...(innerWidth<1024?[t.form]:[])].every(el=>{
        const s=getComputedStyle(el); return s.outlineStyle==='none' && s.boxShadow==='none';
    })""")
    expect(send).to_be_enabled()
    check_button()
    page.wait_for_timeout(210)
    capture("send")
    entry.press("Shift+Enter" if desktop else "Enter")
    assert entry.input_value().endswith("\n")
    assert send.evaluate("b=>b.clientHeight===38 && b.closest('form').offsetHeight>54")
    if desktop:
        entry.press("Enter")
    else:
        send.tap()
    expect(send).to_have_attribute("aria-label", "停止回答")
    assert not send.inner_text().strip()
    check_button()
    assert page.evaluate("window.sent.selection") == quote
    capture("busy")
    expect(loc(".chat-message.assistant").last).to_contain_text("凭直觉")
    expect(loc(".chat-copy")).to_have_count(0)
    assert page.evaluate("!!window.sent.streamId")
    page.evaluate("finishReply()")
    expect(loc(".chat-line").nth(1)).to_be_attached()
    expect(loc(".chat-copy")).to_be_visible()
    page.wait_for_timeout(280)
    capture("reply")
    page.evaluate("() => { navigator.clipboard.writeText = async text => { window.copied = text; }; }")
    activate(".chat-copy")
    expect(loc(".chat-copy")).to_have_text("已复制")
    assert "intuitive" in page.evaluate("window.copied")
    activate(".context-clear")
    expect(loc(".chat-reference")).to_be_hidden()
    entry.fill("真的吗")
    if desktop:
        loc(".chat-more").press("Enter")
        expect(loc(".chat-actions button").first).to_be_focused()
        page.keyboard.press("Escape")
        expect(loc(".chat-actions")).to_be_hidden()
        expect(loc(".chat-more")).to_be_focused()
        loc(".chat-more").click()
        paragraph.click(position={"x": 2, "y": 2})
        expect(loc(".chat-actions")).to_be_hidden()
        expect(loc(".assistant-panel")).to_be_visible()
    activate(".chat-more")
    expect(loc(".chat-actions")).to_be_visible()
    capture("menu")
    activate('[data-chat-action="simpler"]')
    expect(send).to_have_attribute("aria-label", "停止回答")
    activate(".chat-send")
    expect(loc(".chat-message").last).to_have_text("已停止回答。")
    expect(entry).to_have_value("真的吗")
    page.set_viewport_size({"width": width, "height": 360})
    page.wait_for_timeout(250)
    check_header()
    assert send.bounding_box()["y"] + 44 <= 360
    assert loc(".chat-scroll").bounding_box()["height"] > (90 if desktop else 120)
    capture("compact")
    activate(".chat-close")
    expect(loc(".assistant-panel")).to_be_hidden()
    assert not errors, errors
    page.context.close()
    print("PASS", width, theme)


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel="chrome")
        for screen in [(1024, 680, "light"), (1440, 900, "dark"), (390, 710, "dark"),
                       (360, 800, "light"), (320, 568, "dark")]:
            check(browser, *screen)
        browser.close()
