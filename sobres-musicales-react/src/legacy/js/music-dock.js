let activeDockCleanup = null;

export function destroyMusicDock() {
  if (typeof activeDockCleanup === 'function') {
    const fn = activeDockCleanup;
    activeDockCleanup = null;
    fn();
  }
}

export function initMusicDock() {
  destroyMusicDock();

  const audio = document.getElementById('audioPlayer');
  const dockEl = document.getElementById('dockTrackTitle');
  const dockDupEl = document.getElementById('dockTrackTitleDup');
  const marqueeBox = document.getElementById('dockMarqueeBox');
  const marqueeTrack = document.getElementById('dockMarqueeTrack');
  const dockBar = document.getElementById('namidaDockBar');
  const toggleBarBtn = document.getElementById('toggleMusicBarBtn');

  if (!audio && !toggleBarBtn && !dockBar) return () => {};

  const ac = new AbortController();
  const { signal } = ac;

  let barVisible = true;
  let marqueeTimer = null;

  const refreshMarquee = () => {
    if (!dockEl || !marqueeBox || !marqueeTrack) return;
    const text = dockEl.textContent || '';
    if (dockDupEl) dockDupEl.textContent = text;

    marqueeTrack.classList.remove('is-scrolling');
    const needsScroll = dockEl.scrollWidth > marqueeBox.clientWidth + 4;
    if (dockDupEl) {
      dockDupEl.style.display = needsScroll ? 'inline-block' : 'none';
    }
    if (needsScroll) {
      void marqueeTrack.offsetWidth;
      marqueeTrack.classList.add('is-scrolling');
    }
  };

  const applyDrawerState = () => {
    if (dockBar) {
      dockBar.classList.toggle('is-slid-out', !barVisible);
    }
    if (toggleBarBtn) {
      const isMobile = window.innerWidth <= 720;
      toggleBarBtn.disabled = false;
      toggleBarBtn.style.pointerEvents = 'auto';
      toggleBarBtn.setAttribute('aria-expanded', String(barVisible));
      toggleBarBtn.textContent = isMobile ? (barVisible ? '‹' : '›') : '♪';
      toggleBarBtn.style.borderColor = isMobile
        ? 'transparent'
        : barVisible
          ? 'rgba(255, 255, 255, 0.36)'
          : 'rgba(255, 255, 255, 0.65)';
    }
  };

  if (toggleBarBtn) {
    toggleBarBtn.addEventListener(
      'click',
      (e) => {
        e.preventDefault();
        barVisible = !barVisible;
        applyDrawerState();
        if (marqueeTimer) clearTimeout(marqueeTimer);
        marqueeTimer = setTimeout(refreshMarquee, 120);
      },
      { signal }
    );
  }

  window.addEventListener(
    'namida:titlechange',
    () => {
      refreshMarquee();
    },
    { signal }
  );

  window.addEventListener(
    'resize',
    () => {
      applyDrawerState();
      refreshMarquee();
    },
    { signal }
  );

  applyDrawerState();
  refreshMarquee();

  activeDockCleanup = () => {
    ac.abort();
    if (marqueeTimer) clearTimeout(marqueeTimer);
  };

  return activeDockCleanup;
}