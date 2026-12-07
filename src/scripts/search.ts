import type { SearchRecord } from '../lib/search-data';

interface PagefindResultData {
  url: string;
  excerpt: string;
  meta?: { title?: string };
}

interface PagefindModule {
  options?: (opts: { bundlePath?: string }) => Promise<void> | void;
  init?: () => Promise<void>;
  search: (
    query: string
  ) => Promise<{
    results: Array<{ data: () => Promise<PagefindResultData> }>;
  }>;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function initSearchModal(): void {
  const dialog = document.getElementById('search-modal') as HTMLDialogElement | null;
  if (!dialog) return;

  const base = dialog.getAttribute('data-base') || '/ai-agent-interview-guide/';
  const input = dialog.querySelector<HTMLInputElement>('[data-search-input]');
  const resultsEl = dialog.querySelector<HTMLElement>('[data-search-results]');
  const statusEl = dialog.querySelector<HTMLElement>('[data-search-status]');
  if (!input || !resultsEl || !statusEl) return;

  let pagefind: PagefindModule | null = null;
  let pagefindAttempted = false;
  let fallbackIndex: SearchRecord[] | null = null;
  let activeIdx = -1;
  let debounceTimer = 0;

  const loadFallbackIndex = async (): Promise<SearchRecord[]> => {
    if (fallbackIndex) return fallbackIndex;
    try {
      const res = await fetch(`${base}data/search-index.json`);
      if (!res.ok) return [];
      fallbackIndex = (await res.json()) as SearchRecord[];
      return fallbackIndex;
    } catch {
      return [];
    }
  };

  const loadPagefind = async (): Promise<PagefindModule | null> => {
    if (pagefindAttempted) return pagefind;
    pagefindAttempted = true;
    try {
      const modUrl = `${base}pagefind/pagefind.js`;
      const mod = (await import(/* @vite-ignore */ modUrl)) as PagefindModule;
      if (typeof mod.options === 'function') {
        await mod.options({ bundlePath: `${base}pagefind/` });
      }
      if (typeof mod.init === 'function') {
        await mod.init();
      }
      pagefind = mod;
      return pagefind;
    } catch {
      return null;
    }
  };

  const renderItems = (
    items: Array<{
      href: string;
      title: string;
      snippet: string;
      badge?: string;
      code?: string;
    }>
  ) => {
    activeIdx = -1;
    if (items.length === 0) {
      resultsEl.innerHTML =
        '<div class="search-empty">未找到匹配内容，可尝试更短关键词（如 MCP、KV Cache、Eval、ReAct）。</div>';
      return;
    }
    resultsEl.innerHTML = items
      .map(
        (item, idx) => `
      <a class="search-result-item" data-search-idx="${idx}" href="${escapeHtml(item.href)}">
        <div class="search-result-head">
          <div class="search-result-title-wrap">
            ${
              item.code
                ? `<span class="search-result-code">${escapeHtml(item.code)}</span>`
                : ''
            }
            <span class="search-result-title">${escapeHtml(item.title)}</span>
          </div>
          <div class="search-result-meta">
            ${
              item.badge
                ? `<span class="search-result-tag">${escapeHtml(item.badge)}</span>`
                : ''
            }
          </div>
        </div>
        <div class="search-result-snippet">${item.snippet}</div>
      </a>`
      )
      .join('');
  };

  const renderDefaultSuggestions = async () => {
    const records = await loadFallbackIndex();
    const list = [
      ...records.filter((r) => r.collection === 'guides').slice(0, 2),
      ...records.filter((r) => r.collection === 'knowledge').slice(0, 3),
      ...records.filter((r) => r.collection === 'questions').slice(0, 3),
    ];
    const fallbackList = list.length > 0 ? list : records.slice(0, 8);
    statusEl.textContent =
      fallbackList.length > 0
        ? `快速入口 · 推荐起点与核心文档（共索引 ${records.length} 篇）`
        : '输入关键词搜索全站知识域、真题与生产案例';
    renderItems(
      fallbackList.map((r) => ({
        href: r.href,
        title: r.title,
        snippet: escapeHtml(r.summary),
        badge: r.domainLabel || r.collectionLabel,
        code: r.code,
      }))
    );
  };

  const runSearch = async (rawQuery: string) => {
    const query = rawQuery.trim();
    if (!query) {
      await renderDefaultSuggestions();
      return;
    }

    statusEl.textContent = '搜索中…';
    const pf = await loadPagefind();

    if (pf) {
      try {
        const search = await pf.search(query);
        const top = search.results.slice(0, 12);
        const loaded = await Promise.all(top.map((r) => r.data()));
        if (loaded.length > 0) {
          statusEl.textContent = `找到 ${search.results.length} 条全站结果（显示前 ${loaded.length} 条）`;
          renderItems(
            loaded.map((d) => ({
              href: d.url,
              title: d.meta?.title || d.url,
              snippet: d.excerpt,
            }))
          );
          return;
        }
      } catch {
        // Fall through to metadata search
      }
    }

    // Fallback metadata search (always works in astro dev and complements Pagefind)
    const records = await loadFallbackIndex();
    const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
    const matched = records
      .map((r) => {
        const hay = [
          r.title,
          r.shortTitle,
          r.summary,
          r.collectionLabel,
          r.domainLabel ?? '',
          r.questionTypeLabel ?? '',
          ...r.tags,
          ...r.postmortems,
        ]
          .join(' ')
          .toLowerCase();
        let score = 0;
        for (const t of terms) {
          if (!hay.includes(t)) return null;
          if (r.title.toLowerCase().includes(t)) score += 4;
          if (r.tags.some((tag) => tag.toLowerCase().includes(t))) score += 2;
          score += 1;
        }
        return { r, score };
      })
      .filter((x): x is { r: SearchRecord; score: number } => x !== null)
      .sort((a, b) => b.score - a.score)
      .slice(0, 12);

    statusEl.textContent = `索引匹配 ${matched.length} 条结果`;
    renderItems(
      matched.map(({ r }) => ({
        href: r.href,
        title: r.title,
        snippet: escapeHtml(r.summary),
        badge: r.domainLabel || r.collectionLabel,
        code: r.code,
      }))
    );
  };

  const openModal = () => {
    if (!dialog.open) {
      dialog.showModal();
    }
    input.focus();
    input.select();
    if (!input.value.trim()) {
      void renderDefaultSuggestions();
    }
  };

  const closeModal = () => {
    if (dialog.open) {
      dialog.close();
    }
  };

  document.querySelectorAll<HTMLElement>('[data-search-open]').forEach((btn) => {
    btn.addEventListener('click', openModal);
  });

  dialog.querySelectorAll<HTMLElement>('[data-search-close]').forEach((btn) => {
    btn.addEventListener('click', closeModal);
  });

  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) {
      closeModal();
    }
  });

  document.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (dialog.open) {
        closeModal();
      } else {
        openModal();
      }
    }
  });

  input.addEventListener('input', () => {
    window.clearTimeout(debounceTimer);
    debounceTimer = window.setTimeout(() => {
      void runSearch(input.value);
    }, 120);
  });

  input.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      closeModal();
      return;
    }

    const items = Array.from(
      resultsEl.querySelectorAll<HTMLAnchorElement>('.search-result-item')
    );
    if (items.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      activeIdx = (activeIdx + 1) % items.length;
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      activeIdx = (activeIdx - 1 + items.length) % items.length;
    } else if (e.key === 'Enter' && activeIdx >= 0) {
      e.preventDefault();
      items[activeIdx].click();
      return;
    } else {
      return;
    }

    items.forEach((el, i) => {
      el.classList.toggle('is-selected', i === activeIdx);
      if (i === activeIdx) el.scrollIntoView({ block: 'nearest' });
    });
  });
}

if (typeof window !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initSearchModal, { once: true });
  } else {
    initSearchModal();
  }
}
