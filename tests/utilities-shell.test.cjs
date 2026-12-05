// Serve the repository at localhost:8765 and run with Playwright.
// Validates the shared sidebar without changing the individual tool logic.
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
    args: ['--no-sandbox']
  });
  try {
    const css = readFileSync(join(__dirname, '../tools/shared/utilities-shell.css'), 'utf8');
    assert.match(css,
      /\.utilities-menu > \.utilities-active-indicator\s*\{\s*z-index:\s*0/,
      'Sliding highlight should be beneath the menu rows');
    assert.doesNotMatch(css, /view-transition-name:\s*utilities-active\s*;/,
      'The highlight must not become an overlay snapshot');
    assert.match(css,
      /html\.utilities-inplace-navigation[^}]+\.utilities-menu > a\s*\{\s*view-transition-name:\s*none/s,
      'Sidebar icons and labels must stay live while the right panel changes');
    assert.match(css,
      /::view-transition-image-pair\(utilities-surface\)\s*\{[^}]*background:\s*var\(--utility-surface, #fff\)[^}]*overflow:\s*clip/s,
      'The surface must paint the interpolated rectangle instead of stretching an image');
    assert.match(css,
      /::view-transition-new\(utilities-surface\)\s*\{[^}]*opacity:\s*0/s,
      'Hide aspect-ratio-dependent surface snapshots');

    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));

    // Hold the enhancement script back: the sidebar and two-column layout
    // must already be present in the HTML before the script runs.
    const slow = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    let releaseScript;
    await slow.route('**/utilities-shell.js?v=12', async route => {
      await new Promise(resolve => { releaseScript = resolve; });
      await route.continue();
    });
    await slow.goto('http://localhost:8765/tools/qr/', { waitUntil: 'commit' });
    await slow.locator('aside.utilities-sidebar').waitFor({ state: 'attached' });
    assert.equal(await slow.locator('body.utilities-shell > main > .utilities-sidebar').isVisible(), true);
    assert.equal(await slow.locator('main > .card').isVisible(), true);
    const [leftPanel, rightPanel] = await Promise.all([
      slow.locator('main > .utilities-sidebar').boundingBox(),
      slow.locator('main > .card').boundingBox()
    ]);
    assert.ok(rightPanel.x >= leftPanel.x + leftPanel.width);
    assert.ok(releaseScript, 'The delayed script request should have started');
    releaseScript();
    await slow.waitForLoadState('domcontentloaded');
    await slow.close();

    await page.addInitScript(() => {
      window.__documentTransitionSeen = false;
      addEventListener('pagereveal', event => {
        if (event.viewTransition) window.__documentTransitionSeen = true;
      });
    });
    await page.goto('http://localhost:8765/tools/shape-mask/');
    const links = page.locator('.utilities-menu a');
    assert.equal(await links.count(), 10);
    assert.equal(await page.locator('.utilities-menu a[href*="basketball"]').count(), 0);
    assert.equal(await page.locator('.utilities-menu a[aria-current="page"]').count(), 1);
    assert.equal(await page.locator('.utilities-menu a[aria-current="page"] .utilities-name').innerText(), 'Shape Mask Converter');
    assert.equal(await page.locator('.utilities-sidebar').isVisible(), true);
    assert.equal(await page.locator('.utilities-toggle').isVisible(), false);
    assert.equal(await page.locator('.utilities-menu img').evaluateAll(
      images => images.every(image => image.complete && image.naturalWidth > 0)
    ), true);
    assert.equal(await page.locator('.utilities-menu a[href="../qr/"] img').getAttribute('src'),
      '../assets/icons/qr-paper.png');
    assert.equal(await page.locator('main > .card').evaluate(
      element => getComputedStyle(element).viewTransitionName
    ), 'utilities-content');

    // Arc/Chromium now uses the same persistent host as Firefox for tab
    // changes: the left sidebar never unmounts and never gets snapshotted.
    await page.evaluate(() => {
      window.__sidebarIdentity = document.querySelector('.utilities-sidebar');
      window.__mainIdentity = document.querySelector('main');
    });
    // Moving the pointer onto a tool warms one isolated candidate without
    // replacing the current panel. The click must reuse the same frame.
    await page.locator('.utilities-menu a[href="../qr/"]').hover();
    await page.waitForFunction(() => {
      const frame = document.querySelector('main > .utilities-frame-slot > iframe');
      return frame?.contentDocument?.documentElement?.classList.contains('utilities-embedded') &&
        frame.contentDocument.readyState === 'complete';
    });
    await page.evaluate(() => {
      window.__warmFrame = document.querySelector('main > .utilities-frame-slot > iframe');
    });
    assert.ok(page.url().endsWith('/tools/shape-mask/'));
    await page.locator('.utilities-menu a[href="../qr/"]').click();
    await page.waitForURL('**/tools/qr/');
    assert.equal(await page.evaluate(() =>
      document.querySelector('main > .utilities-frame-slot > iframe') === window.__warmFrame
    ), true, 'The prepared frame should be reused on click');
    await page.locator('main > .utilities-frame-slot > iframe').waitFor({ state: 'visible' });
    assert.equal(await page.evaluate(() =>
      document.querySelector('.utilities-sidebar') === window.__sidebarIdentity &&
      document.querySelector('main') === window.__mainIdentity
    ), true, 'The sidebar and its icons must stay mounted');
    assert.equal(await page.locator('.utilities-menu a[aria-current="page"] .utilities-name').innerText(), 'Bulk QR Code Generator');
    assert.equal(await page.frameLocator('main > .utilities-frame-slot > iframe').locator('#paste').count(), 1);
    assert.equal(await page.evaluate(() =>
      getComputedStyle(document.querySelector('.utilities-sidebar')).viewTransitionName
    ), 'none');
    assert.equal(await page.locator('.utilities-menu img').count(), 10);
    const indicatorStack = await page.evaluate(() => {
      const menu = document.querySelector('.utilities-menu');
      const indicator = menu.querySelector('.utilities-active-indicator');
      return {
        name: getComputedStyle(indicator).viewTransitionName,
        rowZ: getComputedStyle(menu.querySelector('a[aria-current="page"]')).zIndex,
        indicatorZ: getComputedStyle(indicator).zIndex
      };
    });
    assert.equal(indicatorStack.name, 'none');
    assert.equal(indicatorStack.rowZ, '1');
    assert.ok(Number(indicatorStack.indicatorZ) < Number(indicatorStack.rowZ));

    await page.setViewportSize({ width: 375, height: 812 });
    assert.equal(await page.locator('.utilities-toggle').isVisible(), false);
    const mobileMenu = page.locator('.utilities-menu');
    assert.equal(await mobileMenu.isVisible(), true);
    assert.equal(await links.first().isVisible(), true);
    const geometry = await mobileMenu.evaluate(menu => {
      const items = [...menu.querySelectorAll(':scope > a')];
      const first = items[0].getBoundingClientRect();
      const last = items.at(-1).getBoundingClientRect();
      const selected = menu.querySelector('[aria-current="page"]').getBoundingClientRect();
      const bounds = menu.getBoundingClientRect();
      return {
        horizontal: first.top === last.top && first.left < last.left,
        scrollable: menu.scrollWidth > menu.clientWidth,
        iconOnly: items.every(item => getComputedStyle(item.querySelector('.utilities-name')).clipPath === 'inset(50%)'),
        selectionVisible: selected.left >= bounds.left && selected.right <= bounds.right
      };
    });
    assert.deepEqual(geometry, { horizontal: true, scrollable: true, iconOnly: true, selectionVisible: true });
    async function assertSeparateMobilePanels(targetPage, contentSelector) {
      assert.equal(await targetPage.locator('.utilities-sidebar > .utilities-home').isVisible(), false);
      assert.equal(await targetPage.locator('.utilities-sidebar > .utilities-overview').isVisible(), true);
      const [panel, surface, content] = await Promise.all([
        targetPage.locator('main > .utilities-sidebar').boundingBox(),
        targetPage.locator('main > .utilities-sidebar > .utilities-surface').boundingBox(),
        targetPage.locator(contentSelector).boundingBox()
      ]);
      assert.deepEqual(surface, panel, 'Navigation background must match its own panel');
      assert.ok(content.y >= panel.y + panel.height + 9, 'Content must start below the navigation panel with a gap');
      assert.ok(Math.abs(content.x - panel.x) < 1 && Math.abs(content.width - panel.width) < 1,
        'Navigation and content panels must have aligned edges');
    }
    await assertSeparateMobilePanels(page, 'main > .utilities-frame-slot:not([aria-hidden])');
    async function assertNoPageOverflow(targetPage) {
      const widths = await targetPage.evaluate(() => {
        const root = document.documentElement;
        window.scrollTo(100, window.scrollY);
        return { viewport: root.clientWidth, root: root.scrollWidth,
          body: document.body.scrollWidth, x: window.scrollX };
      });
      assert.ok(widths.root <= widths.viewport && widths.body <= widths.viewport,
        'Document must fit viewport: ' + JSON.stringify(widths));
      assert.equal(widths.x, 0, 'Only the utility strip may pan horizontally');
    }
    const mobileChat = await browser.newPage({ viewport: { width: 320, height: 640 }, colorScheme: 'dark', isMobile: true, hasTouch: true });
    for (const width of [320, 360, 375, 390, 430]) {
      await mobileChat.setViewportSize({ width, height: 640 });
      await mobileChat.goto('http://localhost:8765/tools/chat/');
      await assertSeparateMobilePanels(mobileChat, 'main > .card');
      await assertNoPageOverflow(mobileChat);
      const strip = mobileChat.locator('.utilities-menu');
      assert.equal(await strip.evaluate(el => el.scrollWidth > el.clientWidth), true);
      assert.ok(await strip.locator('a').first().evaluate(el => el.getBoundingClientRect().width >= 44));
      await strip.evaluate(el => { el.scrollLeft = 0; });
      await strip.evaluate(el => { el.scrollLeft = el.scrollWidth; });
      assert.ok(await strip.evaluate(el => el.scrollLeft > 0));
      await assertNoPageOverflow(mobileChat);
    }
    await mobileChat.setViewportSize({ width: 320, height: 640 });
    for (const tool of ['shape-mask', 'stretch-repeat', 'repeat', 'stretchable', 'trim', 'barcode', 'qr', 'image-grid', 'pdf-inspector']) {
      await mobileChat.goto('http://localhost:8765/tools/' + tool + '/');
      await assertSeparateMobilePanels(mobileChat, 'main > .card');
      await assertNoPageOverflow(mobileChat);
    }
    await mobileChat.goto('http://localhost:8765/tools/');
    await assertNoPageOverflow(mobileChat);
    // The Duo's browser-owned controls extend the solid canvas colour,
    // not the webpage's gradient. Test both outer-display orientations.
    for (const viewport of [{ width: 382, height: 580 }, { width: 594, height: 368 }]) {
      await mobileChat.setViewportSize(viewport);
      await mobileChat.goto('http://localhost:8765/tools/chat/');
      for (const theme of ['light', 'dark']) {
        const canvas = await mobileChat.evaluate(theme => {
          document.documentElement.dataset.utilityTheme = theme;
          const root = getComputedStyle(document.documentElement);
          const body = getComputedStyle(document.body);
          return { rootColor: root.backgroundColor, bodyColor: body.backgroundColor,
            rootImage: root.backgroundImage, bodyImage: body.backgroundImage };
        }, theme);
        assert.equal(canvas.rootColor, theme === 'light' ? 'rgb(33, 132, 252)' : 'rgb(6, 9, 14)');
        assert.equal(canvas.bodyColor, canvas.rootColor);
        assert.equal(canvas.rootImage, 'none');
        assert.equal(canvas.bodyImage, 'none');
      }
      await assertNoPageOverflow(mobileChat);
    }
    await mobileChat.setViewportSize({ width: 1024, height: 768 });
    assert.match(await mobileChat.evaluate(() => getComputedStyle(document.body).backgroundImage), /radial-gradient/);
    await mobileChat.close();

    assert.equal(await page.getByRole('link', { name: 'Trim SVG Contents', exact: true }).count(), 1);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth), false);

    await page.locator('.utilities-menu a[href="../trim/"]').click();
    await page.waitForURL('**/tools/trim/');
    assert.equal(await page.frameLocator('main > .utilities-frame-slot > iframe').locator('#drop-area').count(), 1);
    assert.equal(await page.evaluate(() =>
      document.querySelector('.utilities-sidebar') === window.__sidebarIdentity
    ), true);
    assert.equal(await page.locator('.utilities-menu a[aria-current="page"] .utilities-name').innerText(), 'Trim SVG Contents');
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth), false);
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.locator('.utilities-overview').click();
    await page.waitForURL('**/tools/');
    assert.equal(await page.locator('main.utilities-overview-card > nav > a').count(), 9);
    assert.equal(await page.locator('main.utilities-overview-card .ask-joelgpt[href="/tools/chat/"]').count(), 1);
    assert.equal(await page.evaluate(() =>
      document.querySelector('.utilities-sidebar') === window.__sidebarIdentity &&
      document.querySelector('main.utilities-host') === window.__mainIdentity
    ), true, 'Returning to the overview must not replace the top document or sidebar');
    assert.equal(await page.locator('main.card > .utilities-surface').evaluate(
      element => getComputedStyle(element).viewTransitionName
    ), 'utilities-surface');

    // The overview retains its illustrated cards and transitions into the shell.
    const overviewIcons = await page.locator('main.utilities-overview-card > nav > a .tool-icon')
      .evaluateAll(images => images.map(image => image.getAttribute('src').split('/').pop()));
    await page.locator('main.utilities-overview-card > nav > a[href="/tools/shape-mask/"]').click();
    await page.waitForURL('**/tools/shape-mask/');
    const sidebarIcons = await page.locator('.utilities-menu a:not([href$="/chat/"]) img')
      .evaluateAll(images => images.map(image => image.getAttribute('src').split('/').pop()));
    assert.deepEqual(sidebarIcons, overviewIcons);
    assert.equal(await page.locator('.utilities-sidebar').isVisible(), true);
    // Both the overview card and this utility sidebar must share the name;
    // the right content card must use a different name, so it can enter.
    assert.equal(await page.locator('.utilities-sidebar > .utilities-surface').evaluate(
      element => getComputedStyle(element).viewTransitionName
    ), 'utilities-surface');
    assert.equal(await page.locator('main > .card').evaluate(
      element => getComputedStyle(element).viewTransitionName
    ), 'utilities-content');

    // The nine utility tiles exist in BOTH grid and sidebar. JoelGPT is a
    // separate header link and sidebar entry. This is what
    // causes nine spatial moves, rather than one large grid snapshot fade.
    const sidebarNames = await page.locator('.utilities-menu > a:not([href$="/chat/"])').evaluateAll(
      links => links.map(link => getComputedStyle(link).viewTransitionName)
    );
    assert.equal(new Set(sidebarNames).size, 9);
    assert.ok(sidebarNames.every(name => name.startsWith('utilities-tile-')));
    assert.equal(await page.locator('.utilities-frame-slot').count(), 0,
      'Returning to the original tool should reuse its original card');
    await page.locator('.utilities-overview').click();
    await page.waitForURL('**/tools/');
    const overviewNames = await page.locator('main.card > nav[aria-label="Design utilities"] > a')
      .evaluateAll(links => links.map(link => getComputedStyle(link).viewTransitionName));
    assert.deepEqual(overviewNames, sidebarNames);

    // A fresh visit to /tools/ must also keep the same document through
    // forward, reverse, and history navigation. No full-page load is allowed.
    await page.goto('http://localhost:8765/tools/');
    await page.locator('main.utilities-overview-card').waitFor({ state: 'visible' });
    await page.evaluate(() => {
      window.__overviewIdentity = document.querySelector('main.utilities-overview-card');
      window.__sidebarIdentity = document.querySelector('.utilities-sidebar');
      window.__rootIdentity = document.documentElement;
    });
    let documentRequests = 0;
    const countDocumentRequest = request => {
      if (request.isNavigationRequest() && request.frame() === page.mainFrame()) documentRequests++;
    };
    page.on('request', countDocumentRequest);
    await page.locator('main.utilities-overview-card > nav > a[href="qr/"]').click();
    await page.waitForURL('**/tools/qr/');
    await page.locator('main.utilities-host > .utilities-frame-slot > iframe').waitFor({ state: 'visible' });
    assert.equal(await page.frameLocator('main.utilities-host > .utilities-frame-slot > iframe').locator('.card h1').innerText(), 'Bulk QR Code Generator');
    const sameDocument = () => page.evaluate(() =>
      document.documentElement === window.__rootIdentity &&
      document.querySelector('main.utilities-overview-card') === window.__overviewIdentity &&
      document.querySelector('.utilities-sidebar') === window.__sidebarIdentity
    );
    assert.equal(await sameDocument(), true);
    await page.locator('.utilities-overview').click();
    await page.waitForURL('**/tools/');
    assert.equal(await sameDocument(), true);
    assert.equal(await page.locator('main.utilities-overview-card').isVisible(), true);
    assert.equal(await page.locator('.utilities-sidebar').isVisible(), false);
    await page.goBack();
    await page.waitForURL('**/tools/qr/');
    assert.equal(await sameDocument(), true);
    await page.goForward();
    await page.waitForURL('**/tools/');
    assert.equal(await sameDocument(), true);
    assert.equal(documentRequests, 0, 'No overview transition may reload the main document');
    page.off('request', countDocumentRequest);

    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('http://localhost:8765/tools/pdf-inspector/');
    assert.equal(await page.locator('.utilities-sidebar').isVisible(), true);
    assert.equal(await page.locator('#drop-zone').count(), 1);
    assert.equal(await page.evaluate(() =>
      [...document.styleSheets].some(sheet => {
        try {
          return [...sheet.cssRules].some(rule =>
            rule.constructor?.name === 'CSSMediaRule' &&
            rule.conditionText === '(prefers-reduced-motion: reduce)' &&
            [...rule.cssRules].some(nested => nested.cssText.includes('@view-transition'))
          );
        } catch { return false; }
      })
    ), true);
    // A sidebar-loaded native dialog must cover the sidebar as well as the tool.
    await page.locator('.utilities-menu a[href="../stretch-repeat/"]').click();
    await page.waitForURL('**/tools/stretch-repeat/');
    const slot = page.locator('.utilities-frame-slot:not([aria-hidden])');
    const tutorial = slot.frameLocator('iframe').locator('#how-to-open');
    await tutorial.click();
    await page.waitForSelector('.utilities-frame-modal');
    const { width, height } = page.viewportSize();
    assert.deepEqual(await slot.locator('iframe').boundingBox(), { x: 0, y: 0, width, height });
    assert.equal(await page.locator('.utilities-sidebar').evaluate(el => el.inert), true);
    await page.keyboard.press('Escape');
    await page.waitForSelector('.utilities-frame-modal', { state: 'detached' });
    assert.equal(await tutorial.evaluate(el => el === document.activeElement), true);
    assert.equal(await page.locator('.utilities-sidebar').evaluate(el => el.inert), false);
    assert.deepEqual(errors, []);
    console.log('PASS: persistent overview and sidebar, zero main-document requests, history, preloading and reduced motion');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
