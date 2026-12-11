import { useEffect, useRef } from 'react'
import { MobileTiltHint } from '../alerts/js'

const SCRIPTS_PROMISE_KEY = '__inicioLegacyModulesPromise'
const TOTAL_PAGES = 3

function loadLegacyModulesOnce() {
  if (window[SCRIPTS_PROMISE_KEY]) {
    return window[SCRIPTS_PROMISE_KEY]
  }

  window[SCRIPTS_PROMISE_KEY] = (async () => {
    if (!document.getElementById('neonGlyphsRuntimeScript')) {
      await new Promise((resolve, reject) => {
        const script = document.createElement('script')
        script.id = 'neonGlyphsRuntimeScript'
        script.src = '/src/legacy/js/neon-glyphs.js'
        script.async = false
        script.onload = () => resolve()
        script.onerror = reject
        document.head.appendChild(script)
      })
    }

    const [slingMod, namidaMod, dockMod, lenticularMod] = await Promise.all([
      import('/src/legacy/js/sling-buttons.js'),
      import('/src/legacy/js/music-namida.js'),
      import('/src/legacy/js/music-dock.js'),
      import('/src/legacy/js/lenticular.js'),
    ])

    return { slingMod, namidaMod, dockMod, lenticularMod }
  })().catch((err) => {
    window[SCRIPTS_PROMISE_KEY] = null
    throw err
  })

  return window[SCRIPTS_PROMISE_KEY]
}

function resetLegacyBindingFlags(root) {
  if (!root) return
  const selectors = [
    '#toggleMusicBarBtn',
    '#namidaDockBar',
    '#namidaPlaylist',
    '#playPauseBtn',
    '#seekBackBtn',
    '#seekFwdBtn',
    '#audioFile',
    '#slingLeft',
    '#slingRight',
    '#knobLeft',
    '#knobRight',
    '#stage',
  ]
  selectors.forEach((sel) => {
    const el = root.querySelector(sel)
    if (el) {
      delete el.dataset.bound
      delete el.dataset.namidaBound
      delete el.dataset.dockBound
      delete el.dataset.slingBound
      delete el.dataset.lenticularBound
    }
  })
}

