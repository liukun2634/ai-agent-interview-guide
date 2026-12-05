export const PREFS_KEY = 'aig_v1_prefs';
export const PROGRESS_KEY = 'aig_v1_progress';

export type ThemeMode = 'light' | 'dark';
export type ProgressStatus = 'mastered' | 'flagged';

export interface UserPrefs {
  theme?: ThemeMode;
  p0Only: boolean;
  recallMode: boolean;
}

export type ProgressMap = Record<string, ProgressStatus>;

export function readPrefs(): UserPrefs {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return { p0Only: false, recallMode: false };
    const parsed = JSON.parse(raw) as Partial<UserPrefs>;
    return {
      theme: parsed.theme === 'dark' || parsed.theme === 'light' ? parsed.theme : undefined,
      p0Only: Boolean(parsed.p0Only),
      recallMode: Boolean(parsed.recallMode),
    };
  } catch {
    return { p0Only: false, recallMode: false };
  }
}

export function writePrefs(patch: Partial<UserPrefs>): UserPrefs {
  const next: UserPrefs = { ...readPrefs(), ...patch };
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota / private mode failures
  }
  window.dispatchEvent(new CustomEvent<UserPrefs>('aig:prefs-changed', { detail: next }));
  return next;
}

export function readProgress(): ProgressMap {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const clean: ProgressMap = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (v === 'mastered' || v === 'flagged') {
        clean[k] = v;
      }
    }
    return clean;
  } catch {
    return {};
  }
}

export function setItemProgress(
  itemId: string,
  status: ProgressStatus | null
): ProgressMap {
  const map = readProgress();
  if (status === null) {
    delete map[itemId];
  } else {
    map[itemId] = status;
  }
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage errors
  }
  window.dispatchEvent(
    new CustomEvent<ProgressMap>('aig:progress-changed', { detail: map })
  );
  return map;
}

export function getEffectiveTheme(prefs: UserPrefs): ThemeMode {
  if (prefs.theme) return prefs.theme;
  return window.matchMedia('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light';
}

export function applyPrefsToDOM(prefs: UserPrefs): void {
  const root = document.documentElement;
  const theme = getEffectiveTheme(prefs);
  root.setAttribute('data-theme', theme);
  root.setAttribute('data-p0-only', prefs.p0Only ? 'true' : 'false');

  document.querySelectorAll<HTMLButtonElement>('[data-theme-toggle]').forEach((btn) => {
    btn.setAttribute('aria-pressed', theme === 'dark' ? 'true' : 'false');
    btn.setAttribute(
      'title',
      theme === 'dark' ? '切换到亮色主题' : '切换到暗色主题'
    );
  });

  document.querySelectorAll<HTMLButtonElement>('[data-p0-toggle]').forEach((btn) => {
    btn.setAttribute('aria-pressed', prefs.p0Only ? 'true' : 'false');
    btn.classList.toggle('is-active', prefs.p0Only);
  });

  const recallScope = document.querySelector<HTMLElement>('[data-recall-scope]');
  if (recallScope) {
    recallScope.setAttribute(
      'data-recall-mode',
      prefs.recallMode ? 'true' : 'false'
    );
    recallScope.querySelectorAll<HTMLElement>('[data-recall-target]').forEach((el) => {
      if (prefs.recallMode) {
        if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '0');
        el.setAttribute('role', 'button');
        el.setAttribute('aria-label', '点击揭晓答案');
      } else {
        el.removeAttribute('data-revealed');
        el.removeAttribute('tabindex');
        el.removeAttribute('role');
        el.removeAttribute('aria-label');
      }
    });
  }

  document.querySelectorAll<HTMLButtonElement>('[data-recall-toggle]').forEach((btn) => {
    btn.setAttribute('aria-pressed', prefs.recallMode ? 'true' : 'false');
    btn.classList.toggle('is-active', prefs.recallMode);
  });
}

export function syncProgressToDOM(map: ProgressMap): void {
  document.querySelectorAll<HTMLElement>('[data-progress-dot]').forEach((dot) => {
    const id = dot.getAttribute('data-progress-dot');
    if (!id) return;
    const st = map[id];
    if (st) {
      dot.setAttribute('data-status', st);
      dot.setAttribute('title', st === 'mastered' ? '已掌握' : '重点标记');
    } else {
      dot.removeAttribute('data-status');
      dot.removeAttribute('title');
    }
  });

  document.querySelectorAll<HTMLElement>('[data-progress-bar]').forEach((bar) => {
    const id = bar.getAttribute('data-item-id');
    if (!id) return;
    const st = map[id] ?? null;
    bar.querySelectorAll<HTMLButtonElement>('[data-progress-action]').forEach((btn) => {
      const action = btn.getAttribute('data-progress-action');
      const active = action === st;
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      btn.classList.toggle('is-active', active);
    });
  });
}

