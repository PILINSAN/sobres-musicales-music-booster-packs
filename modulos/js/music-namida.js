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

function bindFreshButton(id) {
  const current = document.getElementById(id);
  if (!current || !current.parentNode) return current;
  const clone = current.cloneNode(true);
  clone.disabled = false;
  clone.dataset.bound = '1';
  current.parentNode.replaceChild(clone, current);
  return clone;
}

const playPauseBtn = bindFreshButton('playPauseBtn');
const seekBackBtn = bindFreshButton('seekBackBtn');
const seekFwdBtn = bindFreshButton('seekFwdBtn');

const PLAYLIST = [
  {
    title: 'Meet Me in the Bathroom',
    artist: 'The Strokes',
    file: './assets/music/Meet Me in the Bathroom.mp3'
  },
  {
    title: 'Going to Babble On (Audio)',
    artist: 'The Strokes',
    file: './assets/music/The Strokes - Going to Babble On (Audio).mp3'
  },
  {
    title: 'Selfless (Official Audio)',
    artist: 'The Strokes',
    file: './assets/music/The Strokes - Selfless (Official Audio).mp3'
  }
];

const BAR_COUNT = 44;
const HOLD_THRESHOLD_MS = 230;

let bars = [];
let baseHeights = [];
let isScrubbing = false;
let currentIdx = 0;

let holdTimer = null;
let isX2 = false;
let ignoreNextClick = false;

let audioCtx = null;
let analyser = null;
let freqData = null;
let analyserReady = false;
let meterRafId = 0;

function setStatus(msg, isErr = false) {
  if (statusTextEl) {
    statusTextEl.textContent = msg;
    statusTextEl.style.color = isErr ? '#f87171' : '#94a3b8';
  }
  if (hudStatusEl) {
    hudStatusEl.textContent = msg;
  }
}

function fmtTime(sec) {
  if (!Number.isFinite(sec) || sec < 0) return '00:00';
  const total = Math.floor(sec);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function buildBars() {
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
}

function initAnalyser() {
  if (!audioPlayer || analyserReady) return;
  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    if (!audioCtx) audioCtx = new AudioContextClass();
    if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});

    const srcNode = audioCtx.createMediaElementSource(audioPlayer);
    analyser = audioCtx.createAnalyser();
    analyser.fftSize = 128;
    analyser.smoothingTimeConstant = 0.78;

    srcNode.connect(analyser);
    analyser.connect(audioCtx.destination);
    freqData = new Uint8Array(analyser.frequencyBinCount);
    analyserReady = true;
  } catch {
    // Fallback suave
  }
}

function getProgress() {
  if (!audioPlayer) return 0;
  const dur = audioPlayer.duration;
  const cur = audioPlayer.currentTime || 0;
  if (!Number.isFinite(dur) || dur <= 0) return 0;
  return Math.max(0, Math.min(1, cur / dur));
}

function renderWave(progressRatio, hoverIndex = -1) {
  const clamped = Math.max(0, Math.min(1, progressRatio || 0));
  const activeCount = Math.round(clamped * bars.length);
  const playing = Boolean(audioPlayer && audioPlayer.getAttribute('src') && !audioPlayer.paused);

  if (playing && analyser && freqData) {
    analyser.getByteFrequencyData(freqData);
  }

  for (let i = 0; i < bars.length; i++) {
    const bar = bars[i];
    const base = baseHeights[i] || 35;
    let boost = 0;

    if (playing) {
      if (analyser && freqData && freqData.length > 0) {
        const binIdx = Math.min(freqData.length - 1, Math.floor((i / bars.length) * freqData.length));
        boost = (freqData[binIdx] / 255) * 58;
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
}

function startWaveLoop() {
  if (meterRafId) return;
  const loop = () => {
    meterRafId = 0;
    renderWave(getProgress(), -1);
    if (audioPlayer && !audioPlayer.paused && Boolean(audioPlayer.getAttribute('src'))) {
      meterRafId = requestAnimationFrame(loop);
    }
  };
  meterRafId = requestAnimationFrame(loop);
}

function setTitles(text) {
  if (trackTitleEl) trackTitleEl.textContent = text;
  if (dockTitleEl) dockTitleEl.textContent = text;
}

function syncUI() {
  if (!audioPlayer) return;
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
}

function renderPlaylist() {
  if (!playlistEl) return;
  playlistEl.innerHTML = PLAYLIST.map(
    (item, idx) => `
      <button type="button" class="namida-btn ${idx === currentIdx ? 'is-armed' : ''}" data-idx="${idx}">
        ◈ ${item.title}
      </button>
    `
  ).join('');
}

function playTrack(index, autoplay = true) {
  if (!audioPlayer || !PLAYLIST.length) return;
  currentIdx = ((index % PLAYLIST.length) + PLAYLIST.length) % PLAYLIST.length;
  const track = PLAYLIST[currentIdx];

  isX2 = false;
  audioPlayer.playbackRate = 1;
  audioPlayer.pause();
  audioPlayer.currentTime = 0;
  audioPlayer.src = encodeURI(track.file);
  audioPlayer.load();

  setTitles(`${track.title} — ${track.artist}`);
  renderPlaylist();
  setStatus(`Pista ${currentIdx + 1}/${PLAYLIST.length}: ${track.title}`);

  if (autoplay) {
    initAnalyser();
    audioPlayer.play().then(() => {
      setStatus(`Reproduciendo (${currentIdx + 1}/${PLAYLIST.length}): ${track.title}`);
      syncUI();
    }).catch(() => {
      setStatus(`Pista ${currentIdx + 1}/${PLAYLIST.length}: ${track.title} · Pulsa Play`);
      syncUI();
    });
  } else {
    syncUI();
  }
}

if (playlistEl) {
  playlistEl.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-idx]');
    if (!btn) return;
    playTrack(Number(btn.dataset.idx), true);
  });
}

