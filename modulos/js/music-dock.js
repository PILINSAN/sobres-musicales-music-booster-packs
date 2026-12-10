const TRACKS = [
  { title: 'Meet Me in the Bathroom', file: './assets/music/Meet Me in the Bathroom.mp3' },
  { title: 'Going to Babble On (Audio)', file: './assets/music/The Strokes - Going to Babble On (Audio).mp3' },
  { title: 'Selfless (Official Audio)', file: './assets/music/The Strokes - Selfless (Official Audio).mp3' }
];

const BAR_COUNT = 44;
const HOLD_MS = 230;

function initMusicDock() {
  const fwd = document.getElementById('seekFwdBtn');
  const back = document.getElementById('seekBackBtn');
  const playBtn = document.getElementById('playPauseBtn');
  const audio = document.getElementById('audioPlayer');
  const titleEl = document.getElementById('namidaTrackTitle');
  const dockEl = document.getElementById('dockTrackTitle');
  const dockDupEl = document.getElementById('dockTrackTitleDup');
  const marqueeBox = document.getElementById('dockMarqueeBox');
  const marqueeTrack = document.getElementById('dockMarqueeTrack');
  const statusEl = document.getElementById('namidaStatusText');
  const hudEl = document.getElementById('hudStatus');
  const disc = document.getElementById('vinylDisc');
  const playlistContainer = document.getElementById('namidaPlaylist');

  const dockBar = document.getElementById('namidaDockBar');
  const toggleBarBtn = document.getElementById('toggleMusicBarBtn');

  const barsBox = document.getElementById('namidaBars');
  const elapsedEl = document.getElementById('namidaElapsed');
  const remainingEl = document.getElementById('namidaRemaining');

  if (!audio) return;

  let barEls = [];
  let baseHeights = [];
  let smoothHeights = [];
  let isScrubbing = false;

  let idx = 0;
  let holdTimer = null;
  let isHoldingX2 = false;
  let skipClickOnce = false;

  let audioCtx = null;
  let analyser = null;
  let freqBins = null;
  let analyserBound = false;
  let rafId = 0;

  let barVisible = true;
  const applyDrawerState = () => {
    if (!dockBar) return;
    dockBar.classList.toggle('is-slid-out', !barVisible);
    if (toggleBarBtn) {
      toggleBarBtn.setAttribute('aria-expanded', String(barVisible));
      toggleBarBtn.style.borderColor = barVisible
        ? 'rgba(255, 255, 255, 0.36)'
        : 'rgba(255, 255, 255, 0.65)';
    }
  };

  if (toggleBarBtn) {
    toggleBarBtn.addEventListener('click', () => {
      barVisible = !barVisible;
      applyDrawerState();
      setTimeout(refreshMarquee, 120);
    });
  }
  applyDrawerState();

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

  const setIconOnly = () => {
    if (!playBtn) return;
    const playing = !audio.paused && Boolean(audio.getAttribute('src'));
    playBtn.textContent = playing ? '❚❚' : '▶';
  };

  const fmt = (sec) => {
    if (!Number.isFinite(sec) || sec < 0) return '00:00';
    const total = Math.floor(sec);
    const m = Math.floor(total / 60);
    const s = total % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const ensureBars = () => {
    if (!barsBox) return;
    if (barEls.length === BAR_COUNT && barsBox.children.length === BAR_COUNT) return;

    barsBox.innerHTML = '';
    barEls = [];
    baseHeights = [];
    smoothHeights = [];

    for (let i = 0; i < BAR_COUNT; i++) {
      const wave = Math.sin(i * 0.34) * 0.18 + Math.cos(i * 0.16) * 0.12;
      const pct = Math.max(22, Math.min(64, Math.round((0.36 + wave) * 100)));
      baseHeights.push(pct);
      smoothHeights.push(pct);

      const b = document.createElement('span');
      b.className = 'namida-bar';
      b.style.flex = '1 1 0';
      b.style.minWidth = '2px';
      b.style.transition = 'none';
      b.style.height = `${pct}%`;
      barsBox.appendChild(b);
      barEls.push(b);
    }
  };

  const connectAnalyser = () => {
    if (analyserBound || !audio) return;
    try {
      const AudioContextCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextCtor) return;
      if (!audioCtx) audioCtx = new AudioContextCtor();
      if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});

      const sourceNode = audioCtx.createMediaElementSource(audio);
      analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.86;

      sourceNode.connect(analyser);
      analyser.connect(audioCtx.destination);
      freqBins = new Uint8Array(analyser.frequencyBinCount);
      analyserBound = true;
    } catch {
      // Respaldo suave si el navegador restringe el contexto
    }
  };

  const getSongRatio = () => {
    const dur = audio.duration;
    const cur = audio.currentTime || 0;
    if (!Number.isFinite(dur) || dur <= 0) return 0;
    return Math.max(0, Math.min(1, cur / dur));
  };

  const paintBars = (ratio, hoverIdx = -1) => {
    ensureBars();
    if (!barEls.length) return;

    const clamped = Math.max(0, Math.min(1, ratio || 0));
    const activeCount = Math.round(clamped * barEls.length);
    const isPlaying = !audio.paused && Boolean(audio.getAttribute('src'));

    if (isPlaying && analyser && freqBins) {
      analyser.getByteFrequencyData(freqBins);
    }

    for (let i = 0; i < barEls.length; i++) {
      const bar = barEls[i];
      const base = baseHeights[i] || 32;
      let target = base;

      if (isPlaying) {
        if (analyser && freqBins && freqBins.length > 0) {
          const binIdx = Math.min(
            freqBins.length - 1,
            Math.floor((i / barEls.length) * (freqBins.length * 0.65))
          );
          const amp = freqBins[binIdx] / 255;
          target = base * 0.55 + amp * 52;
        } else {
          const t = performance.now() * 0.004;
          target = base * 0.65 + (0.5 + 0.5 * Math.sin(t + i * 0.35)) * 22;
        }
      }

      const prevSmooth = smoothHeights[i] ?? base;
      const factor = isPlaying ? 0.22 : 0.16;
      const nextSmooth = prevSmooth + (target - prevSmooth) * factor;
      smoothHeights[i] = nextSmooth;

      const heightPct = Math.max(18, Math.min(96, Math.round(nextSmooth)));
      bar.style.height = `${heightPct}%`;
      bar.classList.toggle('is-played', i < activeCount);
      bar.classList.toggle('is-hover', hoverIdx >= 0 && Math.abs(i - hoverIdx) <= 1);
    }
  };

  const startMeter = () => {
    if (rafId) return;
    const loop = () => {
      rafId = 0;
      const dur = audio.duration;
      const cur = audio.currentTime || 0;
      const hasDur = Number.isFinite(dur) && dur > 0;

      if (elapsedEl) elapsedEl.textContent = fmt(cur);
      if (remainingEl) {
        remainingEl.textContent = hasDur ? `-${fmt(Math.max(0, dur - cur))}` : '-00:00';
      }
      if (!isScrubbing) {
        paintBars(hasDur ? cur / dur : 0, -1);
      }
      setIconOnly();

      if (!audio.paused && Boolean(audio.getAttribute('src'))) {
        rafId = requestAnimationFrame(loop);
      }
    };
    rafId = requestAnimationFrame(loop);
  };

  const setMsg = (msg) => {
    if (statusEl) statusEl.textContent = msg;
    if (hudEl) hudEl.textContent = msg;
  };

  const setSongTitle = () => {
    const current = TRACKS[idx];
    const full = `${current.title} — The Strokes`;
    if (titleEl) titleEl.textContent = full;
    if (dockEl) dockEl.textContent = full;
    refreshMarquee();
  };

  const syncPlayState = () => {
    const playing = !audio.paused && Boolean(audio.getAttribute('src'));
    const dur = audio.duration;
    const cur = audio.currentTime || 0;
    const hasDur = Number.isFinite(dur) && dur > 0;

    if (elapsedEl) elapsedEl.textContent = fmt(cur);
    if (remainingEl) {
      remainingEl.textContent = hasDur ? `-${fmt(Math.max(0, dur - cur))}` : '-00:00';
    }
    if (!isScrubbing) {
      paintBars(hasDur ? cur / dur : 0, -1);
    }

    if (playBtn) {
      playBtn.disabled = false;
      setIconOnly();
    }
    if (disc) {
      disc.classList.toggle('is-playing', playing);
      disc.classList.toggle('is-fast', playing && isHoldingX2);
    }
    if (playing) {
      startMeter();
    }
  };

  if (playBtn) {
    const observer = new MutationObserver(() => {
      const desired = !audio.paused && Boolean(audio.getAttribute('src')) ? '❚❚' : '▶';
      if (playBtn.textContent !== desired) {
        playBtn.textContent = desired;
      }
    });
    observer.observe(playBtn, { childList: true, characterData: true, subtree: true });
  }

  const loadTrack = (targetIndex, autoplay = false) => {
    idx = ((targetIndex % TRACKS.length) + TRACKS.length) % TRACKS.length;
    const item = TRACKS[idx];
    isHoldingX2 = false;
    audio.playbackRate = 1;
    if (fwd) fwd.classList.remove('is-holding');

    audio.pause();
    audio.currentTime = 0;
    audio.src = encodeURI(item.file);
    audio.load();
    setSongTitle();
    setMsg(`Pista ${idx + 1}/${TRACKS.length}: ${item.title}`);

    if (autoplay) {
      connectAnalyser();
      audio.play().then(syncPlayState).catch(syncPlayState);
    } else {
      syncPlayState();
    }
  };

  if (playlistContainer) {
    playlistContainer.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-idx], [data-track-idx], [data-i]');
      if (!btn) return;
      const raw = btn.dataset.idx ?? btn.dataset.trackIdx ?? btn.dataset.i;
      const parsed = Number(raw);
      if (Number.isFinite(parsed)) {
        loadTrack(parsed, true);
      }
    });
  }

  if (playBtn) {
    playBtn.disabled = false;
    setIconOnly();
    playBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopImmediatePropagation();
      connectAnalyser();

      if (!audio.getAttribute('src')) {
        loadTrack(idx, true);
        return;
      }

      if (audio.paused) {
        audio.play().then(() => {
          setMsg(`Reproduciendo: ${TRACKS[idx].title}`);
          syncPlayState();
        }).catch((err) => {
          setMsg(`Error al reproducir: ${err?.message || 'revisa el archivo'}`);
          syncPlayState();
        });
      } else {
        audio.pause();
        setMsg('En pausa');
        syncPlayState();
      }
    }, true);
  }

  if (fwd) {
    fwd.disabled = false;
    fwd.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      clearTimeout(holdTimer);
      isHoldingX2 = false;
      skipClickOnce = false;

      holdTimer = setTimeout(() => {
        skipClickOnce = true;
        isHoldingX2 = true;
        connectAnalyser();
        if (!audio.getAttribute('src')) {
          loadTrack(idx, true);
        }
        audio.playbackRate = 2;
        fwd.classList.add('is-holding');
        setMsg('Velocidad x2');
        audio.play().then(syncPlayState).catch(syncPlayState);
      }, HOLD_MS);
    });

    const releaseFwd = () => {
      const wasX2 = isHoldingX2;
      clearTimeout(holdTimer);
      holdTimer = null;
      isHoldingX2 = false;
      audio.playbackRate = 1;
      fwd.classList.remove('is-holding');

      if (wasX2) {
        setMsg(`Velocidad 1x · ${TRACKS[idx].title}`);
        syncPlayState();
      } else {
        skipClickOnce = true;
        loadTrack(idx + 1, true);
      }
    };

    fwd.addEventListener('pointerup', releaseFwd);
    fwd.addEventListener('pointercancel', releaseFwd);

    fwd.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopImmediatePropagation();
      if (skipClickOnce) {
        skipClickOnce = false;
        return;
      }
      loadTrack(idx + 1, true);
    }, true);
  }

  if (back) {
    back.disabled = false;
    back.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopImmediatePropagation();
      loadTrack(idx - 1, true);
    }, true);
  }

  if (barsBox) {
    const seekAtClientX = (clientX) => {
      const dur = audio.duration;
      if (!Number.isFinite(dur) || dur <= 0) return 0;
      const rect = barsBox.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      audio.currentTime = ratio * dur;
      return ratio;
    };

    barsBox.addEventListener('pointerdown', (e) => {
      isScrubbing = true;
      barsBox.setPointerCapture(e.pointerId);
      const ratio = seekAtClientX(e.clientX);
      paintBars(ratio, -1);
      syncPlayState();
    });

    barsBox.addEventListener('pointermove', (e) => {
      const rect = barsBox.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      const hoverIdx = barEls.length ? Math.min(barEls.length - 1, Math.floor(ratio * barEls.length)) : -1;
      const activeRatio = isScrubbing ? seekAtClientX(e.clientX) : getSongRatio();
      paintBars(activeRatio, hoverIdx);
    });

    const endScrub = (e) => {
      if (!isScrubbing) return;
      isScrubbing = false;
      if (barsBox.hasPointerCapture(e.pointerId)) {
        barsBox.releasePointerCapture(e.pointerId);
      }
      syncPlayState();
    };

    barsBox.addEventListener('pointerup', endScrub);
    barsBox.addEventListener('pointercancel', endScrub);
    barsBox.addEventListener('pointerleave', () => {
      paintBars(getSongRatio(), -1);
    });
  }

  ['timeupdate', 'loadedmetadata', 'play', 'pause', 'ended'].forEach((ev) => {
    audio.addEventListener(ev, syncPlayState);
  });

  window.addEventListener('resize', refreshMarquee);

  ensureBars();
  loadTrack(0, false);
  syncPlayState();
}

if (document.readyState === 'loading') {
  window.addEventListener('DOMContentLoaded', initMusicDock);
} else {
  initMusicDock();
}