function initCodeCopyButtons(): void {
  document.querySelectorAll<HTMLPreElement>('pre.astro-code').forEach((pre) => {
    if (pre.querySelector('.code-copy-btn')) return;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'code-copy-btn';
    btn.textContent = '复制';
    btn.setAttribute('aria-label', '复制代码块');
    btn.addEventListener('click', async () => {
      const code = pre.querySelector('code')?.textContent ?? pre.textContent ?? '';
      try {
        await navigator.clipboard.writeText(code);
        btn.textContent = '已复制';
        window.setTimeout(() => {
          btn.textContent = '复制';
        }, 1600);
      } catch {
        btn.textContent = '复制失败';
      }
    });
    pre.appendChild(btn);
  });
}

function initMobileNav(): void {
  const drawer = document.getElementById('mobile-nav-drawer');
  if (!drawer) return;

  const openBtns = document.querySelectorAll<HTMLElement>('[data-mobile-nav-open]');
  const closeBtns = drawer.querySelectorAll<HTMLElement>('[data-mobile-nav-close]');

  const setOpen = (open: boolean) => {
    drawer.setAttribute('data-open', open ? 'true' : 'false');
    drawer.setAttribute('aria-hidden', open ? 'false' : 'true');
    document.body.style.overflow = open ? 'hidden' : '';
    openBtns.forEach((b) => b.setAttribute('aria-expanded', open ? 'true' : 'false'));
  };

  openBtns.forEach((btn) => btn.addEventListener('click', () => setOpen(true)));
  closeBtns.forEach((btn) => btn.addEventListener('click', () => setOpen(false)));

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && drawer.getAttribute('data-open') === 'true') {
      setOpen(false);
    }
  });
}

export function initSitePrefs(): void {
  const prefs = readPrefs();
  applyPrefsToDOM(prefs);
  syncProgressToDOM(readProgress());

  // Theme toggle
  document.querySelectorAll<HTMLButtonElement>('[data-theme-toggle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const current = getEffectiveTheme(readPrefs());
      const next: ThemeMode = current === 'dark' ? 'light' : 'dark';
      applyPrefsToDOM(writePrefs({ theme: next }));
    });
  });

  // Global "仅看 P0" toggle
  document.querySelectorAll<HTMLButtonElement>('[data-p0-toggle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const cur = readPrefs();
      applyPrefsToDOM(writePrefs({ p0Only: !cur.p0Only }));
    });
  });

  // Recall mode toggle
  document.querySelectorAll<HTMLButtonElement>('[data-recall-toggle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const cur = readPrefs();
      applyPrefsToDOM(writePrefs({ recallMode: !cur.recallMode }));
    });
  });

  // Recall click / keyboard reveal
  const recallScope = document.querySelector<HTMLElement>('[data-recall-scope]');
  if (recallScope) {
    const revealTarget = (target: HTMLElement) => {
      if (recallScope.getAttribute('data-recall-mode') !== 'true') return;
      target.setAttribute('data-revealed', 'true');
    };
    recallScope.addEventListener('click', (e) => {
      const el = (e.target as HTMLElement | null)?.closest<HTMLElement>('[data-recall-target]');
      if (el && el.getAttribute('data-revealed') !== 'true') {
        revealTarget(el);
      }
    });
    recallScope.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const el = (e.target as HTMLElement | null)?.closest<HTMLElement>('[data-recall-target]');
      if (el && el.getAttribute('data-revealed') !== 'true') {
        e.preventDefault();
        revealTarget(el);
      }
    });
  }

  // Progress buttons (Mastered / Flagged)
  document.querySelectorAll<HTMLElement>('[data-progress-bar]').forEach((bar) => {
    const itemId = bar.getAttribute('data-item-id');
    if (!itemId) return;
    bar.querySelectorAll<HTMLButtonElement>('[data-progress-action]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const action = btn.getAttribute('data-progress-action') as ProgressStatus;
        const current = readProgress()[itemId] ?? null;
        const next = current === action ? null : action;
        syncProgressToDOM(setItemProgress(itemId, next));
      });
    });
  });

  // PriorityBlock inline expand/collapse override
  document.querySelectorAll<HTMLButtonElement>('[data-priority-block-toggle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const block = btn.closest<HTMLElement>('[data-priority-block]');
      if (!block) return;
      const expanded = block.getAttribute('data-expanded') === 'true';
      block.setAttribute('data-expanded', expanded ? 'false' : 'true');
      btn.setAttribute('aria-expanded', expanded ? 'false' : 'true');
    });
  });

  // Copy permalink buttons (DiagramFrame)
  document.querySelectorAll<HTMLButtonElement>('[data-copy-permalink]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const hash = btn.getAttribute('data-copy-permalink') ?? '';
      const url = `${window.location.origin}${window.location.pathname}${hash}`;
      try {
        await navigator.clipboard.writeText(url);
        const orig = btn.textContent;
        btn.textContent = '已复制链接';
        window.setTimeout(() => {
          btn.textContent = orig;
        }, 1500);
      } catch {
        window.location.hash = hash;
      }
    });
  });

  window.addEventListener('aig:prefs-changed', (e) => {
    applyPrefsToDOM((e as CustomEvent<UserPrefs>).detail);
  });

  window.addEventListener('aig:progress-changed', (e) => {
    syncProgressToDOM((e as CustomEvent<ProgressMap>).detail);
  });

  initCodeCopyButtons();
  initMobileNav();
}

if (typeof window !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initSitePrefs, { once: true });
  } else {
    initSitePrefs();
  }
}
