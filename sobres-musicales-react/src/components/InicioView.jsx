import { useEffect, useRef, useState } from 'react'
import { MobileTiltHint } from '../alerts/js'
import { initNeonGlyphs } from '../legacy/js/neon-glyphs.js'
import * as slingMod from '../legacy/js/sling-buttons.js'
import * as namidaMod from '../legacy/js/music-namida.js'
import * as dockMod from '../legacy/js/music-dock.js'
import * as lenticularMod from '../legacy/js/lenticular.js'

const TOTAL_PAGES = 3
const HOLO_STORAGE_KEY = 'holo_custom_images_v1'
const SLOT_LABELS = ['Foto 1 · Izquierda', 'Foto 2 · Centro', 'Foto 3 · Derecha']

function loadSavedHoloPhotos() {
  try {
    const raw = localStorage.getItem(HOLO_STORAGE_KEY)
    if (!raw) return [null, null, null]
    const parsed = JSON.parse(raw)
    if (Array.isArray(parsed) && parsed.length === 3) {
      return parsed.map((v) => (typeof v === 'string' && v.trim() ? v : null))
    }
  } catch {
    // Ignorar
  }
  return [null, null, null]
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
  const uploaderRef = useRef(null)
  const touchStartRef = useRef({ x: 0, y: 0, active: false, lockedHorizontal: false })
  const currentPageRef = useRef(1)
  const isSyncingRef = useRef(false)
  const lastPageSwitchRef = useRef(0)

  const [holoPhotos, setHoloPhotos] = useState(() => loadSavedHoloPhotos())
  const [photoAlert, setPhotoAlert] = useState('')
  const filledCount = holoPhotos.filter(Boolean).length
  const isHoloReady = filledCount === 3

  const syncPhotosToLenticular = (nextPhotos) => {
    try {
      localStorage.setItem(HOLO_STORAGE_KEY, JSON.stringify(nextPhotos))
    } catch {
      // Si el almacenamiento está lleno igual lo mandamos en memoria
    }
    window.dispatchEvent(
      new CustomEvent('lenticular:set-images', {
        detail: { images: nextPhotos },
      })
    )
  }

  const handleSlotFileChange = (slotIdx, e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return

    if (!file.type.startsWith('image/')) {
      setPhotoAlert('Solo puedes subir archivos de imagen (JPG, PNG, WEBP).')
      return
    }

    const reader = new FileReader()
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : null
      if (!dataUrl) return

      setHoloPhotos((prev) => {
        const next = [...prev]
        next[slotIdx] = dataUrl
        const count = next.filter(Boolean).length
        setPhotoAlert(
          count === 3
            ? '¡Listo! Ya tienes las 3 fotos exactas. El holograma está activo en Inicio.'
            : `Te falta${3 - count === 1 ? '' : 'n'} ${3 - count} foto${3 - count === 1 ? '' : 's'} para activar el holograma.`
        )
        syncPhotosToLenticular(next)
        return next
      })
    }
    reader.onerror = () => {
      setPhotoAlert('No se pudo leer la imagen. Intenta con otra.')
    }
    reader.readAsDataURL(file)
  }

  const handleRemoveSlot = (slotIdx) => {
    setHoloPhotos((prev) => {
      const next = [...prev]
      next[slotIdx] = null
      setPhotoAlert('Debes tener exactamente 3 fotos para que el holograma funcione.')
      syncPhotosToLenticular(next)
      return next
    })
  }

  const handleClearAllPhotos = () => {
    const empty = [null, null, null]
    setHoloPhotos(empty)
    setPhotoAlert('Holograma vaciado. Sube 3 fotos exactas para activarlo.')
    syncPhotosToLenticular(empty)
  }

  const goToPhotoUploader = () => {
    const root = rootRef.current
    if (!root) return

    // 1. Disparamos un clic real en la pestaña "Colección" de #pageDots
    //    para que sling-buttons.js actualice su estado interno y el track
    const dots = [...root.querySelectorAll('#pageDots button, #pageDots .page-dot')]
    const coleccionBtn =
      dots.find((btn) => (btn.dataset.page ?? btn.dataset.pageBtn) === '0') ||
      dots.find((btn) => (btn.textContent || '').trim().toLowerCase().includes('colecci'))

    if (coleccionBtn) {
      coleccionBtn.click()
    }

    // 2. Aseguramos el cambio en el DOM y en el evento
    applyPageToDom(0, true)

    // 3. Hacemos scroll directo al recuadro de las 3 fotos y lo resaltamos
    setTimeout(() => {
      const card = uploaderRef.current || root.querySelector('#holoUploaderCard')
      if (card) {
        card.scrollIntoView({ behavior: 'smooth', block: 'start' })
        card.classList.remove('is-highlighted')
        void card.offsetWidth
        card.classList.add('is-highlighted')
      }
    }, 320)
  }

  const applyPageToDom = (targetPage, emitEvent = false) => {
    const clamped = Math.max(0, Math.min(TOTAL_PAGES - 1, Number(targetPage)))
    if (Number.isNaN(clamped)) return

    const now = performance.now()
    if (now - (lastPageSwitchRef.current || 0) < 280) return
    lastPageSwitchRef.current = now

    currentPageRef.current = clamped

    const root = rootRef.current
    if (!root) return

    const track = root.querySelector('#pagesTrack')
    const slides = [...root.querySelectorAll('.page-slide')]

    if (track) {
      track.style.transition = 'transform 0.55s cubic-bezier(0.22, 1, 0.36, 1)'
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

    const syncBgCanvasSize = () => {
      const bgLayer = root.querySelector('#bgLayer')
      const bgCanvas = root.querySelector('#bgCanvas')
      if (!bgLayer || !bgCanvas) return

      const rect = root.getBoundingClientRect()
      const width = Math.max(1, Math.floor(rect.width || window.innerWidth || 1))
      const height = Math.max(1, Math.floor(rect.height || window.innerHeight || 1))

      bgLayer.style.position = 'fixed'
      bgLayer.style.inset = '0'
      bgLayer.style.width = '100%'
      bgLayer.style.height = '100%'
      bgLayer.style.pointerEvents = 'none'
      bgLayer.style.zIndex = '0'

      bgCanvas.style.display = 'block'
      bgCanvas.style.width = '100%'
      bgCanvas.style.height = '100%'
      if (!bgCanvas.width || !bgCanvas.height) {
        bgCanvas.width = width
        bgCanvas.height = height
      }
    }

    const runInits = () => {
      if (cancelled || !rootRef.current) return
      syncBgCanvasSize()
      // resetLegacyBindingFlags(rootRef.current)

      try {
        initNeonGlyphs()
      } catch {}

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
    if (e.target.closest('input, label, button, .namida-bars')) return
    const touch = e.touches?.[0]
    if (!touch) return
    touchStartRef.current = {
      x: touch.clientX,
      y: touch.clientY,
      active: true,
      lockedHorizontal: false,
    }
  }

  const handleTouchMove = (e) => {
    if (!touchStartRef.current.active) return
    const touch = e.touches?.[0]
    if (!touch) return
    const dx = Math.abs(touch.clientX - touchStartRef.current.x)
    const dy = Math.abs(touch.clientY - touchStartRef.current.y)
    if (dx > 12 && dx > dy * 1.15) {
      touchStartRef.current.lockedHorizontal = true
    }
  }

  const handleTouchEnd = (e) => {
    if (!touchStartRef.current.active) return
    const touch = e.changedTouches?.[0]
    if (!touch) return
    const dx = touch.clientX - touchStartRef.current.x
    const dy = touch.clientY - touchStartRef.current.y

    if (
      (touchStartRef.current.lockedHorizontal || Math.abs(dx) > 42) &&
      Math.abs(dx) > Math.abs(dy) * 1.15
    ) {
      const goingNext = dx < 0
      const nextPage = currentPageRef.current + (goingNext ? 1 : -1)
      applyPageToDom(nextPage, true)
    }

    touchStartRef.current.active = false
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

      <div className="app" style={{ position: 'relative', zIndex: 1 }}>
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
            {/* PÁGINA 0: COLECCIÓN + CARGADOR DE EXACTAMENTE 3 FOTOS */}
            <section className="page-slide" data-page="0" data-label="Colección">
              <div className="page-shell">
                <header className="page-header">
                  <span className="page-tag">01 · COLECCIÓN &amp; HOLOGRAMA</span>
                  <h1 id="leftTitle">Configurar Holograma (3 Fotos)</h1>
                  <p>
                    Sube <strong>exactamente 3 fotos</strong> para activar el efecto lenticular en Inicio.
                  </p>
                </header>

                <div className="holo-uploader-card" id="holoUploaderCard" ref={uploaderRef}>
                  <div className="holo-uploader-top">
                    <span className={`holo-status-pill ${isHoloReady ? 'is-ready' : 'is-pending'}`}>
                      {isHoloReady ? '✓ 3/3 listas · Holograma activo' : `${filledCount}/3 fotos cargadas`}
                    </span>
                    <div className="holo-uploader-actions">
                      {isHoloReady && (
                        <button
                          type="button"
                          className="holo-btn holo-btn--primary"
                          onClick={() => applyPageToDom(1, true)}
                        >
                          Ver holograma →
                        </button>
                      )}
                      {filledCount > 0 && (
                        <button
                          type="button"
                          className="holo-btn holo-btn--ghost"
                          onClick={handleClearAllPhotos}
                        >
                          Vaciar
                        </button>
                      )}
                    </div>
                  </div>

                  {photoAlert && (
                    <div className={`holo-inline-alert ${isHoloReady ? 'is-ok' : 'is-warn'}`} role="alert">
                      {photoAlert}
                    </div>
                  )}

                  <div className="holo-slots-grid">
                    {SLOT_LABELS.map((label, idx) => {
                      const src = holoPhotos[idx]
                      return (
                        <div key={label} className={`holo-slot ${src ? 'has-image' : ''}`}>
                          <div className="holo-slot-header">{label}</div>
                          <div className="holo-slot-preview">
                            {src ? (
                              <img src={src} alt={label} />
                            ) : (
                              <span className="holo-slot-empty">Vacía</span>
                            )}
                          </div>
                          <div className="holo-slot-btns">
                            <label className="holo-btn holo-btn--upload" htmlFor={`holoFileInput_${idx}`}>
                              {src ? 'Cambiar' : 'Subir foto'}
                            </label>
                            <input
                              id={`holoFileInput_${idx}`}
                              type="file"
                              accept="image/*"
                              onChange={(e) => handleSlotFileChange(idx, e)}
                            />
                            {src && (
                              <button
                                type="button"
                                className="holo-btn holo-btn--danger"
                                onClick={() => handleRemoveSlot(idx)}
                                aria-label={`Quitar ${label}`}
                              >
                                Quitar
                              </button>
                            )}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>

                <div className="page-grid" id="leftContent"></div>
              </div>
            </section>

            {/* PÁGINA 1: INICIO / HOLOGRAMA */}
            <section className="page-slide page-slide--stage" data-page="1" data-label="Inicio">
              <div id="stage"></div>

              {!isHoloReady && (
                <button
                  type="button"
                  className="holo-floating-alert"
                  onClick={goToPhotoUploader}
                  role="alert"
                  aria-label="Agregar foto"
                  style={{ pointerEvents: 'auto', zIndex: 40 }}
                >
                  <span className="holo-floating-dot" aria-hidden="true"></span>
                  <span>Agregar foto ({filledCount}/3)</span>
                  <span className="holo-floating-arrow" aria-hidden="true">→</span>
                </button>
              )}
            </section>

            {/* PÁGINA 2: MÚSICA */}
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
              <div className="dock-sub" id="hudStatus">Inicio · Holograma</div>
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
