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
    assert.ok(Array.isArray(records), 'search-index.json should return an array');
    console.log(`[e2e] search-index.json loaded (${records.length} record(s))`);

    // 2. Homepage desktop checks + 3-mode switcher
    await page.goto(baseUrl, { waitUntil: 'networkidle' });
    const desktopSvg = page.locator('.lifecycle-map-svg');
    await desktopSvg.waitFor({ state: 'visible', timeout: 5000 });

    await page.locator('[data-map-mode="p0"]').click();
    assert.equal(
      await page.locator('[data-homepage-map]').getAttribute('data-active-mode'),
      'p0',
      'Homepage map should switch to p0 mode'
    );
    assert.equal(
      await page.locator('html').getAttribute('data-p0-only'),
      'true',
      'p0 map mode should sync global data-p0-only="true"'
    );

    await page.locator('[data-map-mode="deep"]').click();
    assert.equal(
      await page.locator('[data-homepage-map]').getAttribute('data-active-mode'),
      'deep'
    );
    await page.locator('[data-map-mode="all"]').click();
    assert.equal(
      await page.locator('html').getAttribute('data-p0-only'),
      'false'
    );
    console.log('[e2e] Homepage desktop SVG & 3-mode switcher OK');

    // 3. Dark mode toggle + persistence across reload
    await page.locator('[data-theme-toggle]').click();
    assert.equal(await page.locator('html').getAttribute('data-theme'), 'dark');
    await page.reload({ waitUntil: 'networkidle' });
    assert.equal(
      await page.locator('html').getAttribute('data-theme'),
      'dark',
      'Dark theme should persist across reload'
    );
    await page.locator('[data-theme-toggle]').click();
    assert.equal(await page.locator('html').getAttribute('data-theme'), 'light');
    console.log('[e2e] Dark mode toggle & persistence OK');

    // 4. Cmd/Ctrl+K SearchModal open, query, Esc close (assert hidden, not child count 0)
    await page.keyboard.press('Control+k');
    const searchDialog = page.locator('#search-modal');
    await searchDialog.waitFor({ state: 'visible', timeout: 5000 });
    await page.locator('[data-search-input]').fill('Agent');
    await page.waitForTimeout(250);
    await page.keyboard.press('Escape');
    await searchDialog.waitFor({ state: 'hidden', timeout: 5000 });
    console.log('[e2e] Ctrl+K SearchModal open/search/Esc-close OK');

    // 5. Priority Explorer check
    await page.goto(`${baseUrl}priority-index/`, { waitUntil: 'networkidle' });
    await page.locator('[data-priority-explorer]').waitFor({ state: 'visible' });
    console.log('[e2e] Priority Explorer OK');

    // 6. Pick a knowledge page for Lightbox + ScrollSpy TOC + Global P0 test
    const knowledgeRec = records.find((r) => r.collection === 'knowledge');
    if (knowledgeRec) {
      await page.goto(`${origin}${knowledgeRec.href}`, { waitUntil: 'networkidle' });

      // Global P0 toggle & PriorityBlock behavior
      await page.locator('[data-p0-toggle]').click();
      assert.equal(await page.locator('html').getAttribute('data-p0-only'), 'true');
      const pBlock = page.locator('[data-priority-block]').first();
      if ((await pBlock.count()) > 0) {
        await pBlock.locator('.priority-block-collapsed-bar').waitFor({ state: 'visible' });
        await pBlock.locator('[data-priority-block-toggle]').click();
        assert.equal(await pBlock.getAttribute('data-expanded'), 'true');
      }
      await page.locator('[data-p0-toggle]').click();
      assert.equal(await page.locator('html').getAttribute('data-p0-only'), 'false');

      // DiagramFrame Lightbox (search across knowledge/cases if needed)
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
        await page.keyboard.press('Escape');
        await lb.waitFor({ state: 'hidden', timeout: 5000 });
        console.log('[e2e] DiagramFrame Lightbox open/zoom/Esc-close OK');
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

    // 8. Mobile 390x844 Homepage Stepper & zero horizontal overflow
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
    const overflow = await mobilePage.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    );
    assert.ok(
      overflow <= 1,
      `Mobile homepage should have zero horizontal overflow (got ${overflow}px)`
    );

    await mobilePage.locator('[data-map-mode="p0"]').click();
    assert.equal(
      await mobilePage.locator('[data-homepage-map]').getAttribute('data-active-mode'),
      'p0'
    );
    await mobileContext.close();
    console.log('[e2e] Mobile 390x844 Stepper & zero overflow OK');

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
