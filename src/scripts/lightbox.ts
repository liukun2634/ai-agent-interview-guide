/**
 * Diagram Lightbox controller (shared native <dialog id="diagram-lightbox">).
 * Supports 0.75x / 1x / 1.5x / 2x presets, +/-/0/Esc keyboard controls,
 * pointer drag panning, and automatic transform reset on reopen.
 */
function initDiagramLightbox(): void {
  const dialog = document.getElementById('diagram-lightbox') as HTMLDialogElement | null;
  if (!dialog) return;

  const titleEl = dialog.querySelector<HTMLElement>('[data-lightbox-title]');
  const captionEl = dialog.querySelector<HTMLElement>('[data-lightbox-caption]');
  const stageEl = dialog.querySelector<HTMLElement>('[data-lightbox-stage]');
  const transformEl = dialog.querySelector<HTMLElement>('[data-lightbox-transform]');
  const zoomLabelEl = dialog.querySelector<HTMLElement>('[data-lightbox-zoom-label]');

  if (!stageEl || !transformEl) return;

  let scale = 1;
  let tx = 0;
  let ty = 0;
  let dragging = false;
  let startX = 0;
  let startY = 0;
  let startTx = 0;
  let startTy = 0;

  const clampScale = (s: number) => Math.min(3, Math.max(0.5, Math.round(s * 100) / 100));

  const applyTransform = () => {
    transformEl.style.transform = `translate(${tx}px, ${ty}px) scale(${scale})`;
    if (zoomLabelEl) {
      zoomLabelEl.textContent = `${Math.round(scale * 100)}%`;
    }
    dialog.querySelectorAll<HTMLButtonElement>('[data-zoom-preset]').forEach((btn) => {
      const val = Number(btn.getAttribute('data-zoom-preset'));
      btn.classList.toggle('is-active', Math.abs(val - scale) < 0.02);
    });
  };

  const resetTransform = () => {
    scale = 1;
    tx = 0;
    ty = 0;
    applyTransform();
  };

  const openForFrame = (frame: HTMLElement) => {
    const svg = frame.querySelector<SVGSVGElement>('svg');
    if (!svg) return;

    const title = frame.getAttribute('data-diagram-title') || '架构图';
    const caption = frame.getAttribute('data-diagram-caption') || '';

    if (titleEl) titleEl.textContent = title;
    if (captionEl) captionEl.textContent = caption;

    transformEl.innerHTML = '';
    const clone = svg.cloneNode(true) as SVGSVGElement;
    clone.removeAttribute('width');
    clone.removeAttribute('height');
    transformEl.appendChild(clone);

    resetTransform();
    if (!dialog.open) {
      dialog.showModal();
    }
  };

  document.querySelectorAll<HTMLButtonElement>('[data-diagram-zoom]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const frame = btn.closest<HTMLElement>('[data-diagram-frame]');
      if (frame) openForFrame(frame);
    });
  });

  dialog.querySelectorAll<HTMLButtonElement>('[data-lightbox-close]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (dialog.open) dialog.close();
    });
  });

  dialog.querySelectorAll<HTMLButtonElement>('[data-zoom-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = Number(btn.getAttribute('data-zoom-preset'));
      if (!Number.isNaN(target)) {
        scale = clampScale(target);
        if (scale === 1) {
          tx = 0;
          ty = 0;
        }
        applyTransform();
      }
    });
  });

  dialog.querySelectorAll<HTMLButtonElement>('[data-zoom-step]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const delta = Number(btn.getAttribute('data-zoom-step'));
      if (!Number.isNaN(delta)) {
        scale = clampScale(scale + delta);
        applyTransform();
      }
    });
  });

  dialog.querySelectorAll<HTMLButtonElement>('[data-zoom-reset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      resetTransform();
    });
  });

  // Double-click stage toggles between 1x and 1.5x zoom
  stageEl.addEventListener('dblclick', () => {
    if (Math.abs(scale - 1) < 0.05 && tx === 0 && ty === 0) {
      scale = 1.5;
      applyTransform();
    } else {
      resetTransform();
    }
  });

  // Backdrop click closes dialog
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) {
      dialog.close();
    }
  });

  // Pointer drag panning
  stageEl.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    dragging = true;
    startX = e.clientX;
    startY = e.clientY;
    startTx = tx;
    startTy = ty;
    stageEl.classList.add('is-dragging');
    stageEl.setPointerCapture(e.pointerId);
  });

  stageEl.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    tx = startTx + (e.clientX - startX);
    ty = startTy + (e.clientY - startY);
    applyTransform();
  });

  const endDrag = (e: PointerEvent) => {
    if (!dragging) return;
    dragging = false;
    stageEl.classList.remove('is-dragging');
    if (stageEl.hasPointerCapture(e.pointerId)) {
      stageEl.releasePointerCapture(e.pointerId);
    }
  };

  stageEl.addEventListener('pointerup', endDrag);
  stageEl.addEventListener('pointercancel', endDrag);

  // Wheel zoom
  stageEl.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.15 : -0.15;
      scale = clampScale(scale + delta);
      applyTransform();
    },
    { passive: false }
  );

  // Keyboard shortcuts when lightbox is open
  document.addEventListener('keydown', (e) => {
    if (!dialog.open) return;
    if (e.key === '+' || e.key === '=') {
      e.preventDefault();
      scale = clampScale(scale + 0.25);
      applyTransform();
    } else if (e.key === '-' || e.key === '_') {
      e.preventDefault();
      scale = clampScale(scale - 0.25);
      applyTransform();
    } else if (e.key === '0') {
      e.preventDefault();
      resetTransform();
    }
  });
}

if (typeof window !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initDiagramLightbox, { once: true });
  } else {
    initDiagramLightbox();
  }
}
