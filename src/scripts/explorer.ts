import type { SearchRecord } from '../lib/search-data';
import {
  readProgress,
  setItemProgress,
  type ProgressMap,
  type ProgressStatus,
} from './prefs';

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatLevels(levels: readonly string[] | undefined): string {
  if (!levels || levels.length === 0) return '';
  const unique = Array.from(new Set(levels));
  if (unique.length === 1) return unique[0];
  if (unique.length === 3 && unique.includes('L4') && unique.includes('L5') && unique.includes('L6')) {
    return 'L4–L6';
  }
  if (unique.length === 2) {
    if (unique.includes('L4') && unique.includes('L5')) return 'L4–L5';
    if (unique.includes('L5') && unique.includes('L6')) return 'L5–L6';
  }
  return unique.join(' / ');
}

function formatCodeLangs(langs: readonly string[] | undefined): string {
  if (!langs || langs.length === 0) return '';
  return langs.map((l) => (l === 'ts' ? 'TS' : 'Py')).join(' · ');
}

function initHandbookExplorer(): void {
  const root = document.querySelector<HTMLElement>('[data-priority-explorer]');
  if (!root) return;

  const base = root.getAttribute('data-base') || '/ai-agent-interview-guide/';
  const tabBtns = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-exp-tab]'));
  const searchInput = root.querySelector<HTMLInputElement>('[data-exp-search]');
  const domainSel = root.querySelector<HTMLSelectElement>('[data-exp-domain]');
  const qtypeSel = root.querySelector<HTMLSelectElement>('[data-exp-qtype]');
  const levelSel = root.querySelector<HTMLSelectElement>('[data-exp-level]');
  const progressSel = root.querySelector<HTMLSelectElement>('[data-exp-progress]');
  const resetBtn = root.querySelector<HTMLButtonElement>('[data-exp-reset]');

  const listEl = root.querySelector<HTMLElement>('[data-exp-list]');
  const countEl = root.querySelector<HTMLElement>('[data-exp-count]');
  const masteredEl = root.querySelector<HTMLElement>('[data-exp-mastered]');
  const flaggedEl = root.querySelector<HTMLElement>('[data-exp-flagged]');
  const meterFillEl = root.querySelector<HTMLElement>('[data-exp-meter-fill]');

  if (!listEl) return;

  let records: SearchRecord[] = [];
  let progress: ProgressMap = readProgress();
  let activeCollection = 'all';

  const setActiveTab = (col: string) => {
    activeCollection = col;
    tabBtns.forEach((btn) => {
      const isMatch = btn.getAttribute('data-exp-tab') === col;
      btn.classList.toggle('is-active', isMatch);
      btn.setAttribute('aria-selected', isMatch ? 'true' : 'false');
    });
  };

  const updateTabCounts = () => {
    const counts: Record<string, number> = {
      all: records.length,
      knowledge: records.filter((r) => r.collection === 'knowledge').length,
      questions: records.filter((r) => r.collection === 'questions').length,
      cases: records.filter((r) => r.collection === 'cases').length,
      guides: records.filter((r) => r.collection === 'guides').length,
    };
    root.querySelectorAll<HTMLElement>('[data-exp-tab-count]').forEach((el) => {
      const key = el.getAttribute('data-exp-tab-count') || 'all';
      el.textContent = String(counts[key] ?? 0);
    });
  };

  const updateProgressStats = () => {
    const total = records.length;
    const masteredCount = records.filter((r) => progress[r.id] === 'mastered').length;
    const flaggedCount = records.filter((r) => progress[r.id] === 'flagged').length;
    const pct = total > 0 ? Math.round((masteredCount / total) * 100) : 0;

    if (masteredEl) masteredEl.textContent = `${masteredCount} / ${total} 已掌握 (${pct}%)`;
    if (flaggedEl) flaggedEl.textContent = `${flaggedCount} 重点标记`;
    if (meterFillEl) meterFillEl.style.width = `${pct}%`;
  };

  const render = () => {
    const q = (searchInput?.value ?? '').trim().toLowerCase();
    const dom = domainSel?.value ?? 'all';
    const qt = qtypeSel?.value ?? 'all';
    const lvl = levelSel?.value ?? 'all';
    const prog = progressSel?.value ?? 'all';

    const filtered = records.filter((r) => {
      if (activeCollection !== 'all' && r.collection !== activeCollection) return false;
      if (dom !== 'all') {
        const matchesDom = r.domain === dom || (r.domains?.includes(dom as never) ?? false);
        if (!matchesDom) return false;
      }
      if (qt !== 'all' && r.questionType !== qt) return false;
      if (lvl !== 'all') {
        if (!r.targetLevels || !r.targetLevels.includes(lvl as never)) return false;
      }

      const st = progress[r.id] ?? null;
      if (prog === 'mastered' && st !== 'mastered') return false;
      if (prog === 'flagged' && st !== 'flagged') return false;
      if (prog === 'unmastered' && st === 'mastered') return false;

      if (q) {
        const hay = [
          r.code,
          r.title,
          r.shortTitle,
          r.summary,
          r.collectionLabel,
          r.domainLabel ?? '',
          r.questionTypeLabel ?? '',
          ...(r.targetLevels ?? []),
          ...r.tags,
          ...r.postmortems,
        ]
          .join(' ')
          .toLowerCase();
        const terms = q.split(/\s+/).filter(Boolean);
        if (!terms.every((t) => hay.includes(t))) return false;
      }
      return true;
    });

    updateTabCounts();
    updateProgressStats();

    if (countEl) {
      countEl.textContent = `显示 ${filtered.length} / ${records.length} 篇内容`;
    }

    if (filtered.length === 0) {
      listEl.innerHTML =
        '<div class="p-8 text-center text-sm" style="color: var(--text-muted)">没有匹配当前筛选条件的条目，请尝试放宽筛选或点击「重置筛选」。</div>';
      return;
    }

    listEl.innerHTML = filtered
      .map((r) => {
        const st = progress[r.id] ?? null;
        const metaParts: string[] = [];
        if (r.questionTypeLabel) {
          metaParts.push(escapeHtml(r.questionTypeLabel));
        } else {
          metaParts.push(escapeHtml(r.collectionLabel));
        }
        if (r.domainLabel) {
          metaParts.push(escapeHtml(r.domainLabel));
        }
        const lvlText = formatLevels(r.targetLevels);
        if (lvlText) {
          metaParts.push(`<span class="font-mono font-semibold">${escapeHtml(lvlText)}</span>`);
        }
        const codeText = formatCodeLangs(r.codeLanguages);
        if (codeText) {
          metaParts.push(`<span class="meta-chip meta-chip--code">${escapeHtml(codeText)}</span>`);
        } else if (r.hasCode) {
          metaParts.push(`<span class="meta-chip meta-chip--code">Code</span>`);
        }
        metaParts.push(`<span class="font-mono">${r.estimatedMinutes}m</span>`);

        const metaHtml = metaParts.join('<span class="exp-row-sep" aria-hidden="true">·</span>');

        return `
        <article class="exp-row" data-item-id="${escapeHtml(r.id)}" data-collection="${escapeHtml(r.collection)}">
          <div class="exp-row-code">
            <span class="progress-dot" ${st ? `data-status="${st}"` : ''}></span>
            <span class="exp-code-text">${escapeHtml(r.code || '')}</span>
          </div>
          <div class="exp-row-main">
            <h3 class="exp-row-title">
              <a href="${escapeHtml(r.href)}">${escapeHtml(r.title)}</a>
            </h3>
            <div class="exp-row-meta">${metaHtml}</div>
            <p class="exp-row-summary">${escapeHtml(r.summary)}</p>
          </div>
          <div class="exp-row-actions">
            <button
              type="button"
              class="exp-status-btn ${st === 'mastered' ? 'is-mastered' : ''}"
              data-exp-action="mastered"
              data-target-id="${escapeHtml(r.id)}"
              aria-pressed="${st === 'mastered' ? 'true' : 'false'}"
            >✓ 已掌握</button>
            <button
              type="button"
              class="exp-status-btn ${st === 'flagged' ? 'is-flagged' : ''}"
              data-exp-action="flagged"
              data-target-id="${escapeHtml(r.id)}"
              aria-pressed="${st === 'flagged' ? 'true' : 'false'}"
            >⚑ 标记</button>
          </div>
        </article>`;
      })
      .join('');
  };

  tabBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const col = btn.getAttribute('data-exp-tab') || 'all';
      setActiveTab(col);
      render();
    });
  });

  listEl.addEventListener('click', (e) => {
    const btn = (e.target as HTMLElement | null)?.closest<HTMLButtonElement>('[data-exp-action]');
    if (!btn) return;
    const targetId = btn.getAttribute('data-target-id');
    const action = btn.getAttribute('data-exp-action') as ProgressStatus;
    if (!targetId) return;
    const current = progress[targetId] ?? null;
    progress = setItemProgress(targetId, current === action ? null : action);
    render();
  });

  const controls = [searchInput, domainSel, qtypeSel, levelSel, progressSel];
  controls.forEach((ctrl) => {
    ctrl?.addEventListener('input', render);
    ctrl?.addEventListener('change', render);
  });

  resetBtn?.addEventListener('click', () => {
    setActiveTab('all');
    if (searchInput) searchInput.value = '';
    if (domainSel) domainSel.value = 'all';
    if (qtypeSel) qtypeSel.value = 'all';
    if (levelSel) levelSel.value = 'all';
    if (progressSel) progressSel.value = 'all';
    render();
  });

  window.addEventListener('aig:progress-changed', (e) => {
    progress = (e as CustomEvent<ProgressMap>).detail;
    render();
  });

  // Sync URL query params (?collection=questions&domain=01-runtime&qtype=coding&level=L5&progress=mastered)
  const params = new URLSearchParams(window.location.search);
  const colParam = params.get('collection');
  if (colParam && ['all', 'knowledge', 'questions', 'cases', 'guides'].includes(colParam)) {
    setActiveTab(colParam);
  }
  if (domainSel && params.get('domain')) {
    domainSel.value = params.get('domain')!;
  }
  if (qtypeSel && params.get('qtype')) {
    qtypeSel.value = params.get('qtype')!;
  }
  if (levelSel && params.get('level')) {
    levelSel.value = params.get('level')!;
  }
  if (progressSel && params.get('progress')) {
    progressSel.value = params.get('progress')!;
  }

  void (async () => {
    try {
      const res = await fetch(`${base}data/search-index.json`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      records = (await res.json()) as SearchRecord[];
      render();
    } catch {
      listEl.innerHTML =
        '<div class="p-6 text-sm" style="color: var(--text-muted)">无法加载全站索引数据，请刷新页面重试。</div>';
    }
  })();
}

if (typeof window !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initHandbookExplorer, { once: true });
  } else {
    initHandbookExplorer();
  }
}