export default function InicioView({ onOpenAlbum }) {
  const rootRef = useRef(null)
  const touchStartRef = useRef({ x: 0, y: 0, lockedHorizontal: false })
  const currentPageRef = useRef(1)
  const isSyncingRef = useRef(false)

  const applyPageToDom = (targetPage, emitEvent = false) => {
    const clamped = Math.max(0, Math.min(TOTAL_PAGES - 1, Number(targetPage)))
    if (Number.isNaN(clamped)) return

    currentPageRef.current = clamped

    const root = rootRef.current
    if (!root) return

    const track = root.querySelector('#pagesTrack')
    const slides = [...root.querySelectorAll('.page-slide')]

    if (track) {
      track.style.transition = 'transform 0.26s cubic-bezier(0.22, 1, 0.36, 1)'
      track.style.transform = `translate3d(-${clamped * 100}%, 0, 0)`
    }

    slides.forEach((slide, idx) => {
      const active = idx === clamped
      slide.classList.toggle('is-active', active)
      slide.setAttribute('aria-hidden', active ? 'false' : 'true')
    })

    const navItems = root.querySelectorAll(
      '#pageDots .page-dot, #pageDots button, [data-page-btn], [data-nav-page]'
    )
    navItems.forEach((el, idx) => {
      const rawPage = el.dataset.page ?? el.dataset.pageBtn ?? el.dataset.navPage
      const elPage = rawPage !== undefined && rawPage !== '' ? Number(rawPage) : idx
      const active = elPage === clamped
      el.classList.toggle('is-active', active)
      el.classList.toggle('active', active)
      el.setAttribute('aria-current', active ? 'true' : 'false')
    })

    if (emitEvent && !isSyncingRef.current) {
      isSyncingRef.current = true
      try {
        window.dispatchEvent(
          new CustomEvent('pagechange', { detail: { currentPage: clamped, page: clamped } })
        )
      } finally {
        requestAnimationFrame(() => {
          isSyncingRef.current = false
        })
      }
    }
  }

  useEffect(() => {
    let cancelled = false
    let reinitTimer = null
    let secondTimer = null
    currentPageRef.current = 1

    const root = rootRef.current
    if (!root) return

    const onPageChange = (e) => {
      if (isSyncingRef.current) return
      const next = e?.detail?.currentPage ?? e?.detail?.page
      if (typeof next === 'number' && !Number.isNaN(next)) {
        applyPageToDom(next, false)
      }
    }

    const onRootClick = (e) => {
      const target = e.target.closest(
        '#pageDots .page-dot, #pageDots button, [data-page], [data-page-btn], [data-nav-page]'
      )
      if (!target || !root.contains(target)) return

      const raw = target.dataset.page ?? target.dataset.pageBtn ?? target.dataset.navPage
      if (raw !== undefined && raw !== '' && !Number.isNaN(Number(raw))) {
        const pageNum = Number(raw)
        requestAnimationFrame(() => applyPageToDom(pageNum, true))
        return
      }

      const label = (target.textContent || '').trim().toLowerCase()
      if (label.includes('colección') || label.includes('coleccion')) {
        requestAnimationFrame(() => applyPageToDom(0, true))
      } else if (label.includes('inicio')) {
        requestAnimationFrame(() => applyPageToDom(1, true))
      } else if (label.includes('música') || label.includes('musica')) {
        requestAnimationFrame(() => applyPageToDom(2, true))
      }
    }

    window.addEventListener('pagechange', onPageChange)
    root.addEventListener('click', onRootClick)

    applyPageToDom(1, false)

    const mountInicio = async () => {
      try {
        const { slingMod, namidaMod, dockMod, lenticularMod } = await loadLegacyModulesOnce()
        if (cancelled) return

        resetLegacyBindingFlags(root)

        if (typeof window.__neonGlyphsResume === 'function') {
          try {
            window.__neonGlyphsResume()
          } catch {}
        }

        const runInits = () => {
          if (cancelled || !rootRef.current) return
          resetLegacyBindingFlags(rootRef.current)

          if (typeof slingMod.initSlingButtons === 'function') {
            try {
              slingMod.initSlingButtons()
            } catch {}
          }
          if (typeof namidaMod.initMusicNamida === 'function') {
            try {
              namidaMod.initMusicNamida()
            } catch {}
          }
          if (typeof dockMod.initMusicDock === 'function') {
            try {
              dockMod.initMusicDock()
            } catch {}
          }
          if (typeof lenticularMod.initLenticular === 'function') {
            try {
              lenticularMod.initLenticular()
            } catch {}
          }

          applyPageToDom(currentPageRef.current, false)
        }

        runInits()
        reinitTimer = setTimeout(runInits, 60)
        secondTimer = setTimeout(runInits, 220)
      } catch (err) {
        if (!cancelled) {
          console.error('Error cargando Inicio:', err)
        }
      }
    }

    mountInicio()

    return () => {
      cancelled = true
      window.removeEventListener('pagechange', onPageChange)
      root.removeEventListener('click', onRootClick)
      if (reinitTimer) clearTimeout(reinitTimer)
      if (secondTimer) clearTimeout(secondTimer)

      if (typeof window.__neonGlyphsCleanup === 'function') {
        try {
          window.__neonGlyphsCleanup()
        } catch {}
      }

      if (typeof window.__lenticularCleanup === 'function') {
        try {
          window.__lenticularCleanup()
        } catch {}
      }

      const mainAudio = root.querySelector('#audioPlayer') || document.getElementById('audioPlayer')
      if (mainAudio && typeof mainAudio.pause === 'function') {
        mainAudio.pause()
      }
    }
  }, [])

  const handleTouchStart = (e) => {
    const touch = e.touches?.[0]
    if (!touch) return
    touchStartRef.current = {
      x: touch.clientX,
      y: touch.clientY,
      lockedHorizontal: false,
    }
  }

  const handleTouchMove = (e) => {
    const touch = e.touches?.[0]
    if (!touch) return
    const dx = Math.abs(touch.clientX - touchStartRef.current.x)
    const dy = Math.abs(touch.clientY - touchStartRef.current.y)
    if (dx > 18 && dx > dy * 1.4) {
      touchStartRef.current.lockedHorizontal = true
    }
  }

  const handleTouchEnd = (e) => {
    const touch = e.changedTouches?.[0]
    if (!touch) return
    const dx = touch.clientX - touchStartRef.current.x
    const dy = touch.clientY - touchStartRef.current.y

    if (
      (touchStartRef.current.lockedHorizontal || Math.abs(dx) > 55) &&
      Math.abs(dx) > Math.abs(dy) * 1.35
    ) {
      const goingNext = dx < 0
      const nextPage = currentPageRef.current + (goingNext ? 1 : -1)
      applyPageToDom(nextPage, true)
    }

    touchStartRef.current.lockedHorizontal = false
  }

  return (
    <div
      className="inicio-section-page"
      ref={rootRef}
      style={{ backgroundColor: '#070911', minHeight: '100dvh', position: 'relative' }}
    >
      <div id="errBox"></div>

      <button
        type="button"
        onClick={onOpenAlbum}
        className="top-album-btn"
        id="topAlbumBtn"
        title="Ir al Álbum de Cartas"
        aria-label="Ir al Álbum de Cartas"
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <rect x="3" y="4" width="14" height="17" rx="2"></rect>
          <path d="M7 2h12a2 2 0 0 1 2 2v15"></path>
          <circle cx="10" cy="12.5" r="2.5"></circle>
        </svg>
        <span>Álbum</span>
      </button>

      <div className="app">
        <div id="bgLayer" className="neon-glyphs-container" aria-hidden="true">
          <canvas id="bgCanvas" className="neon-glyphs-canvas"></canvas>
        </div>

        <nav className="page-dots" id="pageDots" aria-label="Navegación de páginas"></nav>

        <main
          className="pages-viewport"
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
        >
          <div className="pages-track" id="pagesTrack">
            <section className="page-slide" data-page="0" data-label="Colección">
              <div className="page-shell">
                <header className="page-header">
                  <span className="page-tag">01 · COLECCIÓN</span>
                  <h1 id="leftTitle">Álbumes &amp; Arte</h1>
                  <p>Desliza hacia la derecha con el botón elástico para ir a Inicio o Música.</p>
                </header>
                <div className="page-grid" id="leftContent"></div>
              </div>
            </section>

            <section className="page-slide page-slide--stage" data-page="1" data-label="Inicio">
              <div id="stage"></div>
            </section>

            <section className="page-slide" data-page="2" data-label="Música">
              <div className="page-shell">
                <header className="page-header">
                  <span className="page-tag">03 · MÚSICA</span>
                  <h1 id="rightTitle">Música — The Strokes</h1>
                  <p>Selecciona una pista o carga un archivo local; en la barra inferior tienes el vinilo y la onda Namida.</p>
                </header>

                <div className="music-selector-card">
                  <div className="drawer-card-meta">PLAYLIST LOCAL · ASSETS/MUSIC</div>
                  <div className="music-track-title" id="namidaTrackTitle">Sin pista seleccionada</div>
                  <div className="music-track-sub" id="namidaStatusText">1 toque cambia de pista · Mantén ▸▸ para x2</div>
                  <div className="music-actions" id="namidaPlaylist"></div>
                  <div className="music-actions">
                    <label className="namida-btn" htmlFor="audioFile">◈ Elegir archivo</label>
                  </div>
                </div>

                <div className="page-grid" id="rightContent"></div>
              </div>
            </section>
          </div>
        </main>

        <MobileTiltHint text="Mueve el celular para cambiar" />

        <div className="sling-dock sling-dock--left" id="slingLeft" title="Arrastra para ir a la página anterior">
          <svg className="sling-svg" viewBox="0 0 120 120">
            <circle className="sling-ring" cx="60" cy="60" r="24"></circle>
            <line className="sling-band" id="bandLeftA" x1="60" y1="36" x2="60" y2="36"></line>
            <line className="sling-band" id="bandLeftB" x1="60" y1="84" x2="60" y2="84"></line>
          </svg>
          <button type="button" className="sling-knob" id="knobLeft" aria-label="Página anterior">←</button>
        </div>

        <div className="sling-dock sling-dock--right" id="slingRight" title="Arrastra para ir a la página siguiente">
          <svg className="sling-svg" viewBox="0 0 120 120">
            <circle className="sling-ring" cx="60" cy="60" r="24"></circle>
            <line className="sling-band" id="bandRightA" x1="60" y1="36" x2="60" y2="36"></line>
            <line className="sling-band" id="bandRightB" x1="60" y1="84" x2="60" y2="84"></line>
          </svg>
          <button type="button" className="sling-knob" id="knobRight" aria-label="Página siguiente">→</button>
        </div>

        <button
          type="button"
          className="music-drawer-toggle"
          id="toggleMusicBarBtn"
          aria-expanded="true"
          aria-label="Deslizar reproductor"
          title="Deslizar reproductor"
        >
          ♪
        </button>

        <div className="hud namida-dock-bar" id="namidaDockBar">
          <div className="dock-transport-group">
            <button type="button" className="dock-step-btn" id="seekBackBtn" aria-label="Pista anterior" title="1 toque: pista anterior">◂◂</button>
            <button type="button" id="playPauseBtn" aria-label="Reproducir o pausar" title="Reproducir / Pausar">▶</button>
            <button type="button" className="dock-step-btn" id="seekFwdBtn" aria-label="Siguiente pista o x2" title="1 toque: siguiente pista · Mantener: x2">▸▸</button>
          </div>

          <div className="dock-now-playing">
            <div className="mini-vinyl-wrap">
              <div className="vinyl-disc vinyl-disc--mini" id="vinylDisc">
                <div className="vinyl-label vinyl-label--mini">LP</div>
                <span className="vinyl-pin vinyl-pin--mini"></span>
              </div>
            </div>

            <div className="dock-info">
              <div className="dock-marquee" id="dockMarqueeBox">
                <div className="dock-marquee-track" id="dockMarqueeTrack">
                  <span className="dock-title" id="dockTrackTitle">The Strokes</span>
                  <span className="dock-title" id="dockTrackTitleDup" aria-hidden="true"></span>
                </div>
              </div>
              <div className="dock-sub" id="hudStatus">Inicio · ITI / TNA / CDM</div>
            </div>
          </div>

          <div className="dock-scrubber">
            <span className="dock-time" id="namidaElapsed">00:00</span>
            <div className="namida-bars namida-bars--dock" id="namidaBars" aria-label="Barra de progreso en líneas"></div>
            <span className="dock-time" id="namidaRemaining">-00:00</span>
          </div>

          <input type="file" id="audioFile" accept="audio/*" />
        </div>
      </div>

      <audio id="audioPlayer"></audio>
    </div>
  )
}