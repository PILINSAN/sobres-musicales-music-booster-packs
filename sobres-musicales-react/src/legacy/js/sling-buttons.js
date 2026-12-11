import { PANEL_CONTENT } from './panels-data.js';

export function initSlingButtons() {
  function renderPageCards(containerId, titleId, data) {
    const container = document.getElementById(containerId);
    const titleEl = document.getElementById(titleId);
    if (!container || !data) return;

    if (titleEl) titleEl.textContent = data.title;

    container.innerHTML = data.items
      .map(
        (item) => `
        <article class="drawer-card">
          ${item.meta ? `<div class="drawer-card-meta">${item.meta}</div>` : ''}
          <h3>${item.title}</h3>
          <p>${item.description}</p>
        </article>
      `
      )
      .join('');
  }

  renderPageCards('leftContent', 'leftTitle', PANEL_CONTENT.left);
  renderPageCards('rightContent', 'rightTitle', PANEL_CONTENT.right);

  const track = document.getElementById('pagesTrack');
  const slides = Array.from(document.querySelectorAll('.page-slide'));
  const dotsContainer = document.getElementById('pageDots');
  const hudStatus = document.getElementById('hudStatus');
  const dockLeft = document.getElementById('slingLeft');
  const dockRight = document.getElementById('slingRight');

  if (!track || slides.length === 0) return;

  let currentPage = 1;

  function goToPage(index) {
    const clamped = Math.max(0, Math.min(slides.length - 1, index));
    currentPage = clamped;

    track.style.transform = `translate3d(-${currentPage * 100}%, 0, 0)`;

    document.querySelectorAll('.page-dot').forEach((dot, idx) => {
      dot.classList.toggle('is-active', idx === currentPage);
    });

    if (dockLeft) dockLeft.classList.toggle('is-disabled', currentPage === 0);
    if (dockRight) dockRight.classList.toggle('is-disabled', currentPage === slides.length - 1);

    if (hudStatus) {
      const label = slides[currentPage]?.dataset.label || '';
      hudStatus.textContent =
        currentPage === 1
          ? 'Inicio · ITI / TNA / CDM'
          : `${label} · Página ${currentPage + 1} de ${slides.length}`;
    }

    window.dispatchEvent(
      new CustomEvent('pagechange', { detail: { currentPage } })
    );
  }

  if (dotsContainer) {
    dotsContainer.innerHTML = slides
      .map(
        (slide, index) => `
        <button type="button" class="page-dot" data-target-page="${index}">
          ${slide.dataset.label || `Página ${index + 1}`}
        </button>
      `
      )
      .join('');

    if (!dotsContainer.dataset.slingBound) {
      dotsContainer.dataset.slingBound = '1';
      dotsContainer.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-target-page]');
        if (!btn) return;
        goToPage(Number(btn.dataset.targetPage));
      });
    }
  }

  if (!window.__slingKeyBound) {
    window.__slingKeyBound = true;
    window.addEventListener('keydown', (e) => {
      if (!document.getElementById('pagesTrack')) return;
      if (e.key === 'ArrowLeft') goToPage(currentPage - 1);
      if (e.key === 'ArrowRight') goToPage(currentPage + 1);
    });
  }

  function setupSling({ dockId, knobId, bandAId, bandBId, onTrigger }) {
    const dock = document.getElementById(dockId);
    const knob = document.getElementById(knobId);
    const bandA = document.getElementById(bandAId);
    const bandB = document.getElementById(bandBId);

    if (!dock || !knob || !bandA || !bandB) return;

    const MAX_PULL = 48;
    const TRIGGER_DIST = 26;
    const CENTER = 60;
    const ANCHOR_OFFSET = 22;

    let dragging = false;
    let moved = false;
    let startX = 0;
    let startY = 0;
    let x = 0;
    let y = 0;
    let vx = 0;
    let vy = 0;
    let raf = 0;

    const updateVisuals = () => {
      knob.style.transform = `translate3d(${x}px, ${y}px, 0)`;

      const dist = Math.hypot(x, y);
      knob.classList.toggle('is-armed', dragging && dist >= TRIGGER_DIST);

      const kx = CENTER + x;
      const ky = CENTER + y;

      if (dist > 1) {
        const nx = -y / dist;
        const ny = x / dist;
        bandA.setAttribute('x1', (CENTER + nx * ANCHOR_OFFSET).toFixed(1));
        bandA.setAttribute('y1', (CENTER + ny * ANCHOR_OFFSET).toFixed(1));
        bandA.setAttribute('x2', kx.toFixed(1));
        bandA.setAttribute('y2', ky.toFixed(1));

        bandB.setAttribute('x1', (CENTER - nx * ANCHOR_OFFSET).toFixed(1));
        bandB.setAttribute('y1', (CENTER - ny * ANCHOR_OFFSET).toFixed(1));
        bandB.setAttribute('x2', kx.toFixed(1));
        bandB.setAttribute('y2', ky.toFixed(1));
      } else {
        bandA.setAttribute('x1', CENTER);
        bandA.setAttribute('y1', CENTER);
        bandA.setAttribute('x2', CENTER);
        bandA.setAttribute('y2', CENTER);
        bandB.setAttribute('x1', CENTER);
        bandB.setAttribute('y1', CENTER);
        bandB.setAttribute('x2', CENTER);
        bandB.setAttribute('y2', CENTER);
      }
    };

    const springLoop = () => {
      raf = 0;
      if (dragging) return;

      const stiffness = 0.22;
      const damping = 0.72;

      vx = (vx - x * stiffness) * damping;
      vy = (vy - y * stiffness) * damping;
      x += vx;
      y += vy;

      if (Math.hypot(x, y) < 0.15 && Math.hypot(vx, vy) < 0.15) {
        x = 0;
        y = 0;
        vx = 0;
        vy = 0;
        updateVisuals();
        return;
      }

      updateVisuals();
      raf = requestAnimationFrame(springLoop);
    };

    if (!knob.dataset.slingBound) {
      knob.dataset.slingBound = '1';

      knob.addEventListener('pointerdown', (e) => {
        dragging = true;
        moved = false;
        startX = e.clientX - x;
        startY = e.clientY - y;
        vx = 0;
        vy = 0;
        try {
          knob.setPointerCapture(e.pointerId);
        } catch {}
      });

      knob.addEventListener('pointermove', (e) => {
        if (!dragging) return;
        const rawX = e.clientX - startX;
        const rawY = e.clientY - startY;
        const dist = Math.hypot(rawX, rawY);

        if (dist > 5) moved = true;

        if (dist > MAX_PULL) {
          const scale = MAX_PULL / dist;
          x = rawX * scale;
          y = rawY * scale;
        } else {
          x = rawX;
          y = rawY;
        }
        updateVisuals();
      });

      const release = (e) => {
        if (!dragging) return;
        dragging = false;
        try {
          if (knob.hasPointerCapture(e.pointerId)) {
            knob.releasePointerCapture(e.pointerId);
          }
        } catch {}

        const dist = Math.hypot(x, y);
        if (dist >= TRIGGER_DIST) {
          onTrigger();
        }

        knob.classList.remove('is-armed');
        if (!raf) raf = requestAnimationFrame(springLoop);
      };

      knob.addEventListener('pointerup', release);
      knob.addEventListener('pointercancel', release);

      knob.addEventListener('click', () => {
        if (moved) {
          moved = false;
          return;
        }
        onTrigger();
      });
    }

    updateVisuals();
  }

  setupSling({
    dockId: 'slingLeft',
    knobId: 'knobLeft',
    bandAId: 'bandLeftA',
    bandBId: 'bandLeftB',
    onTrigger: () => goToPage(currentPage - 1),
  });

  setupSling({
    dockId: 'slingRight',
    knobId: 'knobRight',
    bandAId: 'bandRightA',
    bandBId: 'bandRightB',
    onTrigger: () => goToPage(currentPage + 1),
  });

  goToPage(1);
}

initSlingButtons();