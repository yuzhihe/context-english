"""Browser checks for the photographic edition. Run from any cwd, no production API."""
import argparse
import functools
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
PAGES = ["", "sentences/", "favorites/", "vocabulary/?a=25"] + [
    f"articles/{n:02}/" for n in range(1, 26)
]


class LocalFiles(SimpleHTTPRequestHandler):
    def copyfile(self, source, outputfile):
        # Navigating away cancels in-flight photographs and audio in Chrome.
        try:
            super().copyfile(source, outputfile)
        except (BrokenPipeError, ConnectionResetError, ConnectionAbortedError):
            pass

    def log_message(self, *args):
        pass


def verify_return_frames(page, origin):
    """Sample actual compositor output. DOM geometry misses a lost clip at teardown."""
    import base64
    import io
    from PIL import Image, ImageChops, ImageStat

    page.goto(origin)
    page.wait_for_timeout(1000)
    client = page.context.new_cdp_session(page)
    frames = []

    def capture(event):
        frames.append((event["metadata"]["timestamp"], event["data"]))
        client.send("Page.screencastFrameAck", {"sessionId": event["sessionId"]})

    def center(data):
        with Image.open(io.BytesIO(base64.b64decode(data))) as image:
            w, h = image.size
            return image.crop((w//3, h//4, 2*w//3, 3*h//4)).convert("L")

    client.on("Page.screencastFrame", capture)
    for scroll, index in [(0, 2), (640, 8)]:
        page.evaluate("y => scrollTo({top:y,behavior:'instant'})", scroll)
        page.wait_for_timeout(400)
        for action in ["back", "wheel"]:
            page.locator(".reel-shot").nth(index).click()
            page.wait_for_timeout(1150)
            frames.clear()
            client.send("Page.startScreencast", dict(format="jpeg", quality=85,
                        maxWidth=720, maxHeight=450, everyNthFrame=1))
            page.wait_for_timeout(100)
            if action == "back":
                page.locator(".reel-back").click()
            else:
                page.mouse.wheel(0, 120)
            page.locator(".reel-stage").wait_for(state="hidden")
            page.wait_for_timeout(400)
            client.send("Page.stopScreencast")
            assert len(frames) >= 8, "Too few frames to evaluate return"
            frames.sort(key=lambda f: f[0])
            final = center(frames[-1][1])
            # Once close to the grid, a whole photo reappearing reverses convergence.
            best, rebound = 255, 0
            for _, data in frames:
                delta = ImageStat.Stat(ImageChops.difference(center(data), final)).mean[0]
                best = min(best, delta)
                if best < 12:
                    rebound = max(rebound, delta - best)
            print(f"{page.viewport_size['width']}px {scroll=} {action} {len(frames)} frames {rebound=:.2f}")
            assert rebound < 18, "Full photo flashed after strips converged"
    client.detach()

    # A one-pixel resampling shift is too small for the full-frame flash check.
    page.evaluate("scrollTo({top:0,behavior:'instant'})")
    shot = page.locator(".reel-shot").nth(2)
    shot.click()
    page.wait_for_timeout(1100)
    page.locator(".reel-back").hover()
    page.evaluate("""() => {
      document.querySelector('.reel-back').click();
      for (const image of document.querySelectorAll('.reel-film img')) {
        const move = image.getAnimations()[0];
        move.pause();
        move.currentTime = move.effect.getTiming().duration - .01;
      }
    }""")
    page.wait_for_timeout(850)
    r = shot.bounding_box()
    region = (int(r['x'] + r['width'] * .3), int(r['y'] + 6),
              int(r['x'] + r['width'] * .9), int(r['y'] + r['height'] - 6))

    def detail():
        return Image.open(io.BytesIO(page.screenshot())).crop(region)

    before = detail()
    page.evaluate("""() => document.querySelectorAll('.reel-film img')
      .forEach(image => image.getAnimations()[0].finish())""")
    page.locator(".reel-stage").wait_for(state="hidden")
    error = max(ImageStat.Stat(ImageChops.difference(before, detail())).mean)
    print(f"Strip detail change at handoff: {error:.4f}/255")
    assert error < 1, "Strip details shifted at the end of the animation"


def verify_widths(page, origin):
    for path in PAGES:
        page.goto(origin + path, wait_until="domcontentloaded")
        if path.startswith("articles/"):
            number = path.split("/")[1]
            plate = page.locator(".article-plate")
            assert plate.get_attribute("src").endswith(f"/{number}.webp")
            assert plate.evaluate("img => getComputedStyle(img).viewTransitionName") == f"scene-{number}"
        for w in [360, 390, 1023, 1024, 1440]:
            page.set_viewport_size({"width": w, "height": 844})
            for mode in ["dark", "light"]:
                overflow = page.evaluate("""mode => {
                  document.documentElement.dataset.theme = mode;
                  return document.documentElement.scrollWidth - innerWidth;
                }""", mode)
                assert overflow <= 0, (path, w, mode, overflow)
    print(f"PASS: {len(PAGES)} pages × 5 widths × 2 themes")


def inspect_library_frames(page, frames, start, end):
    """The overlapping centre of Act 24 must stay photographic throughout the move."""
    import base64
    import io
    from PIL import Image, ImageStat

    assert len(frames) >= 8, "Too few frames in the library transition"
    left = max(start["x"], end["x"])
    top = max(start["y"], end["y"])
    right = min(r["x"] + r["width"] for r in (start, end))
    bottom = min(r["y"] + r["height"] for r in (start, end))
    levels = []
    for data in frames:
        with Image.open(io.BytesIO(base64.b64decode(data))) as image:
            scale = image.width / page.viewport_size["width"]
            region = image.crop(tuple(round(v * scale) for v in (left+6, top+6, right-6, bottom-6)))
            levels.append(ImageStat.Stat(region.convert("L")).mean[0])
    # A clipped frame exposes the graphite backdrop. Additive blending doubles
    # the highlights. Both failures can pass the normal view-transition DOM test.
    print(f"Library: {len(frames)} frames, shared region luminance {min(levels):.1f}–{max(levels):.1f}")
    assert min(levels) > 65 and max(levels) < 165, "Photo clipped or overexposed"


def check_plate(page, act):
    page.wait_for_function("id => window.capturedGroups?.includes(`::view-transition-group(scene-${id})`)", arg=act)
    page.wait_for_function("window.plateFinished")
    samples = page.evaluate("window.plateSamples")
    assert len(samples) > 2
    for axis in zip(*samples):
        assert max(axis) - min(axis) < 1, (act, samples[0], samples[-1], min(axis), max(axis))
    print(f"Act {act}: stable target from first capture through teardown ({len(samples)} samples)")


def verify_handoff(page, origin, check_frames=False):
    # A successful navigation alone does not prove both image snapshots exist.
    page.evaluate("sessionStorage.removeItem('context-archive-order')")
    page.add_init_script("""addEventListener('pagereveal', event => {
      event.viewTransition?.ready.then(() => {
        window.capturedGroups = document.getAnimations().map(a => a.effect.pseudoElement);
        const plate = document.querySelector('.article-plate');
        if (!plate) return;
        window.plateSamples = [];
        const sample = () => {
          const r = plate.getBoundingClientRect();
          plateSamples.push([r.left, r.top, r.right, r.bottom]);
          if (!window.plateFinished) requestAnimationFrame(sample);
        };
        sample();
        event.viewTransition.finished.then(async () => {
          await document.fonts.ready;
          await plate.decode();
          setTimeout(() => { window.plateFinished = true; sample(); }, 500);
        });
      });
    })""")
    page.goto(origin, wait_until="domcontentloaded")
    page.locator(".reel-shot").first.click()
    page.wait_for_timeout(1050)
    page.locator(".reel-copy .ink-action").click()
    page.wait_for_url("**/articles/25/index.html")
    check_plate(page, "25")
    page.locator(".library-open").first.click()
    page.wait_for_timeout(720)
    row = page.locator('.library-item[data-act="24"]')
    row.hover()
    page.locator('.library-print img[data-act="24"]').wait_for()
    if check_frames:
        page.wait_for_timeout(570)
        start = page.locator(".library-print").bounding_box()
        client = page.context.new_cdp_session(page)
        frames = []

        def capture(event):
            frames.append(event["data"])
            client.send("Page.screencastFrameAck", {"sessionId":event["sessionId"]})

        client.on("Page.screencastFrame", capture)
        client.send("Page.startScreencast", {"format":"jpeg", "quality":85, "maxWidth":720})
    row.click()
    page.wait_for_url("**/articles/24/index.html")
    check_plate(page, "24")
    if check_frames:
        client.send("Page.stopScreencast")
        client.detach()
        end = page.locator(".article-plate").bounding_box()
        assert abs(start["width"]/start["height"] - end["width"]/end["height"]) < .001
        inspect_library_frames(page, frames, start, end)
    page.locator(".next-plate").scroll_into_view_if_needed()
    page.wait_for_function("document.querySelector('.next-plate')?.naturalWidth > 0")
    assert page.locator(".next-scene-actions,.article-previous,.article-hero .article-vocabulary-link").count() == 0
    assert page.locator(".article-vocabulary-end .article-vocabulary-link").count() == 1
    page.locator(".next-scene-title strong").click()
    page.wait_for_url("**/articles/25/index.html")
    check_plate(page, "25")
    print("PASS: shared photograph from reel, library and next scene to article")


def exercise(page, origin, captures):
    def snapshot(name):
        if captures:
            captures.mkdir(exist_ok=True, parents=True)
            page.screenshot(path=captures / f"{page.viewport_size['width']}-{name}.png")

    find = page.locator
    page.goto(origin)
    assert find(".reel-shot").count() == 25
    page.wait_for_function("document.querySelector('.reel-shot img').naturalWidth > 0")
    page.wait_for_timeout(900)
    snapshot("index")
    page.mouse.wheel(0, 640)
    page.wait_for_timeout(350)
    shot = find(".reel-shot").nth(8)
    shot.scroll_into_view_if_needed()
    y = page.evaluate("scrollY")
    assert y > 0
    if page.viewport_size["width"] < 1024:
        # Mobile toolbars resize the fixed containing block and innerHeight,
        # while vh, the strip apertures and scroll position stay unchanged.
        samples = shot.evaluate("""async shot => {
          const box = document.querySelector('.reel-bounds');
          const host = document.createElement('div');
          host.style.cssText = 'position:fixed;inset:0;transform:translateZ(0);pointer-events:none';
          box.before(host);
          host.append(box);
          const height = innerHeight;
          const descriptor = Object.getOwnPropertyDescriptor(window, 'innerHeight');
          const samples = [];
          for (const h of [height, height-80, height]) {
            host.style.height = h + 'px';
            Object.defineProperty(window,'innerHeight',{configurable:true,value:h});
            dispatchEvent(new Event('resize'));
            await new Promise(requestAnimationFrame);
            const style = getComputedStyle(shot.querySelector('img'));
            samples.push([style.height, style.transform, style.clipPath]);
          }
          Object.defineProperty(window,'innerHeight',descriptor);
          host.replaceWith(box);
          return samples;
        }""")
        assert samples[0] == samples[1] == samples[2], samples
    shot.click()
    page.wait_for_timeout(1100)
    snapshot("scene")
    # Opacity alone cannot catch an opaque photo sitting above a faded-in header.
    assert find(".reel-film").evaluate("""film => {
      const header = document.querySelector('.home-frame > .site-header');
      return !film.closest(':modal') && film.closest('.home-frame') === header.parentNode &&
        Number(getComputedStyle(film).zIndex) < Number(getComputedStyle(header).zIndex);
    }""")
    # Move away from the hovered opener. The last film frame must already
    # match the resting crop, even when the pointer ends over the back button.
    find(".reel-back").hover()
    handoff = page.evaluate("""async () => {
      const image = document.querySelectorAll('.reel-film img')[8];
      const sample = () => {
        const r = image.getBoundingClientRect();
        return [r.left, r.top, r.width, r.height, Number(getComputedStyle(image).opacity)];
      };
      document.querySelector('.reel-back').click();
      const moves = [...document.querySelectorAll('.reel-film img')].map(i => i.getAnimations()[0]);
      moves.forEach(a => { a.pause(); a.currentTime = a.effect.getTiming().duration - .01; });
      const last = sample();
      moves.forEach(a => a.finish());
      await new Promise(resolve => document.querySelector('.reel-stage')
        .addEventListener('close', resolve, {once:true}));
      return [last, sample()];
    }""")
    assert all(abs(a-b) < .1 for a,b in zip(*handoff)), handoff
    assert abs(handoff[0][-1] - handoff[1][-1]) < .005, handoff
    shot.click()
    page.wait_for_timeout(1100)
    assert find(".reel-back").evaluate("""el => {
      const style = getComputedStyle(el);
      return style.outlineStyle === 'none' && style.boxShadow === 'none';
    }"""), "pointer opening left a focus ring on the back button"
    assert find(".reel-copy .ink-action").evaluate(
        "el => getComputedStyle(el,'::after').content === 'none'")
    if page.viewport_size["width"] >= 1024:
        page.keyboard.press("Tab")
        assert find(".reel-back").evaluate("""el =>
            el.matches(':focus-visible') && getComputedStyle(el).outlineStyle !== 'none'""")
    before = find(".reel-copy h2").inner_text()
    find('.reel-turn[data-step="1"]').click()
    page.wait_for_timeout(1200)
    assert find(".reel-copy h2").inner_text() != before
    # A final-state check misses a header that pops in only after dialog.close().
    page.evaluate("""() => {
      const header = document.querySelector('.site-header');
      const dialog = document.querySelector('.reel-stage');
      window.returnFrames = [];
      function sample() {
        if (!dialog.open) return;
        const style = getComputedStyle(header);
        window.returnFrames.push(style.visibility === 'visible' ? Number(style.opacity) : 0);
        requestAnimationFrame(sample);
      }
      sample();
    }""")
    page.mouse.wheel(0, 120)
    find(".reel-stage").wait_for(state="hidden")
    frames = page.evaluate("window.returnFrames")
    assert frames[0] < .05 and any(.05 < x < .95 for x in frames) and frames[-1] > .98, frames
    assert abs(page.evaluate("scrollY") - y) < 2, (y,page.evaluate("scrollY"))
    assert find(".reel-shot img").count() == 25
    shot.click()
    page.keyboard.press("ArrowDown")
    page.keyboard.press("ArrowDown")
    assert find(".reel-film .selected").get_attribute("src").endswith("/15.webp")
    page.keyboard.press("Escape")
    find(".reel-stage").wait_for(state="hidden")
    assert abs(page.evaluate("scrollY") - y) < 2, (y,page.evaluate("scrollY"))
    assert shot.evaluate("el => document.activeElement === el")
    find(".reel-filter select").select_option(index=1)
    count = find(".reel-shot").count()
    assert 0 < count < 25
    find(".reel-filter select").select_option(index=0)
    assert not find(".reel-view").count()
    assert not find(".article-index").is_visible()
    find('[data-order="asc"]').click()
    assert find(".reel-shot img").first.get_attribute("src").endswith("/01.webp")
    find(".reel-filter select").select_option(index=1)
    newest = find(".reel-shot img").last.get_attribute("src").split("/")[-1].split(".")[0]
    assert find(".reel-resume i").inner_text() == newest
    find(".reel-filter select").select_option(index=0)
    find(".reel-random").click()
    find(".reel-stage").wait_for(state="visible")
    page.keyboard.press("Escape")
    find(".reel-stage").wait_for(state="hidden")
    find(".site-header .library-open").click()
    page.wait_for_timeout(850)
    snapshot("library")
    assert find(".library-articles .library-number").count() == 25
    assert find(".library-destinations a").count() == 4
    find(".library-item").first.focus()
    page.keyboard.press("ArrowDown")
    assert find(".library-item:focus").get_attribute("data-act") == "24"
    if page.viewport_size["width"] >= 1024:
        find('.library-print img[data-act="24"]').wait_for()
    else:
        page.wait_for_function("document.querySelector('.library-item img').naturalWidth > 0")
    page.keyboard.press("Escape")
    find(".library-dialog").wait_for(state="hidden")
    assert page.evaluate("document.activeElement.matches('.library-open')")
    if page.viewport_size["width"] < 1024:
        client = page.context.new_cdp_session(page)

        def swipe(start, end):
            for kind, point in [("touchStart",start), ("touchMove",end), ("touchEnd",None)]:
                client.send("Input.dispatchTouchEvent", {
                    "type": kind, "touchPoints": [{"x":point[0], "y":point[1]}] if point else []
                })

        page.evaluate("window.scrollTo({top:0,behavior:'instant'})")
        find(".reel-shot").first.tap()
        page.wait_for_timeout(230)
        swipe((180, 420), (180, 325))
        find(".reel-stage").wait_for(state="hidden")
        # A tap immediately after the preview swipe can be suppressed by Chrome.
        find(".library-open").first.click()
        find(".library-dialog").wait_for(state="visible")
        page.wait_for_timeout(680)
        page.evaluate("""() => {
          const dialog = document.querySelector('.library-dialog');
          window.slidePositions = [];
          dialog.addEventListener('touchend', () => {
            function sample() {
              if (!dialog.open) return;
              slidePositions.push(dialog.getBoundingClientRect().right);
              requestAnimationFrame(sample);
            }
            sample();
          }, {once:true});
        }""")
        swipe((320, 420), (65, 420))
        find(".library-dialog").wait_for(state="hidden")
        positions = page.evaluate("slidePositions")
        assert positions and positions[0] > 100 and min(positions) < 25, positions
        assert all(b <= a + .5 for a, b in zip(positions, positions[1:])), positions
        client.detach()
    print(f"PASS: {page.viewport_size['width']}px reel, navigation, focus & scroll restoration")


def verify_reader(page, origin):
    mobile = page.viewport_size["width"] < 1024
    find = page.locator
    page.goto(origin)
    if not mobile:
        find(".reel-random").hover()
    assert find(".reel-random").evaluate("""el => {
        const icon = el.querySelector("svg");
        return !el.querySelector(".roll-label") && getComputedStyle(icon).transform === "none"
          && ["::before","::after"].every(p => getComputedStyle(el,p).content === "none");
    }""")
    assert not find(".reading-progress").is_visible()
    page.goto(origin + "articles/01/index.html")
    page.evaluate("""() => {
      window.plays = 0;
      const play = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play = function () {
        this.muted = true;
        return play.call(this).then(() => { ++window.plays; });
      };
    }""")

    def choose(selector):
        find(selector).evaluate("e => e.click()")

    def activate(el):
        el.tap() if mobile else el.click()

    part = find("#part-2")
    part.evaluate("el => scrollBy({top:el.getBoundingClientRect().top-94,behavior:'instant'})")
    page.wait_for_timeout(450)
    y = part.bounding_box()["y"]
    choose('[data-mode="english"]')
    assert abs(part.bounding_box()["y"]-y) < 2, "chapter moved"
    para = find("#part-2 [data-panel=english] p.english").first
    para.evaluate("el => scrollBy({top:el.getBoundingClientRect().top-65,behavior:'instant'})")
    page.wait_for_timeout(400)
    y = para.bounding_box()["y"]
    choose("#show-translation")
    page.wait_for_timeout(250)
    assert abs(para.bounding_box()["y"]-y) < 2, "translation moved paragraph"
    choose('[data-mode="recall"]')
    blank = find("#part-2 button.recall-blank").first
    blank.evaluate("el => el.scrollIntoView({block:'center',behavior:'instant'})")
    page.wait_for_timeout(400)
    activate(blank)
    revealed = find(".recall-blank.is-revealed")
    if mobile:
        revealed.tap()
    else:
        revealed.focus()
        page.keyboard.press("Enter")
    card = find(".word-popover")
    card.wait_for()
    page.wait_for_timeout(300)
    box = card.bounding_box()
    for axis, length in [("x","width"), ("y","height")]:
        assert 0 <= box[axis] <= page.viewport_size[length]-box[length]+1, box
    for pressed in ["true", "false"]:
        activate(find(".popover-fav"))
        assert find(".popover-fav").get_attribute("aria-pressed") == pressed
    plays = page.evaluate("window.plays")
    for n in range(2):
        activate(find(".popover-speak"))
        page.wait_for_function("n => window.plays > n", arg=plays+n)
    if mobile:
        page.touchscreen.tap(4, 130)
    else:
        page.keyboard.press("Escape")
    card.wait_for(state="hidden")
    choose("#show-hints")
    assert revealed.count() == 1
    choose("#reset-recall")
    assert not revealed.count() and find("#reset-recall").is_disabled()
    if not mobile:
        find(".next-plate").scroll_into_view_if_needed()
        page.wait_for_timeout(450)
        for selector in [".desktop-modes", ".desktop-toc"]:
            tools = find(selector).bounding_box()
            assert tools["y"]+tools["height"] <= find(".next-plate").bounding_box()["y"]
    print(f"PASS: {page.viewport_size['width']}px chapter, translation, recall, lookup, favorites, replay")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--channel", default="chrome", help="chrome, msedge or chromium")
    parser.add_argument("--captures", type=Path, help="optional screenshot directory")
    parser.add_argument("--widths", action="store_true", help="also check every route")
    parser.add_argument("--frames", action="store_true", help="check compositor frames with Pillow")
    args = parser.parse_args()
    handler = functools.partial(LocalFiles, directory=str(ROOT))
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server, sync_playwright() as pw:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        origin = f"http://127.0.0.1:{server.server_port}/"
        browser = pw.chromium.launch(channel=args.channel)
        errors = []

        def route(r):
            if not r.request.url.startswith(origin):
                return r.abort()
            if r.request.url.startswith(origin + "api/"):
                return r.fulfill(json={"user": None})
            return r.continue_()

        for w, mode in [(1440, "dark"), (390, "light")]:
            page = browser.new_page(viewport={"width": w, "height": 844},
                                    color_scheme=mode, has_touch=w < 1024)
            page.set_default_timeout(6000)
            page.route("**/*", route)
            page.on("pageerror", lambda exc: errors.append(str(exc)))
            if args.frames:
                verify_return_frames(page, origin)
            exercise(page, origin, args.captures)
            if w == 1440 and page.evaluate("'onpagereveal' in window"):
                verify_handoff(page, origin, args.frames)
            verify_reader(page, origin)
            if args.widths and w == 390:
                verify_widths(page, origin)
            page.close()
        browser.close()
        server.shutdown()
        assert not errors, errors


if __name__ == "__main__":
    main()
