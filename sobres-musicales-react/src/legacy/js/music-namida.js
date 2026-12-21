const PLAYLIST = [
  {
    title: 'Meet Me in the Bathroom',
    artist: 'The Strokes',
    file: '/assets/music/Meet Me in the Bathroom.mp3',
  },
  {
    title: 'Going to Babble On (Audio)',
    artist: 'The Strokes',
    file: '/assets/music/The Strokes - Going to Babble On (Audio).mp3',
  },
  {
    title: 'Selfless (Official Audio)',
    artist: 'The Strokes',
    file: '/assets/music/The Strokes - Selfless (Official Audio).mp3',
  },
  {
    title: 'Ayer Culie',
    artist: 'Ruloklk',
    file: '/assets/music/Ayer culie - Rulo Klk.mp3',
  },
  {
    title: 'Me Fui de Vacaciones',
    artist: 'Bad Bunny',
    file: '/assets/music/Me Fui de Vacaciones - Bad Bunny.mp3',
  },
];

const BAR_COUNT = 44;
const HOLD_THRESHOLD_MS = 230;

let activeCleanup = null;
let sharedAudioCtx = null;
let sharedAnalyser = null;
let sharedFreqData = null;
let connectedAudioEl = null;

function ensureSharedAnalyser(audioEl) {
  if (!audioEl) return null;
  if (connectedAudioEl === audioEl && sharedAnalyser && sharedFreqData) {
    if (sharedAudioCtx && sharedAudioCtx.state === 'suspended') {
      sharedAudioCtx.resume().catch(() => {});
    }
    return { analyser: sharedAnalyser, freqData: sharedFreqData };
  }

  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;

    if (!sharedAudioCtx) {
      sharedAudioCtx = new AudioContextClass();
    }
    if (sharedAudioCtx.state === 'suspended') {
      sharedAudioCtx.resume().catch(() => {});
    }

    if (connectedAudioEl !== audioEl) {
      const srcNode = sharedAudioCtx.createMediaElementSource(audioEl);
      sharedAnalyser = sharedAudioCtx.createAnalyser();
      sharedAnalyser.fftSize = 128;
      sharedAnalyser.smoothingTimeConstant = 0.78;
      srcNode.connect(sharedAnalyser);
      sharedAnalyser.connect(sharedAudioCtx.destination);
      sharedFreqData = new Uint8Array(sharedAnalyser.frequencyBinCount);
      connectedAudioEl = audioEl;
    }

    return { analyser: sharedAnalyser, freqData: sharedFreqData };
  } catch {
    return null;
  }
}

export function destroyMusicNamida() {
  if (typeof activeCleanup === 'function') {
    const fn = activeCleanup;
    activeCleanup = null;
    fn();
  }
}

