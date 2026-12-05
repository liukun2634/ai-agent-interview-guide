/**
 * Live ScrollSpy TOC controller.
 * - Computes active heading from live getBoundingClientRect().top (rAF throttled)
 * - Explicitly clears all highlights above the first heading or at scrollY <= 4
 * - Explicitly highlights the LAST heading when scrolled to bottom of page
 * - Recomputes on ResizeObserver and capture-phase <details> toggle events
 */
function initScrollSpyToc(): void {
  const tocLinks = Array.from(
    document.querySelectorAll<HTMLAnchorElement>('[data-toc-link]')
  );
  if (tocLinks.length === 0) return;

  const article = document.querySelector<HTMLElement>('[data-doc-article]');
  const slugs = Array.from(
    new Set(
      tocLinks
        .map((a) => a.getAttribute('data-toc-slug'))
        .filter((s): s is string => Boolean(s))
    )
  );

  const headings = slugs
    .map((slug) => document.getElementById(slug))
    .filter((el): el is HTMLElement => Boolean(el));

  if (headings.length === 0) return;

  const headerOffset = 76;
  let currentActive: string | null = '__init__';
  let rafId = 0;

  const setActive = (slug: string | null) => {
    if (slug === currentActive) return;
    currentActive = slug;
    for (const link of tocLinks) {
      const isMatch = slug !== null && link.getAttribute('data-toc-slug') === slug;
      link.classList.toggle('is-active', isMatch);
      if (isMatch) {
        link.setAttribute('aria-current', 'location');
      } else {
        link.removeAttribute('aria-current');
      }
    }
  };

  const computeActive = () => {
    rafId = 0;
    const threshold = headerOffset + 24;
    const firstTop = headings[0].getBoundingClientRect().top;

    // 1. Explicitly clear highlight before the first section or at very top
    if (window.scrollY <= 4 || firstTop > threshold) {
      setActive(null);
      return;
    }

    // 2. Explicitly select the last heading when scrolled to bottom
    const docHeight = document.documentElement.scrollHeight;
    if (Math.ceil(window.scrollY + window.innerHeight) >= docHeight - 4) {
      setActive(headings[headings.length - 1].id);
      return;
    }

    // 3. Pick the deepest heading that has scrolled past threshold
    let activeSlug: string | null = null;
    for (const heading of headings) {
      if (heading.getBoundingClientRect().top <= threshold) {
        activeSlug = heading.id;
      } else {
        break;
      }
    }
    setActive(activeSlug);
  };

  const scheduleUpdate = () => {
    if (rafId !== 0) return;
    rafId = window.requestAnimationFrame(computeActive);
  };

  window.addEventListener('scroll', scheduleUpdate, { passive: true });
  window.addEventListener('resize', scheduleUpdate, { passive: true });
  window.addEventListener('hashchange', () => {
    window.requestAnimationFrame(computeActive);
  });

  if (article) {
    // Capture-phase listener catches <details> toggle events (which don't bubble)
    article.addEventListener('toggle', scheduleUpdate, true);

    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(scheduleUpdate);
      ro.observe(article);
    }
  }

  // Close mobile TOC when clicking a link inside it
  tocLinks.forEach((link) => {
    link.addEventListener('click', () => {
      const mobileDetails = link.closest<HTMLDetailsElement>('[data-mobile-toc]');
      if (mobileDetails) mobileDetails.open = false;
      window.setTimeout(scheduleUpdate, 60);
    });
  });

  computeActive();
}

if (typeof window !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initScrollSpyToc, { once: true });
  } else {
    initScrollSpyToc();
  }
}
