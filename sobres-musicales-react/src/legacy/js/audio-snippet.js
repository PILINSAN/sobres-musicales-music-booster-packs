// Helper para reproducir la canción completa (sin cortar por fragmento)
export function playAudioSnippet(audioEl, { start = 0, duration = 22, fullTrack = true } = {}) {
  if (!audioEl) return () => {};
  const safeStart = fullTrack ? 0 : Math.max(0, Number(start) || 0);
  const safeDuration = Math.max(3, Number(duration) || 22);
  let timer = null;

  const stop = () => {
    if (timer) {
      clearTimeout(timer);
      timer = null;
    }
    audioEl.removeEventListener('timeupdate', onTimeUpdate);
    audioEl.removeEventListener('loadedmetadata', seekAndPlay);
  };

  const onTimeUpdate = () => {
    if (fullTrack) return;
    if (audioEl.currentTime >= safeStart + safeDuration) {
      audioEl.pause();
      audioEl.currentTime = safeStart;
      stop();
    }
  };

  const seekAndPlay = () => {
    try {
      if (safeStart > 0) {
        audioEl.currentTime = Math.min(safeStart, Math.max(0, (audioEl.duration || safeStart) - 1));
      } else {
        audioEl.currentTime = 0;
      }
    } catch {
      // En algunos navegadores móviles hay que esperar metadata
    }
    audioEl.play().catch(() => {});
    if (!fullTrack) {
      audioEl.addEventListener('timeupdate', onTimeUpdate);
      timer = setTimeout(() => {
        audioEl.pause();
        stop();
      }, (safeDuration + 1.5) * 1000);
    }
  };

  if (audioEl.readyState >= 1) {
    seekAndPlay();
  } else {
    audioEl.addEventListener('loadedmetadata', seekAndPlay, { once: true });
    audioEl.load();
  }

  return stop;
}
