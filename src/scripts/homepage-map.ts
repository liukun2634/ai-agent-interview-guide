import { readPrefs, writePrefs, type UserPrefs } from './prefs';

interface DomainClientMeta {
  id: string;
  num: string;
  label: string;
  shortLabel: string;
  priority: 'P0' | 'P1' | 'P2';
  tagline: string;
  href: string;
  totalCount: number;
  p0Count: number;
  questionCount: number;
}

type MapMode = 'all' | 'p0' | 'deep';

function initHomepageMap(): void {
  const root = document.querySelector<HTMLElement>('[data-homepage-map]');
  if (!root) return;

  const dataScript = root.querySelector<HTMLScriptElement>('[data-domains-json]');
  if (!dataScript?.textContent) return;

  let domains: DomainClientMeta[] = [];
  try {
    domains = JSON.parse(dataScript.textContent) as DomainClientMeta[];
  } catch {
    return;
  }
  const domainById = new Map(domains.map((d) => [d.id, d]));

  const modeBtns = Array.from(
    root.querySelectorAll<HTMLButtonElement>('[data-map-mode]')
  );
  const previewTitle = root.querySelector<HTMLElement>('[data-preview-title]');
  const previewTagline = root.querySelector<HTMLElement>('[data-preview-tagline]');
  const previewMeta = root.querySelector<HTMLElement>('[data-preview-meta]');
  const previewLink = root.querySelector<HTMLAnchorElement>('[data-preview-link]');
  const previewBadge = root.querySelector<HTMLElement>('[data-preview-badge]');

  const interactiveNodes = Array.from(
    root.querySelectorAll<HTMLElement | SVGElement>('[data-domain]')
  );

  const selectDomain = (domainId: string) => {
    const info = domainById.get(domainId);
    if (!info) return;

    interactiveNodes.forEach((node) => {
      const isSelected = node.getAttribute('data-domain') === domainId;
      node.classList.toggle('is-selected', isSelected);
      node.setAttribute('data-active', isSelected ? 'true' : 'false');
    });

    if (previewTitle) previewTitle.textContent = `${info.num} · ${info.label}`;
    if (previewTagline) previewTagline.textContent = info.tagline;
    if (previewMeta) {
      previewMeta.textContent = `P0 核心 ${info.p0Count} · 知识篇 ${info.totalCount} · 关联真题 ${info.questionCount}`;
    }
    if (previewLink) {
      previewLink.href = info.href;
    }
    if (previewBadge) {
      previewBadge.textContent =
        info.priority === 'P0'
          ? '● P0 必考'
          : info.priority === 'P1'
            ? '◆ P1 进阶'
            : '▲ P2 架构';
      previewBadge.className = `priority-badge priority-badge--compact priority-badge--${info.priority.toLowerCase()}`;
    }
  };

  const applyMode = (mode: MapMode, syncGlobal: boolean) => {
    root.setAttribute('data-active-mode', mode);
    modeBtns.forEach((btn) => {
      const active = btn.getAttribute('data-map-mode') === mode;
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      btn.classList.toggle('is-active', active);
    });

    // Visual emphasis for SVG nodes and mobile cards
    interactiveNodes.forEach((node) => {
      const id = node.getAttribute('data-domain') || '';
      const info = domainById.get(id);
      if (!info) return;

      let dimmed = false;
      if (mode === 'p0') {
        dimmed = info.priority !== 'P0';
      } else if (mode === 'deep') {
        dimmed = ![
          '04-planning-multi-agent',
          '05-eval-posttraining',
          '06-safety-security',
          '07-observability-ops',
          '08-system-design',
        ].includes(id);
      }
      node.classList.toggle('is-dimmed', dimmed);
      node.setAttribute('data-dimmed', dimmed ? 'true' : 'false');
    });

    if (syncGlobal) {
      const cur = readPrefs();
      const wantP0 = mode === 'p0';
      if (cur.p0Only !== wantP0) {
        writePrefs({ p0Only: wantP0 });
      }
    }
  };

  modeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const mode = (btn.getAttribute('data-map-mode') || 'all') as MapMode;
      applyMode(mode, true);
    });
  });

  interactiveNodes.forEach((node) => {
    const id = node.getAttribute('data-domain');
    if (!id) return;
    node.addEventListener('mouseenter', () => selectDomain(id));
    node.addEventListener('focus', () => selectDomain(id));
  });

  window.addEventListener('aig:prefs-changed', (e) => {
    const detail = (e as CustomEvent<UserPrefs>).detail;
    const currentMode = (root.getAttribute('data-active-mode') || 'all') as MapMode;
    if (detail.p0Only && currentMode !== 'p0') {
      applyMode('p0', false);
    } else if (!detail.p0Only && currentMode === 'p0') {
      applyMode('all', false);
    }
  });

  const initialPrefs = readPrefs();
  applyMode(initialPrefs.p0Only ? 'p0' : 'all', false);
  if (domains[0]) {
    selectDomain(domains[0].id);
  }
}

if (typeof window !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initHomepageMap, { once: true });
  } else {
    initHomepageMap();
  }
}
