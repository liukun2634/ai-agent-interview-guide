interface DomainClientMeta {
  id: string;
  num: string;
  label: string;
  shortLabel: string;
  tagline: string;
  href: string;
  totalCount: number;
  questionCount: number;
  plane: 'execution' | 'assurance';
}

type MapMode = 'all' | 'execution' | 'assurance';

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
  const previewPlane = root.querySelector<HTMLElement>('[data-preview-plane]');

  const interactiveNodes = Array.from(
    root.querySelectorAll<HTMLElement | SVGElement>('[data-domain]')
  );
  const planeGroups = Array.from(
    root.querySelectorAll<SVGElement>('[data-plane-group]')
  );

  const selectDomain = (domainId: string) => {
    const info = domainById.get(domainId);
    if (!info) return;

    interactiveNodes.forEach((node) => {
      const isSelected = node.getAttribute('data-domain') === domainId;
      node.classList.toggle('is-selected', isSelected);
      node.setAttribute('data-active', isSelected ? 'true' : 'false');
    });

    if (previewTitle) previewTitle.textContent = info.label;
    if (previewTagline) previewTagline.textContent = info.tagline;
    if (previewMeta) {
      previewMeta.textContent = `${info.totalCount} 精讲 · ${info.questionCount} 真题`;
    }
    if (previewLink) {
      previewLink.href = info.href;
    }
    if (previewPlane) {
      previewPlane.textContent = `${info.num} · ${info.plane === 'execution' ? '执行面' : '保障面'}`;
    }
  };

  const applyMode = (mode: MapMode) => {
    root.setAttribute('data-active-mode', mode);
    modeBtns.forEach((btn) => {
      const active = btn.getAttribute('data-map-mode') === mode;
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      btn.classList.toggle('is-active', active);
    });

    interactiveNodes.forEach((node) => {
      const id = node.getAttribute('data-domain') || '';
      const info = domainById.get(id);
      if (!info) return;
      const dimmed = mode !== 'all' && info.plane !== mode;
      node.classList.toggle('is-dimmed', dimmed);
      node.setAttribute('data-dimmed', dimmed ? 'true' : 'false');
    });

    planeGroups.forEach((group) => {
      const plane = group.getAttribute('data-plane-group');
      if (mode === 'all') {
        group.setAttribute('data-dimmed', 'false');
      } else if (plane === 'cross') {
        group.setAttribute('data-dimmed', 'partial');
      } else {
        group.setAttribute('data-dimmed', plane !== mode ? 'true' : 'false');
      }
    });

    // Keep preview bar aligned with the newly highlighted plane
    if (mode !== 'all') {
      const firstInPlane = domains.find((d) => d.plane === mode);
      if (firstInPlane) selectDomain(firstInPlane.id);
    }
  };

  modeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const mode = (btn.getAttribute('data-map-mode') || 'all') as MapMode;
      applyMode(mode);
    });
  });

  interactiveNodes.forEach((node) => {
    const id = node.getAttribute('data-domain');
    if (!id) return;
    node.addEventListener('mouseenter', () => selectDomain(id));
    node.addEventListener('focus', () => selectDomain(id));
  });

  applyMode('all');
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
