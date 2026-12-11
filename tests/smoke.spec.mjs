import assert from 'node:assert/strict';
import { chromium } from 'playwright';

function trackErrors(page) {
  const errors = [];
  const onConsole = (msg) => {
    if (msg.type() === 'error') {
      errors.push(`console.error: ${msg.text()}`);
    }
  };
  const onPageError = (err) => {
    errors.push(`pageerror: ${err.message}`);
  };
  const onResponse = (res) => {
    if (res.status() >= 400) {
      errors.push(`HTTP ${res.status()}: ${res.url()}`);
    }
  };

  page.on('console', onConsole);
  page.on('pageerror', onPageError);
  page.on('response', onResponse);

  return {
    getErrors: () => [...errors],
    clear: () => {
      errors.length = 0;
    },
  };
}

async function launchBrowser() {
  try {
    return await chromium.launch({ headless: true });
  } catch (primaryErr) {
    for (const channel of ['chrome', 'msedge']) {
      try {
        return await chromium.launch({ headless: true, channel });
      } catch {
        // Try next channel
      }
    }
    throw primaryErr;
  }
}

function parseRgb(str) {
  const m = str.match(/rgba?\(\s*(\d+),\s*(\d+),\s*(\d+)/);
  if (!m) return null;
  return [Number(m[1]), Number(m[2]), Number(m[3])];
}

function relativeLuminance([r, g, b]) {
  const conv = (v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * conv(r) + 0.7152 * conv(g) + 0.0722 * conv(b);
}

function contrastRatio(rgbA, rgbB) {
  const l1 = relativeLuminance(rgbA);
  const l2 = relativeLuminance(rgbB);
  const hi = Math.max(l1, l2);
  const lo = Math.min(l1, l2);
  return (hi + 0.05) / (lo + 0.05);
}

export async function runSmokeTests({ origin, base, baseUrl }) {
  const browser = await launchBrowser();

  try {
    const context = await browser.newContext({
      viewport: { width: 1280, height: 900 },
    });
    const page = await context.newPage();
    const tracker = trackErrors(page);

    // 1. Load search-index.json to discover live routes
    const idxRes = await page.request.get(`${baseUrl}data/search-index.json`);
    assert.equal(idxRes.status(), 200, 'search-index.json should return 200');
    const records = await idxRes.json();
    assert.ok(Array.isArray(records) && records.length > 0, 'search-index.json should return a non-empty array');
    console.log(`[e2e] search-index.json loaded (${records.length} record(s))`);

    // 2. Homepage desktop checks + zero P0 clutter + all/execution/assurance switcher
    await page.goto(baseUrl, { waitUntil: 'networkidle' });
    assert.equal(
      await page.locator('[data-p0-toggle]').count(),
      0,
      'Header should no longer render [data-p0-toggle]'
    );
    assert.equal(
      await page.locator('.priority-badge').count(),
      0,
      'Homepage should render zero .priority-badge elements'
    );
    assert.equal(
      await page.locator('[data-mobile-nav-open]').isVisible(),
      false,
      'Mobile menu hamburger button must be hidden on desktop (>= 1024px)'
    );

    const desktopSvg = page.locator('.lifecycle-map-svg');
    await desktopSvg.waitFor({ state: 'visible', timeout: 5000 });

    // Verify unified 8-module homepage exposes all principles & questions in 1 click
    assert.equal(
      await page.locator('.module-unit').count(),
      8,
      'Homepage should render all 8 unified learning modules'
    );
    assert.ok(
      (await page.locator('.module-unit a[href*="/questions/"]').count()) >= 20,
      'Homepage unified modules should expose all 20 interview questions in 1 click'
    );
    assert.ok(
      (await page.locator('.module-unit a[href*="/knowledge/"]').count()) >= 18,
      'Homepage unified modules should expose all 18 knowledge articles in 1 click'
    );

    await page.locator('[data-map-mode="execution"]').click();
    assert.equal(
      await page.locator('[data-homepage-map]').getAttribute('data-active-mode'),
      'execution',
      'Homepage map should switch to execution mode'
    );
    assert.equal(
      await desktopSvg.locator('[data-domain="05-eval-posttraining"]').getAttribute('data-dimmed'),
      'true',
      'Execution mode should dim assurance-plane domains'
    );
    assert.equal(
      await desktopSvg.locator('[data-domain="01-runtime"]').getAttribute('data-dimmed'),
      'false',
      'Execution mode should keep execution-plane domains active'
    );

    await page.locator('[data-map-mode="assurance"]').click();
    assert.equal(
      await page.locator('[data-homepage-map]').getAttribute('data-active-mode'),
      'assurance'
    );
    assert.equal(
      await desktopSvg.locator('[data-domain="01-runtime"]').getAttribute('data-dimmed'),
      'true'
    );

    await page.locator('[data-map-mode="all"]').click();
    assert.equal(
      await page.locator('[data-homepage-map]').getAttribute('data-active-mode'),
      'all'
    );
    console.log('[e2e] Homepage desktop SVG & all/execution/assurance switcher OK');

    // Verify prominent GitHub Star button layout in light mode (horizontal pill, non-transparent bg, single row)
    const lightStarMetrics = await page.evaluate(() => {
      const el = document.querySelector('[data-github-star-btn]');
      if (!el) return null;
      const st = getComputedStyle(el);
      const rect = el.getBoundingClientRect();
      const childTops = Array.from(el.children)
        .filter((c) => getComputedStyle(c).display !== 'none')
        .map((c) => c.getBoundingClientRect().top);
      const maxTopSpread = childTops.length ? Math.max(...childTops) - Math.min(...childTops) : 0;
      return {
        display: st.display,
        flexDirection: st.flexDirection,
        bg: st.backgroundColor,
        fg: st.color,
        height: rect.height,
        width: rect.width,
        maxTopSpread,
      };
    });
    assert.ok(lightStarMetrics, 'Header GitHub Star button should exist');
    assert.ok(
      lightStarMetrics.display === 'flex' || lightStarMetrics.display === 'inline-flex',
      `Star button must render as flex/inline-flex (got ${lightStarMetrics.display})`
    );
    assert.equal(lightStarMetrics.flexDirection, 'row', 'Star button must lay out horizontally');
    assert.ok(
      lightStarMetrics.maxTopSpread < 10,
      `Star button children must align on one horizontal row (got top spread ${lightStarMetrics.maxTopSpread}px)`
    );
    assert.notEqual(lightStarMetrics.bg, 'rgba(0, 0, 0, 0)', 'Star button must have opaque solid background');
    assert.ok(
      lightStarMetrics.height >= 30 && lightStarMetrics.height <= 44,
      `Star button must be a single horizontal row (got height=${lightStarMetrics.height}px)`
    );
    const lightStarRatio = contrastRatio(parseRgb(lightStarMetrics.bg), parseRgb(lightStarMetrics.fg));
    assert.ok(lightStarRatio >= 4.5, `Light-mode Star button contrast must be >= 4.5 (got ${lightStarRatio.toFixed(2)})`);

    // 3. Dark mode toggle, persistence & dark-mode CTA button WCAG contrast check
    await page.locator('[data-theme-toggle]').click();
    assert.equal(await page.locator('html').getAttribute('data-theme'), 'dark');
    await page.reload({ waitUntil: 'networkidle' });
    assert.equal(
      await page.locator('html').getAttribute('data-theme'),
      'dark',
      'Dark theme should persist across reload'
    );

    const darkBtnColors = await page.evaluate(() => {
      const heroCta = document.querySelector('.hero-cta-primary');
      const mapCta = document.querySelector('.map-preview-cta');
      const starBtn = document.querySelector('[data-github-star-btn]');
      const read = (el) => {
        if (!el) return null;
        const st = getComputedStyle(el);
        return { bg: st.backgroundColor, fg: st.color };
      };
      return { hero: read(heroCta), map: read(mapCta), star: read(starBtn) };
    });
    for (const [label, pair] of Object.entries(darkBtnColors)) {
      assert.ok(pair, `${label} CTA should exist in DOM`);
      assert.notEqual(pair.bg, 'rgba(0, 0, 0, 0)', `${label} CTA must not have transparent background`);
      const bg = parseRgb(pair.bg);
      const fg = parseRgb(pair.fg);
      assert.ok(bg && fg, `${label} CTA colors should parse as RGB`);
      const ratio = contrastRatio(bg, fg);
      assert.ok(
        ratio >= 4.5,
        `Dark-mode ${label} CTA contrast ratio must be >= 4.5 (got ${ratio.toFixed(2)}, bg=${pair.bg}, fg=${pair.fg})`
      );
    }

    await page.locator('[data-theme-toggle]').click();
    assert.equal(await page.locator('html').getAttribute('data-theme'), 'light');
    console.log('[e2e] Dark mode toggle, persistence & button contrast >= 4.5 OK');

    // 4. Cmd/Ctrl+K SearchModal open, query, Esc close (assert hidden, not child count 0)
    await page.keyboard.press('Control+k');
    const searchDialog = page.locator('#search-modal');
    await searchDialog.waitFor({ state: 'visible', timeout: 5000 });
    await page.locator('[data-search-input]').fill('Agent');
    await page.waitForTimeout(250);
    await page.keyboard.press('Escape');
    await searchDialog.waitFor({ state: 'hidden', timeout: 5000 });
    console.log('[e2e] Ctrl+K SearchModal open/search/Esc-close OK');

    // 5. /explorer/ directory filtering (tabs + level filter + mastered persistence) + /priority-index/ alias
    await page.goto(`${baseUrl}explorer/`, { waitUntil: 'networkidle' });
    await page.locator('[data-priority-explorer]').waitFor({ state: 'visible' });
    await page.locator('.exp-row').first().waitFor({ state: 'visible', timeout: 5000 });
    const totalRows = await page.locator('.exp-row').count();
    assert.ok(totalRows >= 20, `Explorer should load all entries (got ${totalRows})`);

    await page.locator('[data-exp-tab="questions"]').click();
    const qRows = await page.locator('.exp-row').count();
    assert.ok(qRows > 0 && qRows < totalRows, 'Questions tab should filter list');

    await page.locator('[data-exp-level]').selectOption('L6');
    const l6Rows = await page.locator('.exp-row').count();
    assert.ok(l6Rows > 0 && l6Rows <= qRows, 'L6 level filter should narrow question rows');

    // Mark first filtered item mastered and confirm persistence across reload
    const firstMasterBtn = page.locator('.exp-row [data-exp-action="mastered"]').first();
    const targetId = await firstMasterBtn.getAttribute('data-target-id');
    await firstMasterBtn.click();
    assert.equal(
      await page.locator(`.exp-row [data-exp-action="mastered"][data-target-id="${targetId}"]`).getAttribute('aria-pressed'),
      'true'
    );
    await page.reload({ waitUntil: 'networkidle' });
    await page.locator('.exp-row').first().waitFor({ state: 'visible', timeout: 5000 });
    assert.equal(
      await page.locator(`.exp-row [data-exp-action="mastered"][data-target-id="${targetId}"]`).getAttribute('aria-pressed'),
      'true',
      'Mastered status toggled in /explorer/ should persist across reload'
    );
    // Clean up toggled state
    await page.locator(`.exp-row [data-exp-action="mastered"][data-target-id="${targetId}"]`).click();

    // Verify /priority-index/ alias remains live
    const aliasRes = await page.goto(`${baseUrl}priority-index/`, { waitUntil: 'networkidle' });
    assert.equal(aliasRes?.status(), 200, '/priority-index/ alias should return 200');
    console.log('[e2e] /explorer/ tabs, level filter, mastered persistence & /priority-index/ alias OK');

    // 5b. /knowledge/ unified module index (1-click to questions) & /questions/ principle backlinks
    await page.goto(`${baseUrl}knowledge/`, { waitUntil: 'networkidle' });
    assert.ok(
      (await page.locator('section[id^="domain-"] a[href*="/questions/"]').count()) >= 20,
      '/knowledge/ should expose all 20 paired questions directly without a second hop'
    );
    await page.goto(`${baseUrl}questions/`, { waitUntil: 'networkidle' });
    assert.ok(
      (await page.locator('.principle-backlink').count()) >= 15,
      '/questions/ should expose 1-click principle backlinks'
    );
    console.log('[e2e] /knowledge/ 1-click questions & /questions/ principle backlinks OK');

    // 6. Pick a knowledge page for CodeBlock bar + Deep-Dive fold + Lightbox zoom/reset + ScrollSpy TOC + Cross-Track Strip
    const knowledgeRec =
      records.find((r) => r.id === 'knowledge/01-runtime/agent-loop') ??
      records.find((r) => r.collection === 'knowledge');
    if (knowledgeRec) {
      await page.goto(`${origin}${knowledgeRec.href}`, { waitUntil: 'networkidle' });
      assert.equal(
        await page.locator('.priority-badge').count(),
        0,
        'Knowledge page should render zero .priority-badge elements'
      );
      assert.ok(
        (await page.locator('.cross-track-strip a[href*="/questions/"]').count()) >= 1,
        'Knowledge page should render 1-click paired questions right at the top'
      );
      assert.ok(
        (await page.locator('.doc-sidebar-col details[open] a[href*="/questions/"]').count()) >= 1,
        'Unified sidebar should show paired questions inside the open active module'
      );

      // Code-block non-scrolling header bar + language pill + copy button
      const codeBlock = page.locator('.code-block').first();
      if ((await codeBlock.count()) > 0) {
        await codeBlock.locator('.code-block-bar').waitFor({ state: 'visible' });
        await codeBlock.locator('.code-lang-pill').waitFor({ state: 'visible' });
        await codeBlock.locator('.code-copy-btn').waitFor({ state: 'visible' });
        console.log('[e2e] Code block header bar, lang pill & copy button OK');
      }

      // Deep-Dive collapsible fold (<details class="deep-dive-fold">)
      const deepFold = page.locator('details.deep-dive-fold').first();
      if ((await deepFold.count()) > 0) {
        await deepFold.locator('summary').click();
        assert.equal(await deepFold.evaluate((el) => el.open), true, 'Deep-dive fold should open on click');
        await deepFold.locator('summary').click();
        assert.equal(await deepFold.evaluate((el) => el.open), false, 'Deep-dive fold should close on second click');
      }

      // DiagramFrame Lightbox open + zoom 1.5x + reset button -> 100% + Esc close
      let hasDiagram = (await page.locator('[data-diagram-frame]').count()) > 0;
      if (!hasDiagram) {
        for (const cand of records.filter((r) => r.collection === 'knowledge' || r.collection === 'cases').slice(0, 6)) {
          await page.goto(`${origin}${cand.href}`, { waitUntil: 'networkidle' });
          if ((await page.locator('[data-diagram-frame]').count()) > 0) {
            hasDiagram = true;
            break;
          }
        }
      }
      if (hasDiagram) {
        const lb = page.locator('#diagram-lightbox');
        await page.locator('[data-diagram-zoom]').first().click();
        await lb.waitFor({ state: 'visible', timeout: 5000 });
        await lb.locator('[data-zoom-preset="1.5"]').click();
        assert.equal(
          (await lb.locator('[data-lightbox-zoom-label]').textContent())?.trim(),
          '150%'
        );
        await lb.locator('[data-zoom-reset]').click();
        assert.equal(
          (await lb.locator('[data-lightbox-zoom-label]').textContent())?.trim(),
          '100%',
          'Lightbox zoom reset button should restore 100%'
        );
        await page.keyboard.press('Escape');
        await lb.waitFor({ state: 'hidden', timeout: 5000 });
        console.log('[e2e] DiagramFrame Lightbox open/zoom/reset/Esc-close OK');
      }

      // ScrollSpy TOC checks: top clear -> bottom last active -> back to top clear
      const desktopTocLinks = page.locator('.toc-desktop [data-toc-link]');
      const tocCount = await desktopTocLinks.count();
      if (tocCount >= 2) {
        await page.evaluate(() => window.scrollTo(0, 0));
        await page.waitForTimeout(180);
        assert.equal(
          await page.locator('.toc-desktop [data-toc-link].is-active').count(),
          0,
          'TOC highlight should be cleared at top of page'
        );

        await page.evaluate(() =>
          window.scrollTo(0, document.documentElement.scrollHeight)
        );
        await page.waitForTimeout(220);
        const lastClass = await desktopTocLinks.last().getAttribute('class');
        assert.ok(
          lastClass?.includes('is-active'),
          'TOC should highlight last heading at bottom of page'
        );

        await page.evaluate(() => window.scrollTo(0, 0));
        await page.waitForTimeout(220);
        assert.equal(
          await page.locator('.toc-desktop [data-toc-link].is-active').count(),
          0,
          'TOC highlight should clear again after jumping from bottom to top'
        );
        console.log('[e2e] ScrollSpy TOC (top clear / bottom last / bottom-to-top reset) OK');
      }
    }

    // 7. Q&A Self-Test Recall Mode (default OFF -> ON -> click reveal) + Mastered persistence + <details> TOC recalc
    const questionRec = records.find((r) => r.collection === 'questions');
    if (questionRec) {
      await page.goto(`${origin}${questionRec.href}`, { waitUntil: 'networkidle' });
      assert.ok(
        (await page.locator('.cross-track-strip a[href*="/knowledge/"]').count()) >= 1,
        'Question page should render 1-click principle links right at the top'
      );
      const scope = page.locator('[data-recall-scope]');
      assert.equal(
        await scope.getAttribute('data-recall-mode'),
        'false',
        'Q&A Recall Mode must default to OFF'
      );

      await page.locator('[data-recall-toggle]').click();
      assert.equal(await scope.getAttribute('data-recall-mode'), 'true');

      const firstTarget = scope.locator('[data-recall-target]').first();
      if ((await firstTarget.count()) > 0) {
        await firstTarget.click();
        assert.equal(await firstTarget.getAttribute('data-revealed'), 'true');
      }

      // Toggle off recall mode so prefs stay clean
      await page.locator('[data-recall-toggle]').click();

      // Expand a <details> followup item to exercise TOC capture-phase toggle listener
      const firstDetails = page.locator('[data-doc-article] details').first();
      if ((await firstDetails.count()) > 0) {
        await firstDetails.locator('summary').click();
        await page.waitForTimeout(120);
      }

      // Mastered persistence across reload
      const masteredBtn = page.locator('[data-progress-action="mastered"]');
      await masteredBtn.click();
      assert.equal(await masteredBtn.getAttribute('aria-pressed'), 'true');
      await page.reload({ waitUntil: 'networkidle' });
      assert.equal(
        await page.locator('[data-progress-action="mastered"]').getAttribute('aria-pressed'),
        'true',
        'Mastered status must persist across reload'
      );
      console.log('[e2e] Q&A Recall Mode + Mastered persistence OK');
    }

    // 8. Mobile 390x844 Homepage Stepper & zero horizontal overflow across key routes
    const mobileContext = await browser.newContext({
      viewport: { width: 390, height: 844 },
    });
    const mobilePage = await mobileContext.newPage();
    const mobileTracker = trackErrors(mobilePage);

    await mobilePage.goto(baseUrl, { waitUntil: 'networkidle' });
    await mobilePage.locator('[data-mobile-stepper]').waitFor({ state: 'visible' });
    assert.equal(
      await mobilePage.locator('.lifecycle-map-svg').isVisible(),
      false,
      'Desktop SVG should be hidden on 390px mobile'
    );
    const homeOverflow = await mobilePage.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    );
    assert.ok(
      homeOverflow <= 1,
      `Mobile homepage should have zero horizontal overflow (got ${homeOverflow}px)`
    );

    const mobileHeader = await mobilePage.evaluate(() => {
      const brandSpan = document.querySelector('.brand-link span');
      const starBtn = document.querySelector('[data-github-star-btn]');
      const starRect = starBtn?.getBoundingClientRect();
      const visibleChildren = starBtn
        ? Array.from(starBtn.children).filter((c) => getComputedStyle(c).display !== 'none')
        : [];
      const tops = visibleChildren.map((c) => c.getBoundingClientRect().top);
      return {
        brandTruncated: brandSpan ? brandSpan.scrollWidth > brandSpan.clientWidth + 1 : true,
        starWidth: starRect ? starRect.width : 999,
        starHeight: starRect ? starRect.height : 999,
        starSpread: tops.length ? Math.max(...tops) - Math.min(...tops) : 999,
      };
    });
    assert.equal(
      mobileHeader.brandTruncated,
      false,
      'Mobile 390px header brand title must not be truncated'
    );
    assert.ok(
      mobileHeader.starWidth <= 84 && mobileHeader.starHeight <= 40 && mobileHeader.starSpread < 10,
      `Mobile Star button should render as a compact single-row pill (got ${JSON.stringify(mobileHeader)})`
    );

    await mobilePage.locator('[data-map-mode="execution"]').click();
    assert.equal(
      await mobilePage.locator('[data-homepage-map]').getAttribute('data-active-mode'),
      'execution'
    );

    // Check mobile zero overflow on /knowledge/, /questions/, /explorer/ and a doc page
    for (const route of ['knowledge/', 'questions/', 'explorer/']) {
      await mobilePage.goto(`${baseUrl}${route}`, { waitUntil: 'networkidle' });
      if (route === 'explorer/') {
        await mobilePage.locator('.exp-row').first().waitFor({ state: 'visible', timeout: 5000 });
      }
      const routeOverflow = await mobilePage.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth
      );
      assert.ok(
        routeOverflow <= 1,
        `Mobile /${route} should have zero horizontal overflow (got ${routeOverflow}px)`
      );
    }

    if (knowledgeRec) {
      await mobilePage.goto(`${origin}${knowledgeRec.href}`, { waitUntil: 'networkidle' });
      const docOverflow = await mobilePage.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth
      );
      assert.ok(
        docOverflow <= 1,
        `Mobile doc page should have zero horizontal overflow (got ${docOverflow}px)`
      );
    }

    await mobileContext.close();
    console.log('[e2e] Mobile 390x844 Stepper & zero overflow across homepage/explorer/doc OK');

    const allErrors = [...tracker.getErrors(), ...mobileTracker.getErrors()];
    assert.equal(
      allErrors.length,
      0,
      `Expected zero console/page/HTTP errors, got:\n${allErrors.join('\n')}`
    );
    console.log(`[e2e] Zero console/page/404 errors verified (base=${base})`);
  } finally {
    await browser.close();
  }
}
