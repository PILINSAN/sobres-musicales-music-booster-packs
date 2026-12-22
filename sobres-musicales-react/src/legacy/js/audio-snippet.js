// Helper para asegurar que en celular solo se reproduzca un fragmento de cada canción
export function playAudioSnippet(audioEl, { start = 0, duration = 22 } = {}) {
  if (!audioEl) return () => {};
  const safeStart = Math.max(0, Number(start) || 0);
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
    if (audioEl.currentTime >= safeStart + safeDuration) {
      audioEl.pause();
      audioEl.currentTime = safeStart;
      stop();
    }
  };

  const seekAndPlay = () => {
    try {
      audioEl.currentTime = Math.min(safeStart, Math.max(0, (audioEl.duration || safeStart) - 1));
    } catch {
      // En algunos navegadores móviles hay que esperar metadata
    }
    audioEl.play().catch(() => {});
    audioEl.addEventListener('timeupdate', onTimeUpdate);
    timer = setTimeout(() => {
      audioEl.pause();
      stop();
    }, (safeDuration + 1.5) * 1000);
  };

  if (audioEl.readyState >= 1) {
    seekAndPlay();
  } else {
    audioEl.addEventListener('loadedmetadata', seekAndPlay, { once: true });
    audioEl.load();
  }

  return stop;
}
