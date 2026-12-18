// Local files only: no production API, credentials or external font requests.
// CHROMIUM_PATH=/path/to/chromium node checks/reader-scroll.cjs
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const source = path.resolve(process.env.CE_SOURCE_DIR || path.join(__dirname, '..'));
const origin = 'http://context-english.test';
let passed = 0;
const check = (value, label) => { assert.ok(value, label); passed++; console.log('PASS ' + label); };
const frame = page => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
const scroll = async (page, top) => { await page.evaluate(top => scrollTo({ top, behavior: 'instant' }), top); await frame(page); };
const geometry = page => page.evaluate(() => {
  const header = document.querySelector('.site-header');
  const hero = document.querySelector('.article-hero');
  const rect = element => { const r = element.getBoundingClientRect(); return { top: r.top, bottom: r.bottom, height: r.height, width: r.width }; };
  return { header: rect(header), pill: rect(header.querySelector('.header-pill')), tools: rect(header.querySelector('.header-end')),
    heroY: hero.getBoundingClientRect().bottom + scrollY, y: scrollY, compact: header.classList.contains('is-reading') };
});

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium', headless: true, args: ['--no-sandbox'] });
  try {
    const errors = [];
    async function setup(width, theme, reducedMotion = 'no-preference') {
      const context = await browser.newContext({ viewport: { width, height: 844 }, hasTouch: width < 1024, reducedMotion });
      await context.addInitScript(theme => localStorage.setItem('context-theme', theme), theme);
      await context.route('**/*', route => {
        const url = new URL(route.request().url());
        if (url.origin !== origin) return route.abort();
        const file = path.resolve(source, '.' + decodeURIComponent(url.pathname));
        if (!file.startsWith(source + path.sep) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return route.fulfill({ status: 404, body: '' });
        return route.fulfill({ path: file });
      });
      const page = await context.newPage();
      page.on('pageerror', error => errors.push(error.message));
      return { context, page };
    }

    for (const width of [360, 390, 1023, 1024, 1440, 1920]) for (const theme of ['light', 'dark']) {
      const { context, page } = await setup(width, theme);
      const label = `${width}/${theme}`;
      await page.goto(origin + '/articles/01/index.html');
      await frame(page);
      const start = await geometry(page);
      const boundary = start.heroY - start.header.bottom;
      await page.evaluate(() => {
        window.readerTransitions = 0;
        let previous = document.querySelector('.site-header').classList.contains('is-reading');
        new MutationObserver(() => {
          const next = document.querySelector('.site-header').classList.contains('is-reading');
          if (previous !== next) { window.readerTransitions++; previous = next; }
        }).observe(document.querySelector('.site-header'), { attributes: true, attributeFilter: ['class'] });
      });
      await scroll(page, boundary + 2);
      const during = await geometry(page);
      await page.waitForTimeout(1000);
      const settled = await geometry(page);
      check(await page.evaluate(() => window.readerTransitions === 1), label + ' one transition when stopping at boundary');
      check(settled.compact && Math.abs(settled.y - during.y) < 1, label + ' no self scrolling after release');
      check(Math.abs(settled.header.height - start.header.height) < .1 && Math.abs(settled.heroY - start.heroY) < .1, label + ' stable header flow and article position');
      check(Math.abs(settled.pill.height - 52) < .1 && Math.abs(settled.tools.height - 52) < .1, label + ' original compact capsule sizes');
      if (width >= 1024) {
        check(await page.evaluate(() => {
          const header = document.querySelector('.site-header');
          const tools = header.querySelector('.header-end').getBoundingClientRect();
          const context = header.querySelector('.header-reading-context').getBoundingClientRect();
          const ai = header.querySelector('.assistant-open').getBoundingClientRect();
          const library = header.querySelector('.library-open').getBoundingClientRect();
          const centered = r => r.width >= 40 && Math.abs(r.top + r.height / 2 - innerHeight / 2) < 1;
          const rows = [...document.querySelectorAll('.desktop-toc a, .desktop-modes .mode-list button')]
            .map(el => el.getBoundingClientRect());
          return context.right <= tools.left && centered(library) && centered(ai) &&
            library.left === 0 && Math.abs(ai.right - document.body.clientWidth) < 1 &&
            rows.every(r => r.height === rows[0].height) &&
            Math.abs(rows[0].top - document.querySelector('.desktop-toc a').getBoundingClientRect().top) < 1 &&
            header.querySelector('.header-act').textContent === '01';
        }), label + ' compact header, centered edge controls and matching reader rows');
      }
      check(Math.abs(start.tools.width - settled.tools.width) < 1 &&
        Math.abs(start.pill.width - settled.pill.width) < 1 &&
        Math.abs(start.tools.top - settled.tools.top) < 1, label + ' tools remain stationary when chapter replaces brand');
      for (const offset of [-1, 1, -1, 1, 0]) await scroll(page, boundary + offset);
      check(await page.evaluate(() => window.readerTransitions === 1), label + ' tiny touch jitter does not toggle state');
      await scroll(page, boundary - 10);
      await page.waitForTimeout(360);
      check(!(await geometry(page)).compact && await page.evaluate(() => window.readerTransitions === 2), label + ' scrolling back restores brand once');
      check(await page.locator('.site-header .site-name').getAttribute('aria-hidden') === 'false' && await page.locator('.header-reading-context').getAttribute('tabindex') === '-1', label + ' restored brand accessibility');

      await page.locator('#part-2').evaluate(section => section.scrollIntoView({ block: 'start', behavior: 'instant' }));
      await frame(page); await page.waitForTimeout(360);
      check(await page.locator('.header-reading-context').getAttribute('href') === '#part-2' && await page.locator('.header-part-number').textContent() === '02' && await page.locator('.mobile-toc-open strong').textContent() === '02', label + ' section number, link and counter update');
      check(await page.locator('[data-part-target="part-2"]').evaluateAll(links => links.every(link => link.classList.contains('is-active') && link.getAttribute('aria-current') === 'true')), label + ' both outlines stay synchronized');
      check(await page.locator('.header-reading-context').getAttribute('aria-hidden') === 'false' && await page.locator('.site-header .site-name').getAttribute('tabindex') === '-1', label + ' compact context accessibility');
      check(await page.evaluate(() => {
        const ratio = scrollY / (document.documentElement.scrollHeight - innerHeight);
        const scale = new DOMMatrix(getComputedStyle(document.querySelector('.reading-progress span')).transform).a;
        return Math.abs(ratio - scale) < .001;
      }), label + ' progress matches reading position');

      // A stationary synthetic scroll burst must not rewrite text or outlines.
      const mutations = await page.evaluate(async () => {
        let mutations = 0;
        const observer = new MutationObserver(records => { mutations += records.length; });
        for (const element of document.querySelectorAll('.header-reading-context, .mobile-toc-open, [data-part-target]')) observer.observe(element, { subtree: true, attributes: true, childList: true, characterData: true });
        for (let i = 0; i < 50; i++) dispatchEvent(new Event('scroll'));
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        observer.disconnect(); return mutations;
      });
      check(mutations === 0, label + ' no redundant title, counter or outline mutations');
      await page.locator('[data-mode="english"]').evaluate(button => button.click());
      await frame(page);
      check(await page.locator('.header-reading-context').getAttribute('href') === '#part-2', label + ' mode switch retains current section');
      await page.locator('[data-mode="weave"]').evaluate(button => button.click());
      await frame(page);
      check(await page.locator('.header-reading-context').getAttribute('href') === '#part-2', label + ' reverse mode switch retains current section');
      await page.locator('[data-mode="english"]').evaluate(button => button.click());
      await frame(page);
      await page.locator('[data-reading-size="large"]').evaluate(button => button.click());
      await frame(page);
      check(await page.evaluate(() => document.documentElement.dataset.readingSize === 'large' && document.documentElement.scrollWidth <= innerWidth), label + ' large type and no horizontal overflow');
      await page.locator('.settings-open').evaluate(button => button.click());
      await page.waitForTimeout(360);
      check(await page.locator('.settings-dialog:not(.theme-popover)').evaluate(dialog => {
        const pill = document.querySelector('.header-pill').getBoundingClientRect();
        const tools = document.querySelector('.header-end').getBoundingClientRect();
        const rect = dialog.getBoundingClientRect();
        return dialog.open && Math.abs(rect.top - pill.bottom - 10) < 1 && Math.abs(rect.right - tools.right) < 1;
      }), label + ' settings stay below visible capsule and aligned with right controls');
      const themeChoice = page.locator(`.settings-dialog:not(.theme-popover) [data-theme-choice="${theme === 'light' ? 'dark' : 'light'}"]`);
      check(await themeChoice.isVisible(), label + ' settings contain theme control');
      check(!await page.locator('.theme-btn').isVisible(), label + ' no duplicate theme button');
      check(await page.locator('.auto-speak-row').isVisible() === (width < 1024), label + ' auto-speak setting hidden on desktop');
      await themeChoice.click();
      await page.keyboard.press('Escape');
      await page.waitForFunction(() => !document.querySelector('.settings-dialog').open);
      await page.waitForFunction(previous => document.documentElement.dataset.theme !== previous, theme);
      await page.locator('.site-header .library-open').click(); await page.waitForTimeout(360);
      check(await page.locator('.library-dialog').evaluate(dialog => dialog.open), label + ' reading library opens');
      await page.keyboard.press('Escape');
      await page.waitForFunction(() => !document.querySelector('.library-dialog').open);
      check(await page.locator('.library-dialog').evaluate(dialog => !dialog.open), label + ' reading library closes');
      // Keep the word visible so this exercises a real pointer interaction.
      const word = page.locator('#part-2 [data-panel="english"] .vocab').first();
      await word.scrollIntoViewIfNeeded(); await word.click();
      await page.waitForTimeout(260);
      check(await page.locator('.word-popover').evaluate(dialog => dialog.open), label + ' word card opens after scrolling');
      await page.keyboard.press('Escape');
      await page.waitForFunction(() => !document.querySelector('.word-popover').open);
      check(await page.locator('.word-popover').evaluate(dialog => !dialog.open), label + ' word card closes');
      await context.close();
    }

    // Every article shares the controller, including articles without an English panel.
    const all = await setup(390, 'light');
    for (let i = 1; i <= 25; i++) {
      const id = String(i).padStart(2, '0');
      await all.page.goto(`${origin}/articles/${id}/index.html`);
      await scroll(all.page, 10000);
      check(await all.page.evaluate(() => {
        const sections = [...document.querySelectorAll('.part-section')];
        let current = sections[0];
        sections.forEach(section => { if (section.getBoundingClientRect().top <= innerHeight * .3) current = section; });
        return document.querySelector('.header-reading-context').getAttribute('href') === '#' + current.id && document.documentElement.scrollWidth <= innerWidth;
      }), `article ${id} context and overflow`);
    }
    await all.context.close();
    const reduced = await setup(390, 'dark', 'reduce');
    await reduced.page.goto(origin + '/articles/23/index.html'); await scroll(reduced.page, 800);
    check(await reduced.page.evaluate(() => ['.header-pill', '.header-end'].every(selector => getComputedStyle(document.querySelector(selector)).transitionDuration === '0s')), 'reduced motion disables both capsule transitions');
    await reduced.page.setViewportSize({ width: 1440, height: 900 }); await frame(reduced.page);
    check(await reduced.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'resize across desktop breakpoint');
    await reduced.context.close();

    const shared = await setup(390, 'light');
    for (const file of ['index.html', 'sentences/index.html', 'favorites/index.html']) {
      await shared.page.goto(`${origin}/${file}`); await scroll(shared.page, 400);
      check(await shared.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), file + ' shared scroll controller smoke test');
    }
    await shared.page.goto(origin + '/articles/23/index.html');
    await shared.page.locator('#part-2').evaluate(section => section.scrollIntoView());
    await shared.page.waitForFunction(() =>
      JSON.parse(localStorage.getItem('context-guest-reading') || '{}').progress?.['23']?.part === 'part-2');
    await shared.page.goto(origin + '/favorites/index.html');
    await shared.page.locator('.site-header .library-open').click();
    const continueLink = shared.page.locator('.continue-reading');
    const resumeUrl = new URL(await continueLink.getAttribute('href'));
    check(resumeUrl.pathname === '/articles/23/index.html' && resumeUrl.searchParams.get('resume') === 'part-2' && !resumeUrl.hash, 'favorites link preserves the reading position at the site root');
    await continueLink.click();
    await shared.page.waitForURL(url => url.pathname === resumeUrl.pathname);
    await shared.page.waitForFunction(() => Math.abs(document.querySelector('#part-2').getBoundingClientRect().top) < innerHeight);
    check(await shared.page.locator('.article[data-article="23"]').isVisible(), 'favorites link opens the saved article');
    await shared.context.close();
    check(errors.length === 0, 'no browser JavaScript errors: ' + errors.join('; '));
    console.log(`RESULT ${passed} PASS, 0 FAIL`);
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