if (playPauseBtn && audioPlayer) {
  playPauseBtn.addEventListener('click', (e) => {
    e.preventDefault();
    initAnalyser();

    if (!audioPlayer.getAttribute('src')) {
      playTrack(currentIdx, true);
      return;
    }

    if (audioPlayer.paused) {
      audioPlayer.play().then(() => {
        setStatus(`Reproduciendo: ${PLAYLIST[currentIdx]?.title || ''}`);
        syncUI();
      }).catch((err) => {
        setStatus(`Error: ${err?.message || 'revisa el archivo'}`, true);
        syncUI();
      });
    } else {
      audioPlayer.pause();
      setStatus('En pausa');
      syncUI();
    }
  });
}

function enableX2() {
  if (!audioPlayer) return;
  if (!audioPlayer.getAttribute('src')) {
    playTrack(currentIdx, true);
  }
  isX2 = true;
  audioPlayer.playbackRate = 2;
  if (seekFwdBtn) seekFwdBtn.classList.add('is-holding');
  setStatus('Velocidad x2');
  audioPlayer.play().then(syncUI).catch(syncUI);
}

function disableX2() {
  clearTimeout(holdTimer);
  holdTimer = null;
  if (seekFwdBtn) seekFwdBtn.classList.remove('is-holding');
  if (audioPlayer) {
    audioPlayer.playbackRate = 1;
  }
  if (isX2) {
    isX2 = false;
    setStatus(`Velocidad 1x · ${PLAYLIST[currentIdx]?.title || ''}`);
  }
  syncUI();
}

if (seekFwdBtn) {
  seekFwdBtn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    clearTimeout(holdTimer);
    isX2 = false;
    ignoreNextClick = false;

    holdTimer = setTimeout(() => {
      ignoreNextClick = true;
      enableX2();
    }, HOLD_THRESHOLD_MS);
  });

  seekFwdBtn.addEventListener('pointerup', (e) => {
    e.preventDefault();
    const wasX2 = isX2;
    clearTimeout(holdTimer);
    holdTimer = null;
    disableX2();

    if (!wasX2) {
      ignoreNextClick = true;
      playTrack(currentIdx + 1, true);
    }
  });

  seekFwdBtn.addEventListener('pointercancel', disableX2);

  seekFwdBtn.addEventListener('click', (e) => {
    e.preventDefault();
    if (ignoreNextClick) {
      ignoreNextClick = false;
      return;
    }
    playTrack(currentIdx + 1, true);
  });
}

if (seekBackBtn) {
  seekBackBtn.addEventListener('click', (e) => {
    e.preventDefault();
    playTrack(currentIdx - 1, true);
  });
}

function seekFromPointer(clientX) {
  if (!barsContainer || !audioPlayer || !Number.isFinite(audioPlayer.duration) || audioPlayer.duration <= 0) {
    return;
  }
  const rect = barsContainer.getBoundingClientRect();
  const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
  audioPlayer.currentTime = ratio * audioPlayer.duration;
  syncUI();
}

if (barsContainer) {
  barsContainer.addEventListener('pointerdown', (e) => {
    isScrubbing = true;
    barsContainer.setPointerCapture(e.pointerId);
    seekFromPointer(e.clientX);
  });

  barsContainer.addEventListener('pointermove', (e) => {
    const rect = barsContainer.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const hoverIdx = Math.min(bars.length - 1, Math.floor(ratio * bars.length));

    const dur = audioPlayer?.duration;
    const currentRatio =
      isScrubbing && Number.isFinite(dur) && dur > 0
        ? (seekFromPointer(e.clientX), ratio)
        : Number.isFinite(dur) && dur > 0
          ? (audioPlayer.currentTime || 0) / dur
          : 0;

    renderWave(currentRatio, hoverIdx);
  });

  const stopScrub = (e) => {
    if (!isScrubbing) return;
    isScrubbing = false;
    if (barsContainer.hasPointerCapture(e.pointerId)) {
      barsContainer.releasePointerCapture(e.pointerId);
    }
    syncUI();
  };

  barsContainer.addEventListener('pointerup', stopScrub);
  barsContainer.addEventListener('pointercancel', stopScrub);
  barsContainer.addEventListener('pointerleave', () => {
    renderWave(getProgress(), -1);
  });
}

if (audioFileInput && audioPlayer) {
  audioFileInput.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    initAnalyser();
    isX2 = false;
    audioPlayer.playbackRate = 1;
    audioPlayer.src = URL.createObjectURL(file);
    setTitles(file.name.replace(/\.[^/.]+$/, ''));
    setStatus('Archivo local cargado');
    audioPlayer.play().then(syncUI).catch(syncUI);
    syncUI();
  });
}

if (audioPlayer) {
  ['timeupdate', 'loadedmetadata', 'play', 'pause', 'ended'].forEach((ev) => {
    audioPlayer.addEventListener(ev, syncUI);
  });

  audioPlayer.addEventListener('error', () => {
    const failedPath = decodeURIComponent(audioPlayer.currentSrc || audioPlayer.src || '');
    setStatus(`Error de archivo: ${failedPath}`, true);
    if (vinylDisc) vinylDisc.classList.remove('is-playing', 'is-fast');
    syncUI();
  });
}

buildBars();
renderPlaylist();
playTrack(0, false);