export function initMusicNamida() {
  destroyMusicNamida();

  const barsContainer = document.getElementById('namidaBars');
  const elapsedEl = document.getElementById('namidaElapsed');
  const remainingEl = document.getElementById('namidaRemaining');
  const vinylDisc = document.getElementById('vinylDisc');
  const trackTitleEl = document.getElementById('namidaTrackTitle');
  const dockTitleEl = document.getElementById('dockTrackTitle');
  const statusTextEl = document.getElementById('namidaStatusText');
  const hudStatusEl = document.getElementById('hudStatus');
  const playlistEl = document.getElementById('namidaPlaylist');
  const audioFileInput = document.getElementById('audioFile');
  const audioPlayer = document.getElementById('audioPlayer');
  const playPauseBtn = document.getElementById('playPauseBtn');
  const seekBackBtn = document.getElementById('seekBackBtn');
  const seekFwdBtn = document.getElementById('seekFwdBtn');

  if (!audioPlayer) return () => {};

  const ac = new AbortController();
  const { signal } = ac;

  let bars = [];
  let baseHeights = [];
  let isScrubbing = false;
  let currentIdx = 0;

  let holdTimer = null;
  let isX2 = false;
  let ignoreNextClick = false;
  let meterRafId = 0;
  let localObjectUrl = null;

  const setStatus = (msg, isErr = false) => {
    if (statusTextEl) {
      statusTextEl.textContent = msg;
      statusTextEl.style.color = isErr ? '#f87171' : '#94a3b8';
    }
    if (hudStatusEl) {
      hudStatusEl.textContent = msg;
    }
  };

  const fmtTime = (sec) => {
    if (!Number.isFinite(sec) || sec < 0) return '00:00';
    const total = Math.floor(sec);
    const mins = Math.floor(total / 60);
    const secs = total % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const buildBars = () => {
    if (!barsContainer) return;
    barsContainer.innerHTML = '';
    bars = [];
    baseHeights = [];

    for (let i = 0; i < BAR_COUNT; i++) {
      const waveA = Math.sin(i * 0.34) * 0.22;
      const waveB = Math.cos(i * 0.15) * 0.18;
      const seed = ((i * 29) % 17) / 17;
      const pct = Math.max(24, Math.min(78, Math.round((0.42 + waveA + waveB + seed * 0.2) * 100)));

      baseHeights.push(pct);
      const bar = document.createElement('span');
      bar.className = 'namida-bar';
      bar.style.height = `${pct}%`;
      barsContainer.appendChild(bar);
      bars.push(bar);
    }
  };

  const getProgress = () => {
    const dur = audioPlayer.duration;
    const cur = audioPlayer.currentTime || 0;
    if (!Number.isFinite(dur) || dur <= 0) return 0;
    return Math.max(0, Math.min(1, cur / dur));
  };

  const renderWave = (progressRatio, hoverIndex = -1) => {
    const clamped = Math.max(0, Math.min(1, progressRatio || 0));
    const activeCount = Math.round(clamped * bars.length);
    const playing = Boolean(audioPlayer.getAttribute('src') && !audioPlayer.paused);
    const meter = playing ? ensureSharedAnalyser(audioPlayer) : null;

    if (meter && meter.analyser && meter.freqData) {
      meter.analyser.getByteFrequencyData(meter.freqData);
    }

    for (let i = 0; i < bars.length; i++) {
      const bar = bars[i];
      const base = baseHeights[i] || 35;
      let boost = 0;

      if (playing) {
        if (meter && meter.analyser && meter.freqData && meter.freqData.length > 0) {
          const binIdx = Math.min(
            meter.freqData.length - 1,
            Math.floor((i / bars.length) * meter.freqData.length)
          );
          boost = (meter.freqData[binIdx] / 255) * 58;
        } else {
          const t = performance.now() * 0.008;
          boost = (0.5 + 0.5 * Math.sin(t + i * 0.5)) * 28;
        }
      }

      const h = Math.max(18, Math.min(100, Math.round(base * 0.55 + boost)));
      bar.style.height = `${h}%`;
      bar.classList.toggle('is-played', i < activeCount);
      bar.classList.toggle('is-hover', hoverIndex >= 0 && Math.abs(i - hoverIndex) <= 1);
    }
  };

  const startWaveLoop = () => {
    if (meterRafId) return;
    const loop = () => {
      meterRafId = 0;
      renderWave(getProgress(), -1);
      if (!audioPlayer.paused && Boolean(audioPlayer.getAttribute('src'))) {
        meterRafId = requestAnimationFrame(loop);
      }
    };
    meterRafId = requestAnimationFrame(loop);
  };

  const setTitles = (text) => {
    if (trackTitleEl) trackTitleEl.textContent = text;
    if (dockTitleEl) dockTitleEl.textContent = text;
    window.dispatchEvent(new CustomEvent('namida:titlechange', { detail: { title: text } }));
  };

  const syncUI = () => {
    const hasSrc = Boolean(audioPlayer.getAttribute('src'));
    const dur = audioPlayer.duration;
    const cur = audioPlayer.currentTime || 0;
    const hasDur = Number.isFinite(dur) && dur > 0;

    if (elapsedEl) elapsedEl.textContent = fmtTime(cur);
    if (remainingEl) {
      remainingEl.textContent = hasDur ? `-${fmtTime(Math.max(0, dur - cur))}` : '-00:00';
    }

    renderWave(hasDur ? cur / dur : 0, -1);

    const playing = hasSrc && !audioPlayer.paused;
    if (vinylDisc) {
      vinylDisc.classList.toggle('is-playing', playing);
      vinylDisc.classList.toggle('is-fast', playing && isX2);
    }

    if (playPauseBtn) {
      playPauseBtn.disabled = false;
      playPauseBtn.textContent = playing ? '❚❚ Pausa' : '▶ Play';
    }
    if (seekBackBtn) seekBackBtn.disabled = false;
    if (seekFwdBtn) seekFwdBtn.disabled = false;

    if (playing) startWaveLoop();
  };

  const renderPlaylist = () => {
    if (!playlistEl) return;
    playlistEl.innerHTML = PLAYLIST.map(
      (item, idx) => `
        <button type="button" class="namida-btn ${idx === currentIdx ? 'is-armed' : ''}" data-idx="${idx}">
          ◈ ${item.title}
        </button>
      `
    ).join('');
  };

  const playTrack = (index, autoplay = true) => {
    if (!PLAYLIST.length) return;
    currentIdx = ((index % PLAYLIST.length) + PLAYLIST.length) % PLAYLIST.length;
    const track = PLAYLIST[currentIdx];

    isX2 = false;
    audioPlayer.playbackRate = 1;
    audioPlayer.volume = 1;
    audioPlayer.pause();
    audioPlayer.currentTime = 0;
    audioPlayer.src = encodeURI(track.file);
    audioPlayer.load();

    setTitles(`${track.title} — ${track.artist}`);
    renderPlaylist();
    setStatus(`Pista ${currentIdx + 1}/${PLAYLIST.length}: ${track.title}`);

    if (autoplay) {
      if (sharedAudioCtx && sharedAudioCtx.state === 'suspended') {
        sharedAudioCtx.resume().catch(() => {});
      }
      audioPlayer
        .play()
        .then(() => {
          setStatus(`Reproduciendo (${currentIdx + 1}/${PLAYLIST.length}): ${track.title}`);
          syncUI();
        })
        .catch(() => {
          setStatus(`Pista ${currentIdx + 1}/${PLAYLIST.length}: ${track.title} · Pulsa Play`);
          syncUI();
        });
    } else {
      syncUI();
    }
  };

  if (playlistEl) {
    playlistEl.addEventListener(
      'click',
      (e) => {
        const btn = e.target.closest('[data-idx]');
        if (!btn) return;
        playTrack(Number(btn.dataset.idx), true);
      },
      { signal }
    );
  }

  if (playPauseBtn) {
    playPauseBtn.disabled = false;
    playPauseBtn.addEventListener(
      'click',
      (e) => {
        e.preventDefault();
        if (sharedAudioCtx && sharedAudioCtx.state === 'suspended') {
          sharedAudioCtx.resume().catch(() => {});
        }

        if (!audioPlayer.getAttribute('src')) {
          playTrack(currentIdx, true);
          return;
        }

        if (audioPlayer.paused) {
          audioPlayer
            .play()
            .then(() => {
              setStatus(`Reproduciendo: ${PLAYLIST[currentIdx]?.title || ''}`);
              syncUI();
            })
            .catch((err) => {
              setStatus(`Error: ${err?.message || 'revisa el archivo'}`, true);
              syncUI();
            });
        } else {
          audioPlayer.pause();
          setStatus('En pausa');
          syncUI();
        }
      },
      { signal }
    );
  }

  const enableX2 = () => {
    if (!audioPlayer.getAttribute('src')) {
      playTrack(currentIdx, true);
    }
    if (sharedAudioCtx && sharedAudioCtx.state === 'suspended') {
      sharedAudioCtx.resume().catch(() => {});
    }
    isX2 = true;
    audioPlayer.playbackRate = 2;
    if (seekFwdBtn) seekFwdBtn.classList.add('is-holding');
    setStatus('Velocidad x2');
    audioPlayer.play().then(syncUI).catch(syncUI);
  };

  const disableX2 = () => {
    if (holdTimer) {
      clearTimeout(holdTimer);
      holdTimer = null;
    }
    if (seekFwdBtn) seekFwdBtn.classList.remove('is-holding');
    audioPlayer.playbackRate = 1;
    if (isX2) {
      isX2 = false;
      setStatus(`Velocidad 1x · ${PLAYLIST[currentIdx]?.title || ''}`);
    }
    syncUI();
  };

  if (seekFwdBtn) {
    seekFwdBtn.disabled = false;
    seekFwdBtn.addEventListener(
      'pointerdown',
      (e) => {
        e.preventDefault();
        if (holdTimer) clearTimeout(holdTimer);
        isX2 = false;
        ignoreNextClick = false;

        holdTimer = setTimeout(() => {
          ignoreNextClick = true;
          enableX2();
        }, HOLD_THRESHOLD_MS);
      },
      { signal }
    );

    seekFwdBtn.addEventListener(
      'pointerup',
      (e) => {
        e.preventDefault();
        const wasX2 = isX2;
        if (holdTimer) {
          clearTimeout(holdTimer);
          holdTimer = null;
        }
        disableX2();

        if (!wasX2) {
          ignoreNextClick = true;
          playTrack(currentIdx + 1, true);
        }
      },
      { signal }
    );

    seekFwdBtn.addEventListener('pointercancel', disableX2, { signal });

    seekFwdBtn.addEventListener(
      'click',
      (e) => {
        e.preventDefault();
        if (ignoreNextClick) {
          ignoreNextClick = false;
          return;
        }
        playTrack(currentIdx + 1, true);
      },
      { signal }
    );
  }

  if (seekBackBtn) {
    seekBackBtn.disabled = false;
    seekBackBtn.addEventListener(
      'click',
      (e) => {
        e.preventDefault();
        playTrack(currentIdx - 1, true);
      },
      { signal }
    );
  }

  const seekFromPointer = (clientX) => {
    if (!barsContainer || !Number.isFinite(audioPlayer.duration) || audioPlayer.duration <= 0) {
      return;
    }
    const rect = barsContainer.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    audioPlayer.currentTime = ratio * audioPlayer.duration;
    syncUI();
  };

  if (barsContainer) {
    barsContainer.addEventListener(
      'pointerdown',
      (e) => {
        isScrubbing = true;
        try {
          barsContainer.setPointerCapture(e.pointerId);
        } catch {}
        seekFromPointer(e.clientX);
      },
      { signal }
    );

    barsContainer.addEventListener(
      'pointermove',
      (e) => {
        const rect = barsContainer.getBoundingClientRect();
        const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
        const hoverIdx = bars.length
          ? Math.min(bars.length - 1, Math.floor(ratio * bars.length))
          : -1;

        const dur = audioPlayer.duration;
        const currentRatio =
          isScrubbing && Number.isFinite(dur) && dur > 0
            ? (seekFromPointer(e.clientX), ratio)
            : Number.isFinite(dur) && dur > 0
              ? (audioPlayer.currentTime || 0) / dur
              : 0;

        renderWave(currentRatio, hoverIdx);
      },
      { signal }
    );

    const stopScrub = (e) => {
      if (!isScrubbing) return;
      isScrubbing = false;
      try {
        if (barsContainer.hasPointerCapture(e.pointerId)) {
          barsContainer.releasePointerCapture(e.pointerId);
        }
      } catch {}
      syncUI();
    };

    barsContainer.addEventListener('pointerup', stopScrub, { signal });
    barsContainer.addEventListener('pointercancel', stopScrub, { signal });
    barsContainer.addEventListener(
      'pointerleave',
      () => {
        renderWave(getProgress(), -1);
      },
      { signal }
    );
  }

  if (audioFileInput) {
    audioFileInput.addEventListener(
      'change',
      (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        if (localObjectUrl) {
          URL.revokeObjectURL(localObjectUrl);
        }
        localObjectUrl = URL.createObjectURL(file);
        isX2 = false;
        audioPlayer.playbackRate = 1;
        audioPlayer.src = localObjectUrl;
        setTitles(file.name.replace(/\.[^/.]+$/, ''));
        setStatus('Archivo local cargado');
        audioPlayer.play().then(syncUI).catch(syncUI);
        syncUI();
      },
      { signal }
    );
  }

  ['timeupdate', 'loadedmetadata', 'play', 'pause', 'ended'].forEach((ev) => {
    audioPlayer.addEventListener(ev, syncUI, { signal });
  });

  audioPlayer.addEventListener(
    'error',
    () => {
      const failedPath = decodeURIComponent(audioPlayer.currentSrc || audioPlayer.src || '');
      setStatus(`Error de archivo: ${failedPath}`, true);
      if (vinylDisc) vinylDisc.classList.remove('is-playing', 'is-fast');
      syncUI();
    },
    { signal }
  );

  buildBars();
  renderPlaylist();
  playTrack(0, false);

  activeCleanup = () => {
    ac.abort();
    if (holdTimer) clearTimeout(holdTimer);
    if (meterRafId) cancelAnimationFrame(meterRafId);
    if (localObjectUrl) {
      URL.revokeObjectURL(localObjectUrl);
      localObjectUrl = null;
    }
  };

  return activeCleanup;
}
