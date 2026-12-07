export const PREFS_KEY = 'aig_v1_prefs';
export const PROGRESS_KEY = 'aig_v1_progress';

export type ThemeMode = 'light' | 'dark';
export type ProgressStatus = 'mastered' | 'flagged';

export interface UserPrefs {
  theme?: ThemeMode;
  recallMode: boolean;
}

export type ProgressMap = Record<string, ProgressStatus>;

export function readPrefs(): UserPrefs {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return { recallMode: false };
    const parsed = JSON.parse(raw) as Partial<UserPrefs>;
    return {
      theme: parsed.theme === 'dark' || parsed.theme === 'light' ? parsed.theme : undefined,
      recallMode: Boolean(parsed.recallMode),
    };
  } catch {
    return { recallMode: false };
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

  document.querySelectorAll<HTMLButtonElement>('[data-theme-toggle]').forEach((btn) => {
    btn.setAttribute('aria-pressed', theme === 'dark' ? 'true' : 'false');
    btn.setAttribute(
      'title',
      theme === 'dark' ? '切换到亮色主题' : '切换到暗色主题'
    );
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

const LANG_LABEL_MAP: Record<string, string> = {
  ts: 'TypeScript',
  typescript: 'TypeScript',
  tsx: 'TSX',
  js: 'JavaScript',
  javascript: 'JavaScript',
  jsx: 'JSX',
  py: 'Python',
  python: 'Python',
  json: 'JSON',
  jsonc: 'JSONC',
  yaml: 'YAML',
  yml: 'YAML',
  sql: 'SQL',
  sh: 'Shell',
  bash: 'Bash',
  zsh: 'Shell',
  shell: 'Shell',
  powershell: 'PowerShell',
  pwsh: 'PowerShell',
  http: 'HTTP',
  dockerfile: 'Dockerfile',
  docker: 'Dockerfile',
  md: 'Markdown',
  markdown: 'Markdown',
  mdx: 'MDX',
  html: 'HTML',
  css: 'CSS',
  go: 'Go',
  rust: 'Rust',
  rs: 'Rust',
  text: 'Plain Text',
  plaintext: 'Plain Text',
  txt: 'Plain Text',
};

const COPY_ICON_SVG =
  '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>';
const CHECK_ICON_SVG =
  '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';

function normalizeLangLabel(raw: string | null): string {
  if (!raw) return 'Code';
  const key = raw.trim().toLowerCase();
  return LANG_LABEL_MAP[key] ?? raw.toUpperCase();
}

async function copyTextWithFallback(text: string): Promise<boolean> {
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below
    }
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    ta.style.pointerEvents = 'none';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

function initCodeCopyButtons(): void {
  document.querySelectorAll<HTMLPreElement>('pre.astro-code').forEach((pre) => {
    if (pre.closest('.code-block')) return;

    const rawLang =
      pre.getAttribute('data-language') ||
      pre.querySelector('code')?.className.match(/language-([\w-]+)/)?.[1] ||
      'text';

    const wrapper = document.createElement('div');
    wrapper.className = 'code-block';

    const bar = document.createElement('div');
    bar.className = 'code-block-bar';

    const pill = document.createElement('span');
    pill.className = 'code-lang-pill';
    pill.textContent = normalizeLangLabel(rawLang);

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'code-copy-btn';
    btn.setAttribute('aria-label', '复制代码块');
    btn.innerHTML = `${COPY_ICON_SVG}<span>复制</span>`;

    let resetTimer = 0;
    btn.addEventListener('click', async () => {
      const code = pre.querySelector('code')?.textContent ?? pre.textContent ?? '';
      const ok = await copyTextWithFallback(code);
      window.clearTimeout(resetTimer);
      if (ok) {
        btn.classList.add('is-copied');
        btn.innerHTML = `${CHECK_ICON_SVG}<span>已复制</span>`;
      } else {
        btn.innerHTML = `${COPY_ICON_SVG}<span>复制失败</span>`;
      }
      resetTimer = window.setTimeout(() => {
        btn.classList.remove('is-copied');
        btn.innerHTML = `${COPY_ICON_SVG}<span>复制</span>`;
      }, 1700);
    });

    bar.appendChild(pill);
    bar.appendChild(btn);

    pre.parentNode?.insertBefore(wrapper, pre);
    wrapper.appendChild(bar);
    wrapper.appendChild(pre);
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

  // Copy permalink buttons (DiagramFrame) — preserves inline SVG icon!
  document.querySelectorAll<HTMLButtonElement>('[data-copy-permalink]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const hash = btn.getAttribute('data-copy-permalink') ?? '';
      const url = `${window.location.origin}${window.location.pathname}${hash}`;
      const labelEl = btn.querySelector<HTMLElement>('[data-copy-label]');
      const ok = await copyTextWithFallback(url);
      if (ok) {
        btn.classList.add('is-copied');
        if (labelEl) {
          const orig = labelEl.textContent;
          labelEl.textContent = '已复制';
          window.setTimeout(() => {
            btn.classList.remove('is-copied');
            labelEl.textContent = orig;
          }, 1500);
        }
      } else {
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
