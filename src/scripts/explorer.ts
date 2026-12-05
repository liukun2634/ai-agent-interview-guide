import type { SearchRecord } from '../lib/search-data';
import {
  readPrefs,
  readProgress,
  setItemProgress,
  type ProgressMap,
  type ProgressStatus,
  type UserPrefs,
} from './prefs';

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function priorityLabel(p: string): string {
  if (p === 'P0') return '● P0 必考';
  if (p === 'P1') return '◆ P1 进阶';
  return '▲ P2 架构';
}

function initPriorityExplorer(): void {
  const root = document.querySelector<HTMLElement>('[data-priority-explorer]');
  if (!root) return;

  const base = root.getAttribute('data-base') || '/ai-agent-interview-guide/';
  const searchInput = root.querySelector<HTMLInputElement>('[data-exp-search]');
  const collectionSel = root.querySelector<HTMLSelectElement>('[data-exp-collection]');
  const domainSel = root.querySelector<HTMLSelectElement>('[data-exp-domain]');
  const prioritySel = root.querySelector<HTMLSelectElement>('[data-exp-priority]');
  const qtypeSel = root.querySelector<HTMLSelectElement>('[data-exp-qtype]');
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
    const col = collectionSel?.value ?? 'all';
    const dom = domainSel?.value ?? 'all';
    const pri = prioritySel?.value ?? 'all';
    const qt = qtypeSel?.value ?? 'all';
    const prog = progressSel?.value ?? 'all';

    const filtered = records.filter((r) => {
      if (col !== 'all' && r.collection !== col) return false;
      if (dom !== 'all') {
        const matchesDom = r.domain === dom || (r.domains?.includes(dom as never) ?? false);
        if (!matchesDom) return false;
      }
      if (pri !== 'all' && r.priority !== pri) return false;
      if (qt !== 'all' && r.questionType !== qt) return false;

      const st = progress[r.id] ?? null;
      if (prog === 'mastered' && st !== 'mastered') return false;
      if (prog === 'flagged' && st !== 'flagged') return false;
      if (prog === 'unmastered' && st === 'mastered') return false;

      if (q) {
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
        const terms = q.split(/\s+/).filter(Boolean);
        if (!terms.every((t) => hay.includes(t))) return false;
      }
      return true;
    });

    updateProgressStats();

    if (countEl) {
      countEl.textContent = `显示 ${filtered.length} / ${records.length} 项`;
    }

    if (filtered.length === 0) {
      listEl.innerHTML =
        '<div class="surface-subtle p-8 text-center text-sm" style="color: var(--text-muted)">没有匹配当前筛选条件的条目，请尝试放宽筛选或重置条件。</div>';
      return;
    }

    listEl.innerHTML = filtered
      .map((r) => {
        const st = progress[r.id] ?? null;
        const tagsHtml = r.tags
          .slice(0, 4)
          .map(
            (t) =>
              `<span class="exp-tag">${escapeHtml(t)}</span>`
          )
          .join('');
        return `
        <article class="exp-card surface-card" data-item-id="${escapeHtml(r.id)}" data-priority="${escapeHtml(r.priority)}">
          <div class="exp-card-top">
            <div class="exp-card-badges">
              <span class="priority-badge priority-badge--compact priority-badge--${r.priority.toLowerCase()}">${priorityLabel(r.priority)}</span>
              <span class="exp-meta-pill">${escapeHtml(r.collectionLabel)}</span>
              ${r.domainLabel ? `<span class="exp-meta-pill">${escapeHtml(r.domainLabel)}</span>` : ''}
              ${r.questionTypeLabel ? `<span class="exp-meta-pill">${escapeHtml(r.questionTypeLabel)}</span>` : ''}
              <span class="exp-time">${r.estimatedMinutes} min</span>
            </div>
            <div class="exp-card-actions">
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
              >⚑ 重点</button>
            </div>
          </div>
          <h3 class="exp-card-title">
            <a href="${escapeHtml(r.href)}">${escapeHtml(r.title)}</a>
          </h3>
          <p class="exp-card-summary">${escapeHtml(r.summary)}</p>
          ${tagsHtml ? `<div class="exp-card-tags">${tagsHtml}</div>` : ''}
        </article>`;
      })
      .join('');
  };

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

  const controls = [searchInput, collectionSel, domainSel, prioritySel, qtypeSel, progressSel];
  controls.forEach((ctrl) => {
    ctrl?.addEventListener('input', render);
    ctrl?.addEventListener('change', render);
  });

  resetBtn?.addEventListener('click', () => {
    if (searchInput) searchInput.value = '';
    if (collectionSel) collectionSel.value = 'all';
    if (domainSel) domainSel.value = 'all';
    if (prioritySel) prioritySel.value = 'all';
    if (qtypeSel) qtypeSel.value = 'all';
    if (progressSel) progressSel.value = 'all';
    render();
  });

  window.addEventListener('aig:prefs-changed', (e) => {
    const prefs = (e as CustomEvent<UserPrefs>).detail;
    if (prioritySel) {
      prioritySel.value = prefs.p0Only ? 'P0' : 'all';
      render();
    }
  });

  window.addEventListener('aig:progress-changed', (e) => {
    progress = (e as CustomEvent<ProgressMap>).detail;
    render();
  });

  // Sync URL query params (?priority=P0&collection=questions&domain=01-runtime)
  const params = new URLSearchParams(window.location.search);
  if (collectionSel && params.get('collection')) {
    collectionSel.value = params.get('collection')!;
  }
  if (domainSel && params.get('domain')) {
    domainSel.value = params.get('domain')!;
  }
  if (qtypeSel && params.get('qtype')) {
    qtypeSel.value = params.get('qtype')!;
  }
  if (prioritySel) {
    if (params.get('priority')) {
      prioritySel.value = params.get('priority')!;
    } else if (readPrefs().p0Only) {
      prioritySel.value = 'P0';
    }
  }

  void (async () => {
    try {
      const res = await fetch(`${base}data/search-index.json`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      records = (await res.json()) as SearchRecord[];
      render();
    } catch {
      listEl.innerHTML =
        '<div class="surface-subtle p-6 text-sm" style="color: var(--text-muted)">无法加载考点索引数据，请刷新页面重试。</div>';
    }
  })();
}

if (typeof window !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initPriorityExplorer, { once: true });
  } else {
    initPriorityExplorer();
  }
}
