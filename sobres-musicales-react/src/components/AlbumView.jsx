import { useEffect, useRef, useState } from 'react'
import { mountGalaxyBackground } from '../legacy/js/galaxy-bg.js'
import ParticleRays from './ParticleRays.jsx'
import { mountHoloCard } from '../legacy/js/holo-webgl.js'
import { CARD_LINKS } from '../config/cardLinks.js'
import '../legacy/styles/pack-modal-v2.css'

const STORAGE_KEY = 'strokes_music_album_unlocked_v2'
const CUSTOM_CARDS_KEY = 'sobres_musicales_custom_cards_v1'
const COUNTS_STORAGE_KEY = 'strokes_music_album_counts_v2'
const PACK_COOLDOWN_KEY = 'strokes_music_pack_next_open_v1'
const THEME_STORAGE_KEY = 'strokes_music_theme_v1'
const PACK_COOLDOWN_MS = 24 * 60 * 60 * 1000 // 24 horas en milisegundos
const COLORFUL_STARS = ['#fde047', '#38bdf8', '#f472b6', '#a78bfa']
const MAX_VISIBLE_BACK_CARDS = 4

const BASE_MUSIC_CARDS = [
  {
    id: 'card-meet-me',
    name: 'Meet Me in the Bathroom',
    artist: 'The Strokes',
    album: 'Comedown Machine',
    year: 2013,
    track: 'Pista 7',
    duration: '3:17',
    quote: '"We could go and get forty ounces... Fuck, it\'s inside."',
    summary:
      'Una canción enérgica y melancólica con guitarras entrelazadas que narra la intensidad, excesos y confidencias de la juventud neoyorquina.',
    hp: 160,
    preset: 'bursts',
    foilColor: '#fb923c',
    image: CARD_LINKS.meetMeInTheBathroom,
    audioFile: '/assets/music/Meet Me in the Bathroom.mp3',
    snippetStart: 12,
    snippetDuration: 18,
    unlockedByDefault: true,
  },
  {
    id: 'card-babble-on',
    name: 'Going to Babble On',
    artist: 'The Strokes',
    album: 'Reality Awaits',
    year: 2016,
    track: 'Pista 3',
    duration: '4:18',
    quote: '"Every road leads back to where we started out."',
    summary:
      'Un tema de atmósfera abierta y pulso constante con matices de rock alternativo y horizonte cinematográfico.',
    hp: 140,
    preset: 'stars',
    foilColor: '#60a5fa',
    image: CARD_LINKS.goingToBabbleOn,
    audioFile: '/assets/music/The Strokes - Going to Babble On (Audio).mp3',
    snippetStart: 20,
    snippetDuration: 18,
    unlockedByDefault: true,
  },
  {
    id: 'card-selfless',
    name: 'Selfless',
    artist: 'The Strokes',
    album: 'The New Abnormal',
    year: 2020,
    track: 'Pista 2',
    duration: '3:42',
    quote: '"Is it something that I said? Or is it something that I did?"',
    summary:
      'Balada synth-rock cargada de emoción, falsetes y contrastes dinámicos que se ha vuelto una favorita del álbum.',
    hp: 280,
    preset: 'cosmos',
    foilColor: '#facc15',
    image: CARD_LINKS.theNewAbnormal,
    audioFile: '/assets/music/The Strokes - Selfless (Official Audio).mp3',
    snippetStart: 35,
    snippetDuration: 18,
    unlockedByDefault: false,
  },
  {
    id: 'card-ayer-culie',
    name: 'Ayer Culie',
    artist: 'Ruloklk',
    album: 'Colección Urbana',
    year: 2024,
    track: 'N.º 01',
    duration: '3:12',
    quote: '"Ayer Culie y me siento bien Cool"',
    summary:
      'Himno de fiesta y actitud relajada que combina el ritmo de la calle con bases contagiosas para el día a día.',
    hp: 150,
    preset: 'bursts',
    foilColor: '#f59e0b',
    image:
      CARD_LINKS.ayerCulie ||
      'https://res.cloudinary.com/ghoav03o/image/upload/v1797887101/Gemini_Generated_Image.jpg',
    audioFile: '/assets/music/Ayer culie - Rulo Klk.mp3',
    snippetStart: 18,
    snippetDuration: 18,
    unlockedByDefault: false,
  },
  {
    id: 'card-me-fui-de-vacaciones',
    name: 'Me Fui de Vacaciones',
    artist: 'Bad Bunny',
    album: 'Un Verano Sin Ti',
    year: 2022,
    track: 'Pista 15',
    duration: '3:00',
    quote: '"Me fui de vacaciones, con muchas cervezas y canciones."',
    summary:
      'Vibras de verano, playa y buena energía en Puerto Rico. Un recordatorio para desconectarse y disfrutar el momento.',
    hp: 210,
    preset: 'cosmos',
    foilColor: '#38bdf8',
    image:
      'https://res.cloudinary.com/ghoav03o/image/upload/v1797889146/Gemini_Generated_Image_7c995a24a80cff93.jpg',
    audioFile: '/assets/music/Me Fui de Vacaciones - Bad Bunny.mp3',
    snippetStart: 36,
    snippetDuration: 18,
    unlockedByDefault: false,
  },
]

function loadCustomCards() {
  try {
    const raw = localStorage.getItem(CUSTOM_CARDS_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed.filter((c) => c && c.id && c.name && c.image) : []
  } catch {
    return []
  }
}

function getAllMusicCards() {
  const custom = loadCustomCards()
  const byId = new Map(BASE_MUSIC_CARDS.map((c) => [c.id, c]))
  custom.forEach((c) => byId.set(c.id, { ...byId.get(c.id), ...c }))
  return [...byId.values()]
}

const MUSIC_CARDS = getAllMusicCards()
const VALID_CARD_IDS = new Set(MUSIC_CARDS.map((c) => c.id))

const STAR_SPOTS = [
  { x: '12%', y: '10%', size: 18, dur: '1.4s', delay: '0s' },
  { x: '86%', y: '14%', size: 20, dur: '1.5s', delay: '0.3s' },
  { x: '10%', y: '86%', size: 18, dur: '1.45s', delay: '0.5s' },
  { x: '88%', y: '84%', size: 16, dur: '1.35s', delay: '0.2s' },
]

const SMOOTH_EASE = 'cubic-bezier(0.22, 1, 0.36, 1)'
const FADE_IN_SEC = 2.4
const FADE_OUT_SEC = 2.8
const TARGET_VOLUME = 1.0

const preloadAlbumImages = () => {
  MUSIC_CARDS.forEach((card) => {
    if (!card.image) return
    const img = new Image()
    img.decoding = 'sync'
    img.src = encodeURI(card.image)
  })
}

export default function AlbumView({ onBackToInicio }) {
  const rootRef = useRef(null)
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem(THEME_STORAGE_KEY) === 'light' ? 'light' : 'dark'
    } catch {
      return 'dark'
    }
  })

  const toggleTheme = () => {
    setTheme((prev) => {
      const next = prev === 'light' ? 'dark' : 'light'
      try {
        localStorage.setItem(THEME_STORAGE_KEY, next)
      } catch {
        // Ignorar
      }
      return next
    })
  }

  useEffect(() => {
    const root = rootRef.current
    if (!root) return

    const gridEl = root.querySelector('#cardsGrid')
    const memesComingSoonEl = root.querySelector('#memesComingSoon')
    const sectionTabsEl = root.querySelector('#albumSectionTabs')
    const albumToolbarEl = root.querySelector('#albumToolbar')
    const albumMainGridWrap = root.querySelector('#albumMainGridWrap')
    const statsEl = root.querySelector('#albumStats')
    const filtersEl = root.querySelector('#albumFilters')
    const openPackBtn = root.querySelector('#openPackBtn')
    const backBtn = root.querySelector('#backToStartBtn')

    const detailModal = root.querySelector('#cardDetailModal')
    const closeDetailModalBtn = root.querySelector('#closeDetailModalBtn')
    const prevDetailCardBtn = root.querySelector('#prevDetailCardBtn')
    const nextDetailCardBtn = root.querySelector('#nextDetailCardBtn')
    const pocketStageEl = root.querySelector('#pocketStage')
    const pocketPopBoxEl = root.querySelector('#pocketPopBox')
    const backStackContainerEl = root.querySelector('#backStackContainer')
    const pocketDotsEl = root.querySelector('#pocketDots')
    const detailCardHost = root.querySelector('#detailCardHost')
    const pocketStarsEl = root.querySelector('#pocketStars')

    const detailWorkspaceEl = root.querySelector('#detailWorkspace')
    const tabCardsBtn = root.querySelector('#tabCardsBtn')
    const tabInfoBtn = root.querySelector('#tabInfoBtn')
    const cardsDrawerEl = root.querySelector('#cardsDrawer')
    const infoDrawerEl = root.querySelector('#infoDrawer')

    const detailCardBadge = root.querySelector('#detailCardBadge')
    const detailCardTitle = root.querySelector('#detailCardTitle')
    const detailCardMeta = root.querySelector('#detailCardMeta')
    const detailCardQuote = root.querySelector('#detailCardQuote')
    const detailCardSummary = root.querySelector('#detailCardSummary')
    const detailCardSpecs = root.querySelector('#detailCardSpecs')
    const detailSongLabel = root.querySelector('#detailSongLabel')
    const detailPlayBtn = root.querySelector('#detailPlayBtn')

    const packModal = root.querySelector('#packModal')
    const closePackModalBtn = root.querySelector('#closePackModalBtn')
    const packPullsEl = root.querySelector('#packPulls')
    const packTabsEl = root.querySelector('#packTabs')
    const packPaneOpen = root.querySelector('#packPaneOpen')
    const packPaneLocked = root.querySelector('#packPaneLocked')
    const packPaneOwned = root.querySelector('#packPaneOwned')
    const packEnvelopeStage = root.querySelector('#packEnvelopeStage')
    const packEnvelopeBtn = root.querySelector('#packEnvelopeBtn')
    const packEnvelopeSubEl = root.querySelector('#packEnvelopeSub')
    const packEnvelopeCtaEl = root.querySelector('#packEnvelopeCta')
    const packRevealHeader = root.querySelector('#packRevealHeader')
    const openAnotherPackBtn = root.querySelector('#openAnotherPackBtn')
    const packLockedList = root.querySelector('#packLockedList')
    const packOwnedList = root.querySelector('#packOwnedList')
    const packTabLockedCount = root.querySelector('#packTabLockedCount')
    const packTabOwnedCount = root.querySelector('#packTabOwnedCount')
    const snippetAudio = root.querySelector('#snippetAudio')
    const galaxyHost = root.querySelector('#galaxyBg')

    if (gridEl) gridEl.innerHTML = ''
    if (pocketDotsEl) pocketDotsEl.innerHTML = ''
    if (pocketStarsEl) pocketStarsEl.innerHTML = ''
    if (packPullsEl) packPullsEl.innerHTML = ''
    if (backStackContainerEl) backStackContainerEl.innerHTML = ''

    const loadUnlocked = () => {
      try {
        const raw = localStorage.getItem(STORAGE_KEY)
        if (raw) {
          const parsed = JSON.parse(raw)
          if (Array.isArray(parsed) && parsed.length > 0) {
            const filtered = parsed.filter((id) => VALID_CARD_IDS.has(id))
            if (filtered.length > 0) return new Set(filtered)
          }
        }
      } catch {
        // Predeterminados
      }
      return new Set(MUSIC_CARDS.filter((c) => c.unlockedByDefault).map((c) => c.id))
    }

    const loadCounts = () => {
      try {
        const raw = localStorage.getItem(COUNTS_STORAGE_KEY)
        if (raw) {
          const parsed = JSON.parse(raw)
          if (parsed && typeof parsed === 'object') return parsed
        }
      } catch {
        // Ignorar
      }
      const init = {}
      MUSIC_CARDS.forEach((c) => {
        if (unlockedIds.has(c.id)) init[c.id] = 1
      })
      return init
    }

    const saveCounts = () => {
      try {
        localStorage.setItem(COUNTS_STORAGE_KEY, JSON.stringify(cardCounts))
      } catch {
        // Ignorar
      }
    }

    let currentSection = 'music'
    let currentFilter = 'all'
    let unlockedIds = loadUnlocked()
    let cardCounts = loadCounts()
    let isPackOpening = false
    let cooldownInterval = null

    const getPackCooldownRemainingMs = () => {
      try {
        const nextOpenAt = Number(localStorage.getItem(PACK_COOLDOWN_KEY) || 0)
        if (!Number.isFinite(nextOpenAt) || nextOpenAt <= 0) return 0
        return Math.max(0, nextOpenAt - Date.now())
      } catch {
        return 0
      }
    }

    const startPackCooldown = () => {
      try {
        localStorage.setItem(PACK_COOLDOWN_KEY, String(Date.now() + PACK_COOLDOWN_MS))
      } catch {
        // Ignorar
      }
      startCooldownTicker()
    }

    const getCooldownParts = (ms) => {
      const totalSec = Math.max(0, Math.ceil(ms / 1000))
      const hh = String(Math.floor(totalSec / 3600)).padStart(2, '0')
      const mm = String(Math.floor((totalSec % 3600) / 60)).padStart(2, '0')
      const ss = String(totalSec % 60).padStart(2, '0')
      return { hh, mm, ss }
    }

    const formatCooldown = (ms) => {
      const { hh, mm, ss } = getCooldownParts(ms)
      return `${hh}:${mm}:${ss}`
    }

    const renderTimerBoxes = (ms) => {
      const { hh, mm, ss } = getCooldownParts(ms)
      return `<span class="pack-timer-boxes"><span class="pack-timer-box">${hh}</span><span class="pack-timer-sep">:</span><span class="pack-timer-box">${mm}</span><span class="pack-timer-sep">:</span><span class="pack-timer-box">${ss}</span></span>`
    }

    const stopCooldownTicker = () => {
      if (cooldownInterval) {
        clearInterval(cooldownInterval)
        cooldownInterval = null
      }
    }

    const startCooldownTicker = () => {
      stopCooldownTicker()
      const tick = () => {
        const lockedCount = MUSIC_CARDS.filter((c) => !unlockedIds.has(c.id)).length
        updateEnvelopeState(lockedCount)
        if (lockedCount === 0 || getPackCooldownRemainingMs() <= 0) {
          stopCooldownTicker()
        }
      }
      tick()
      if (getPackCooldownRemainingMs() > 0) {
        cooldownInterval = setInterval(tick, 1000)
      }
    }
    let activeCardId = null
    let carouselIndex = 0
    let activePane = 'cards'
    let snippetTimer = null
    let slideRaf = 0
    let swipeRaf = 0
    let volumeRaf = 0
    let isStoppingWithFade = false
    const mountedCards = new Map()
    const detailSlots = new Map()
    const backCardPool = []
    let packCleanups = []

    const saveUnlocked = () => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify([...unlockedIds]))
      } catch {
        // Ignorar
      }
    }

    const setSection = (section) => {
      currentSection = section === 'memes' ? 'memes' : 'music'
      const isMemes = currentSection === 'memes'

      sectionTabsEl?.querySelectorAll('[data-section]').forEach((btn) => {
        btn.classList.toggle('is-active', btn.dataset.section === currentSection)
      })

      if (albumToolbarEl) albumToolbarEl.style.display = isMemes ? 'none' : ''
      if (albumMainGridWrap) albumMainGridWrap.style.display = isMemes ? 'none' : ''
      if (memesComingSoonEl) memesComingSoonEl.style.display = isMemes ? 'flex' : 'none'
      if (openPackBtn) openPackBtn.style.display = isMemes ? 'none' : ''
      if (statsEl) {
        if (isMemes) {
          statsEl.textContent = 'Memes: Próximamente'
        } else {
          const unlockedCount = MUSIC_CARDS.filter((c) => unlockedIds.has(c.id)).length
          statsEl.textContent = `Cartas: ${unlockedCount} / ${MUSIC_CARDS.length}`
        }
      }
    }

    const onSectionClick = (e) => {
      const btn = e.target.closest('[data-section]')
      if (!btn) return
      setSection(btn.dataset.section)
    }

    const stopSnippetTimer = () => {
      if (snippetTimer) {
        clearTimeout(snippetTimer)
        snippetTimer = null
      }
    }

    const stopVolumeAnimation = () => {
      if (volumeRaf) {
        cancelAnimationFrame(volumeRaf)
        volumeRaf = 0
      }
    }

    const tuneImagesImmediate = (rootEl) => {
      if (!rootEl) return
      rootEl.querySelectorAll('img').forEach((img) => {
        img.loading = 'eager'
        img.decoding = 'async'
        img.crossOrigin = 'anonymous'
        img.style.transition = 'none'
        img.style.opacity = '1'
        img.style.visibility = 'visible'
        img.style.width = '100%'
        img.style.height = 'auto'
        img.style.display = 'block'
        img.style.objectFit = 'contain'
      })
    }

    const getCurrentDetailCard = () => MUSIC_CARDS[carouselIndex] || MUSIC_CARDS[0]

    const setActivePane = (pane) => {
      activePane = pane === 'info' ? 'info' : 'cards'
      const isInfo = activePane === 'info'

      detailWorkspaceEl?.classList.toggle('is-info-open', isInfo)
      cardsDrawerEl?.classList.toggle('is-hidden-left', isInfo)
      infoDrawerEl?.classList.toggle('is-open-right', isInfo)

      tabCardsBtn?.classList.toggle('is-visible', isInfo)
      tabInfoBtn?.classList.toggle('is-hidden', isInfo)
    }

    const updateDetailSongStatus = (card, isPlaying) => {
      if (!detailSongLabel || !card) return
      detailSongLabel.textContent = isPlaying
        ? `SONANDO · ${card.name} (${card.artist})`
        : `MÚSICA · ${card.name}`
      detailSongLabel.style.color = isPlaying ? '#fde047' : '#cbd5e1'
    }

    const resetDetailPlayLabel = () => {
      const currentDetail = getCurrentDetailCard()
      if (detailPlayBtn && currentDetail) {
        detailPlayBtn.textContent = '▶ Fragmento'
        updateDetailSongStatus(currentDetail, false)
      }
    }

    const stopAudioImmediate = () => {
      stopSnippetTimer()
      stopVolumeAnimation()
      isStoppingWithFade = false
      if (snippetAudio) {
        snippetAudio.pause()
        snippetAudio.volume = TARGET_VOLUME
      }
      activeCardId = null
      resetDetailPlayLabel()
    }

    const fadeVolumeTo = (targetVol, durationSec, onComplete) => {
      stopVolumeAnimation()
      if (!snippetAudio) {
        onComplete?.()
        return
      }

      const startVol = Math.max(0, Math.min(1, snippetAudio.volume ?? TARGET_VOLUME))
      const clampedTarget = Math.max(0, Math.min(1, targetVol))
      const ms = Math.max(50, durationSec * 1000)
      const startTime = performance.now()

      const step = (now) => {
        if (!snippetAudio) return
        const t = Math.min(1, (now - startTime) / ms)
        const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2
        const nextVol = startVol + (clampedTarget - startVol) * eased
        snippetAudio.volume = Math.max(0, Math.min(1, nextVol))

        if (t < 1) {
          volumeRaf = requestAnimationFrame(step)
        } else {
          volumeRaf = 0
          onComplete?.()
        }
      }

      volumeRaf = requestAnimationFrame(step)
    }

    const fadeOutAndStopAudio = (cardToReset) => {
      stopSnippetTimer()
      if (!snippetAudio || snippetAudio.paused) {
        stopAudioImmediate()
        return
      }
      if (isStoppingWithFade) return
      isStoppingWithFade = true

      fadeVolumeTo(0.01, FADE_OUT_SEC, () => {
        if (!isStoppingWithFade) return
        isStoppingWithFade = false
        snippetAudio.pause()
        snippetAudio.volume = TARGET_VOLUME
        activeCardId = null
        const currentDetail = getCurrentDetailCard()
        if (currentDetail && (!cardToReset || currentDetail.id === cardToReset.id)) {
          if (detailPlayBtn) detailPlayBtn.textContent = '▶ Fragmento'
          updateDetailSongStatus(currentDetail, false)
        }
      })
    }

    const startSnippetForCard = (card) => {
      if (!card || !snippetAudio || !card.audioFile || document.hidden) return
      const currentDetail = getCurrentDetailCard()
      const durationSec = card.snippetDuration || 18

      stopSnippetTimer()
      stopVolumeAnimation()
      isStoppingWithFade = false

      resetDetailPlayLabel()
      activeCardId = card.id
      snippetAudio.volume = 0.04
      snippetAudio.src = encodeURI(card.audioFile)
      snippetAudio.currentTime = card.snippetStart || 0

      snippetAudio
        .play()
        .then(() => {
          if (document.hidden) {
            stopAudioImmediate()
            return
          }
          if (currentDetail && currentDetail.id === card.id) {
            if (detailPlayBtn) detailPlayBtn.textContent = '❚❚ Pausar'
            updateDetailSongStatus(card, true)
          }

          fadeVolumeTo(TARGET_VOLUME, Math.min(FADE_IN_SEC, durationSec * 0.35))

          const fadeOutDelayMs = Math.max(200, (durationSec - FADE_OUT_SEC) * 1000)
          snippetTimer = setTimeout(() => {
            fadeOutAndStopAudio(card)
          }, fadeOutDelayMs)
        })
        .catch(() => {
          if (currentDetail && currentDetail.id === card.id) {
            updateDetailSongStatus(card, false)
          }
        })
    }

    const toggleDetailSnippet = (card) => {
      if (!card || !snippetAudio) return

      if (activeCardId === card.id && !snippetAudio.paused && !isStoppingWithFade) {
        fadeOutAndStopAudio(card)
        return
      }

      startSnippetForCard(card)
    }

    const buildPocketStars = (color) => {
      if (!pocketStarsEl || window.innerWidth <= 768) return
      if (pocketStarsEl.childElementCount === STAR_SPOTS.length) {
        pocketStarsEl.querySelectorAll('.pocket-star').forEach((star) => {
          star.style.setProperty('--star-color', color || '#fef08a')
        })
        return
      }
      pocketStarsEl.innerHTML = ''
      const frag = document.createDocumentFragment()
      STAR_SPOTS.forEach((spot) => {
        const star = document.createElement('span')
        star.className = 'pocket-star'
        star.style.setProperty('--x', spot.x)
        star.style.setProperty('--y', spot.y)
        star.style.setProperty('--size', `${spot.size}px`)
        star.style.setProperty('--dur', spot.dur)
        star.style.setProperty('--delay', spot.delay)
        star.style.setProperty('--star-color', color || '#fef08a')
        frag.appendChild(star)
      })
      pocketStarsEl.appendChild(frag)
    }

    const animateSmoothCardSwap = (direction = 0) => {
      if (!pocketPopBoxEl) return
      if (slideRaf) {
        cancelAnimationFrame(slideRaf)
        slideRaf = 0
      }

      const isMobileView = window.innerWidth <= 768
      const shift = isMobileView ? 22 : 38
      const startX = direction ? direction * shift : 0
      const startRot = direction ? direction * (isMobileView ? 2.2 : 3.5) : 0
      pocketPopBoxEl.classList.remove('is-dragging')
      pocketPopBoxEl.style.transition = 'none'
      pocketPopBoxEl.style.opacity = '0.35'
      pocketPopBoxEl.style.transform = `translate3d(${startX}px, 0, 0) rotate(${startRot}deg) scale(0.98)`

      slideRaf = requestAnimationFrame(() => {
        slideRaf = 0
        if (!pocketPopBoxEl) return
        pocketPopBoxEl.style.transition = `transform 0.22s ${SMOOTH_EASE}, opacity 0.18s ${SMOOTH_EASE}`
        pocketPopBoxEl.style.opacity = '1'
        pocketPopBoxEl.style.transform = 'translate3d(0, 0, 0) rotate(0deg) scale(1)'
      })
    }

    const ensureBackCardPool = () => {
      if (!backStackContainerEl || backCardPool.length > 0) return
      for (let step = 1; step <= MAX_VISIBLE_BACK_CARDS; step++) {
        const btn = document.createElement('button')
        btn.type = 'button'
        btn.className = 'pc-stack-card-back'
        btn.style.setProperty('--stack-step', String(step))

        const img = document.createElement('img')
        img.loading = 'eager'
        img.decoding = 'sync'
        btn.appendChild(img)

        const slotObj = { btn, img, targetIdx: 0 }
        btn.addEventListener('click', (e) => {
          e.stopPropagation()
          goToCarouselIndex(slotObj.targetIdx, 1, true)
        })

        backStackContainerEl.appendChild(btn)
        backCardPool.push(slotObj)
      }
    }

    const renderBackStackedCards = (startIndex) => {
      ensureBackCardPool()
      const total = MUSIC_CARDS.length
      if (!total) return

      for (let i = 0; i < backCardPool.length; i++) {
        const slotObj = backCardPool[i]
        const step = i + 1
        const targetIdx = (startIndex + step) % total
        const backCard = MUSIC_CARDS[targetIdx]

        const backUnlocked = unlockedIds.has(backCard.id)
        slotObj.targetIdx = targetIdx
        slotObj.btn.style.display = backUnlocked ? 'block' : 'none'
        slotObj.btn.style.borderColor = backCard.foilColor || 'rgba(255,255,255,0.28)'
        slotObj.btn.setAttribute('aria-label', backUnlocked ? `Ir a ${backCard.name}` : 'Carta sorpresa')
        slotObj.btn.title = backUnlocked ? `Ver ${backCard.name}` : 'Carta sorpresa'

        const encodedSrc = encodeURI(backCard.image)
        if (slotObj.img.src !== window.location.origin + encodedSrc && !slotObj.img.src.endsWith(encodedSrc)) {
          slotObj.img.src = encodedSrc
        }
        slotObj.img.alt = backCard.name
      }
    }

    const getDetailCardWidth = () => {
      if (window.innerWidth >= 769) return 385
      return Math.min(285, Math.max(225, Math.round(window.innerWidth * 0.68)))
    }

    const getOrCreateDetailSlot = (card) => {
      let entry = detailSlots.get(card.id)
      if (entry) return entry

      const wrap = document.createElement('div')
      wrap.className = 'detail-card-slot-wrap'
      wrap.style.display = 'none'
      wrap.style.justifyContent = 'center'
      wrap.style.alignItems = 'center'

      const cardSize = getDetailCardWidth()

      const unmount = mountHoloCard(wrap, {
        image: card.image,
        alt: card.name,
        preset: card.preset,
        foilColor: card.foilColor,
        width: cardSize,
        radius: 15,
        tiltMax: window.innerWidth <= 768 ? 6 : 12,
        hoverScale: 1.02,
        idle: false,
        shadow: false,
      })

      tuneImagesImmediate(wrap)
      detailCardHost?.appendChild(wrap)
      entry = { wrap, unmount }
      detailSlots.set(card.id, entry)
      return entry
    }

    const mountCenterDetailCard = (card, direction = 0) => {
      if (!detailCardHost || !card) return
      const foil = card.foilColor || '#fde047'
      detailCardHost.style.setProperty('--hc-border', foil)

      detailSlots.forEach((entry, id) => {
        entry.wrap.style.display = id === card.id ? 'flex' : 'none'
      })
      const activeEntry = getOrCreateDetailSlot(card)
      activeEntry.wrap.style.display = 'flex'

      animateSmoothCardSwap(direction)
    }

    const renderCardInfoPanel = (card, isUnlocked, total) => {
      if (detailCardBadge) {
        detailCardBadge.textContent = isUnlocked ? 'EN TU ÁLBUM' : 'POR DESCUBRIR'
        detailCardBadge.style.borderColor = card.foilColor || '#fde047'
        detailCardBadge.style.color = card.foilColor || '#fde047'
      }
      if (detailCardTitle) detailCardTitle.textContent = isUnlocked ? card.name : 'Carta sorpresa'
      if (detailCardMeta) {
        detailCardMeta.textContent = isUnlocked
          ? `${card.artist} · ${card.album} (${card.year}) · ${carouselIndex + 1}/${total}`
          : `Por descubrir en un sobre · ${carouselIndex + 1}/${total}`
      }
      if (detailCardQuote) {
        detailCardQuote.textContent = isUnlocked ? (card.quote || '') : ''
      }
      if (detailCardSummary) {
        detailCardSummary.textContent = isUnlocked ? (card.summary || '') : 'Abre sobres para descubrir qué canción se esconde aquí.'
      }
      if (detailCardSpecs) {
        detailCardSpecs.innerHTML = `
          <div class="pc-detail-spec"><span>Pista</span><strong>${card.track || '-'}</strong></div>
          <div class="pc-detail-spec"><span>Duración</span><strong>${card.duration || '-'}</strong></div>
          <div class="pc-detail-spec"><span>HP</span><strong>${card.hp}</strong></div>
          <div class="pc-detail-spec"><span>Foil</span><strong>${card.preset}</strong></div>
        `
      }
    }

    const goToCarouselIndex = (nextIndex, direction = 0, shouldAutoPlay = true) => {
      const total = MUSIC_CARDS.length
      if (!total) return
      carouselIndex = ((nextIndex % total) + total) % total

      const card = MUSIC_CARDS[carouselIndex]

      mountCenterDetailCard(card, direction)
      renderBackStackedCards(carouselIndex)

      if (pocketDotsEl) {
        const unlockedList = MUSIC_CARDS.map((c, idx) => ({ c, idx })).filter(({ c }) => unlockedIds.has(c.id))
        pocketDotsEl.innerHTML = ''
        unlockedList.forEach(({ c, idx }) => {
          const dot = document.createElement('button')
          dot.type = 'button'
          dot.className = 'pocket-dot'
          dot.classList.toggle('is-active', idx === carouselIndex)
          dot.setAttribute('aria-label', `Ver ${c.name}`)
          dot.addEventListener('click', () => goToCarouselIndex(idx, idx > carouselIndex ? 1 : -1, true))
          pocketDotsEl.appendChild(dot)
        })
      }

      buildPocketStars(card.foilColor || '#fde047')

      const isUnlocked = unlockedIds.has(card.id)
      renderCardInfoPanel(card, isUnlocked, total)

      if (detailPlayBtn) {
        if (isUnlocked) {
          detailPlayBtn.style.display = ''
          if (shouldAutoPlay) {
            startSnippetForCard(card)
          } else {
            const isPlaying = activeCardId === card.id && snippetAudio && !snippetAudio.paused
            detailPlayBtn.textContent = isPlaying ? '❚❚ Pausar' : '▶ Fragmento'
            updateDetailSongStatus(card, isPlaying)
          }
        } else {
          stopAudioImmediate()
          detailPlayBtn.style.display = 'none'
          if (detailSongLabel) {
            detailSongLabel.textContent = `MÚSICA · BLOQUEADA`
            detailSongLabel.style.color = '#94a3b8'
          }
        }
      }
    }

    const openCardDetailById = (cardId) => {
      if (!detailModal) return
      if (!unlockedIds.has(cardId)) return
      const idx = MUSIC_CARDS.findIndex((c) => c.id === cardId)
      carouselIndex = idx >= 0 ? idx : 0
      setActivePane('cards')
      ensureBackCardPool()
      detailModal.classList.add('is-open')
      goToCarouselIndex(carouselIndex, 0, true)
    }

    const closeCardDetail = () => {
      if (!detailModal) return
      detailModal.classList.remove('is-open')
      setActivePane('cards')
      stopAudioImmediate()
    }

    const getOrCreateCardSlot = (card) => {
      let entry = mountedCards.get(card.id)
      if (entry) return entry

      const slot = document.createElement('article')
      slot.className = 'card-slot'
      slot.dataset.cardId = card.id
      slot.style.setProperty('--hc-border', card.foilColor || '#fde047')

      const holoHost = document.createElement('div')
      holoHost.style.display = 'flex'
      holoHost.style.justifyContent = 'center'
      holoHost.style.width = '100%'
      holoHost.addEventListener('click', () => openCardDetailById(card.id))

      const meta = document.createElement('div')
      meta.className = 'card-meta-footer'

      const label = document.createElement('span')
      label.className = 'card-meta-label'

      meta.appendChild(label)
      slot.appendChild(holoHost)
      slot.appendChild(meta)

      const isMobileGrid = window.innerWidth <= 768
      const gridCardWidth = isMobileGrid
        ? Math.max(135, Math.floor((window.innerWidth - 48) / 2))
        : 255

      let unmount = () => {}
      if (isMobileGrid) {
        const img = document.createElement('img')
        img.src = encodeURI(card.image)
        img.alt = card.name
        img.loading = 'eager'
        img.decoding = 'async'
        img.style.width = '100%'
        img.style.height = 'auto'
        img.style.display = 'block'
        img.style.borderRadius = '14px'
        img.style.objectFit = 'contain'
        img.style.border = `1px solid ${card.foilColor || 'rgba(255,255,255,0.22)'}`
        img.style.boxShadow = '0 10px 24px rgba(0,0,0,0.35)'
        holoHost.appendChild(img)
      } else {
        unmount = mountHoloCard(holoHost, {
          image: card.image,
          alt: card.name,
          preset: card.preset,
          foilColor: card.foilColor,
          width: gridCardWidth,
          radius: 14,
          tiltMax: 14,
          hoverScale: 1.04,
          idle: false,
          shadow: false,
        })
        tuneImagesImmediate(holoHost)
      }

      entry = { slot, holoHost, label, unmount }
      mountedCards.set(card.id, entry)
      return entry
    }

    const clearPackPulls = () => {
      packCleanups.forEach((fn) => {
        try {
          fn()
        } catch {
          // Ignorar
        }
      })
      packCleanups = []
      if (packPullsEl) packPullsEl.innerHTML = ''
    }

    const renderAlbum = () => {
      if (!gridEl) return
      if (currentSection === 'music' && statsEl) {
        const unlockedCount = MUSIC_CARDS.filter((c) => unlockedIds.has(c.id)).length
        statsEl.textContent = `Cartas: ${unlockedCount} / ${MUSIC_CARDS.length}`
      }

      const fragment = document.createDocumentFragment()
      MUSIC_CARDS.forEach((card) => {
        const isUnlocked = unlockedIds.has(card.id)
        const matchesFilter =
          currentFilter === 'all' ||
          (currentFilter === 'unlocked' && isUnlocked) ||
          (currentFilter === 'locked' && !isUnlocked)

        const entry = getOrCreateCardSlot(card)
        entry.slot.classList.toggle('is-locked', !isUnlocked)
        entry.slot.style.display = matchesFilter ? '' : 'none'
        const qty = Math.max(1, Number(cardCounts[card.id] || 1))
        entry.label.textContent = isUnlocked
          ? `${card.name} · HP ${card.hp}${qty > 1 ? ` · ×${qty}` : ''}`
          : `Carta sorpresa · ?`
        entry.label.title = entry.label.textContent

        if (!gridEl.querySelector(`[data-card-id="${card.id}"]`)) {
          fragment.appendChild(entry.slot)
        }
      })

      if (fragment.childNodes.length > 0) gridEl.appendChild(fragment)
    }

    const setPackTab = (tabName) => {
      const target = tabName === 'locked' || tabName === 'owned' ? tabName : 'open'
      packTabsEl?.querySelectorAll('[data-pack-tab]').forEach((btn) => {
        btn.classList.toggle('is-active', btn.dataset.packTab === target)
      })
      if (packPaneOpen) packPaneOpen.style.display = target === 'open' ? '' : 'none'
      if (packPaneLocked) packPaneLocked.style.display = target === 'locked' ? '' : 'none'
      if (packPaneOwned) packPaneOwned.style.display = target === 'owned' ? '' : 'none'
    }

    const updateEnvelopeState = (lockedCount) => {
      const isComplete = lockedCount === 0
      const remainingMs = getPackCooldownRemainingMs()
      const isCoolingDown = !isComplete && remainingMs > 0
      const isDisabled = isComplete || isCoolingDown
      const displayMs = isComplete ? 0 : remainingMs

      if (packEnvelopeBtn) {
        packEnvelopeBtn.disabled = isDisabled
        packEnvelopeBtn.style.opacity = isDisabled ? '0.7' : '1'
        packEnvelopeBtn.style.cursor = isDisabled ? 'not-allowed' : 'pointer'
      }
      if (packEnvelopeSubEl) {
        if (isComplete) {
          packEnvelopeSubEl.innerHTML = `<span style="display:block;margin-bottom:0.25rem;">¡Colección completa!</span>${renderTimerBoxes(0)}`
        } else if (isCoolingDown) {
          packEnvelopeSubEl.innerHTML = `<span style="display:block;margin-bottom:0.25rem;">Próximo sobre en</span>${renderTimerBoxes(displayMs)}`
        } else {
          packEnvelopeSubEl.innerHTML = `<span style="display:block;margin-bottom:0.25rem;">${lockedCount} ${lockedCount === 1 ? 'carta' : 'cartas'} por descubrir</span>${renderTimerBoxes(0)}`
        }
      }
      if (packEnvelopeCtaEl) {
        if (isComplete) {
          packEnvelopeCtaEl.textContent = 'Álbum completo'
        } else if (isCoolingDown) {
          packEnvelopeCtaEl.textContent = `Espera ${formatCooldown(remainingMs)}`
        } else {
          packEnvelopeCtaEl.textContent = 'Clic para rasgar'
        }
      }
      if (openAnotherPackBtn) {
        openAnotherPackBtn.disabled = isDisabled
        openAnotherPackBtn.style.display = isComplete ? 'none' : ''
        openAnotherPackBtn.textContent = isCoolingDown
          ? `${formatCooldown(remainingMs)}`
          : 'Abrir otro sobre'
      }
      if (openPackBtn) {
        if (isCoolingDown) {
          openPackBtn.textContent = `${formatCooldown(remainingMs)}`
        } else {
          openPackBtn.textContent = 'Abrir sobre'
        }
      }
    }

    const renderPackTabsData = () => {
      const lockedCards = MUSIC_CARDS.filter((c) => !unlockedIds.has(c.id))
      const ownedCards = MUSIC_CARDS.filter((c) => unlockedIds.has(c.id))

      if (packTabLockedCount) packTabLockedCount.textContent = String(lockedCards.length)
      if (packTabOwnedCount) packTabOwnedCount.textContent = String(ownedCards.length)
      updateEnvelopeState(lockedCards.length)

      if (packLockedList) {
        packLockedList.innerHTML = ''
        if (lockedCards.length === 0) {
          const done = document.createElement('div')
          done.className = 'pack-empty-state'
          done.innerHTML = '<strong class="pack-complete-title">¡Colección completa!</strong><span class="pack-complete-sub">Ya tienes todas las cartas (' + MUSIC_CARDS.length + '/' + MUSIC_CARDS.length + '). ¡Pronto llegarán nuevos sobres!</span>'
          packLockedList.appendChild(done)
        } else {
          lockedCards.forEach(() => {
            const row = document.createElement('div')
            row.className = 'pack-locked-card'
            row.innerHTML = `
              <div class="pack-locked-silhouette" aria-hidden="true">?</div>
              <div class="pack-locked-info">
                <strong>Carta sorpresa</strong>
                <span>Descúbrela abriendo un sobre</span>
              </div>
              <span class="pack-locked-badge">POR OBTENER</span>
            `
            packLockedList.appendChild(row)
          })
        }
      }

      if (packOwnedList) {
        packOwnedList.innerHTML = ''
        if (ownedCards.length === 0) {
          const empty = document.createElement('div')
          empty.className = 'pack-empty-state'
          empty.innerHTML = '<strong>Aún no tienes cartas</strong><span>Abre un sobre para descubrir tu primera carta.</span>'
          packOwnedList.appendChild(empty)
        } else {
          ownedCards.forEach((card) => {
            const count = Math.max(1, Number(cardCounts[card.id] || 1))
            const chip = document.createElement('button')
            chip.type = 'button'
            chip.className = 'pack-owned-row'
            chip.innerHTML = `
              <img class="pack-owned-thumb" src="${encodeURI(card.image)}" alt="${card.name}" loading="eager" />
              <span class="pack-owned-name">${card.name}</span>
              <span class="pack-owned-meta">${card.artist}</span>
              <span class="pack-owned-count">×${count}</span>
            `
            chip.addEventListener('click', () => {
              packModal?.classList.remove('is-open')
              clearPackPulls()
              openCardDetailById(card.id)
            })
            packOwnedList.appendChild(chip)
          })
        }
      }
    }

    const revealPackCards = () => {
      if (!packPullsEl) return
      clearPackPulls()

      const lockedCards = MUSIC_CARDS.filter((c) => !unlockedIds.has(c.id))
      if (lockedCards.length === 0) {
        updateEnvelopeState(0)
        return
      }

      const shuffle = (arr) => [...arr].sort(() => Math.random() - 0.5)
      const pulled = shuffle(lockedCards).slice(0, Math.min(2, lockedCards.length))
      let changed = false

      pulled.forEach((pulledCard, idx) => {
        const wasNew = !unlockedIds.has(pulledCard.id)
        if (wasNew) {
          unlockedIds.add(pulledCard.id)
          changed = true
        }
        cardCounts[pulledCard.id] = (Number(cardCounts[pulledCard.id] || 0) || 0) + 1

        const item = document.createElement('div')
        item.className = 'pack-pull-item'
        item.style.animationDelay = `${idx * 140}ms`
        item.style.setProperty('--hc-border', pulledCard.foilColor || '#fde047')

        const cardHost = document.createElement('div')
        cardHost.style.cursor = 'pointer'
        cardHost.addEventListener('click', () => {
          packModal?.classList.remove('is-open')
          clearPackPulls()
          openCardDetailById(pulledCard.id)
        })

        const tag = document.createElement('span')
        tag.className = 'pack-pull-tag is-new'
        tag.textContent = `NUEVA · ${pulledCard.name}`

        item.appendChild(cardHost)
        item.appendChild(tag)
        packPullsEl.appendChild(item)

        const pullWidth = window.innerWidth <= 768
          ? Math.max(125, Math.floor((window.innerWidth - 96) / 2))
          : 185
        const unmount = mountHoloCard(cardHost, {
          image: pulledCard.image,
          alt: pulledCard.name,
          preset: pulledCard.preset,
          foilColor: pulledCard.foilColor,
          width: pullWidth,
          radius: 13,
          tiltMax: window.innerWidth <= 768 ? 8 : 14,
          hoverScale: 1.04,
          idle: false,
          shadow: false,
        })
        tuneImagesImmediate(cardHost)
        packCleanups.push(unmount)
      })

      if (changed) saveUnlocked()
      saveCounts()
      startPackCooldown()
      renderAlbum()
      renderPackTabsData()

      if (packEnvelopeStage) packEnvelopeStage.style.display = 'none'
      if (packRevealHeader) packRevealHeader.style.display = 'flex'
      if (packPullsEl) packPullsEl.style.display = 'flex'
    }

    const resetPackToClosedEnvelope = () => {
      isPackOpening = false
      clearPackPulls()
      packEnvelopeBtn?.classList.remove('is-ripping')
      if (packEnvelopeStage) packEnvelopeStage.style.display = 'flex'
      if (packRevealHeader) packRevealHeader.style.display = 'none'
      if (packPullsEl) packPullsEl.style.display = 'none'
      renderPackTabsData()
      setPackTab('open')
    }

    const openMysteryPack = () => {
      if (!packModal) return
      resetPackToClosedEnvelope()
      startCooldownTicker()
      packModal.classList.add('is-open')
    }

    const onEnvelopeClick = () => {
      const remaining = MUSIC_CARDS.filter((c) => !unlockedIds.has(c.id)).length
      if (isPackOpening || remaining === 0 || getPackCooldownRemainingMs() > 0) return
      isPackOpening = true
      packEnvelopeBtn?.classList.add('is-ripping')
      setTimeout(() => {
        isPackOpening = false
        revealPackCards()
      }, 680)
    }

    const onPackTabClick = (e) => {
      const btn = e.target.closest('[data-pack-tab]')
      if (!btn) return
      setPackTab(btn.dataset.packTab)
    }

    const onFilterClick = (e) => {
      const chip = e.target.closest('[data-filter]')
      if (!chip) return
      currentFilter = chip.dataset.filter || 'all'
      filtersEl?.querySelectorAll('.album-chip').forEach((btn) => {
        btn.classList.toggle('is-active', btn === chip)
      })
      renderAlbum()
    }

    const stepUnlockedIndex = (dir) => {
      const total = MUSIC_CARDS.length
      if (!total) return
      let next = carouselIndex
      for (let i = 0; i < total; i++) {
        next = ((next + dir) % total + total) % total
        if (unlockedIds.has(MUSIC_CARDS[next].id)) {
          goToCarouselIndex(next, dir, true)
          return
        }
      }
    }
    const onPrevClick = () => stepUnlockedIndex(-1)
    const onNextClick = () => stepUnlockedIndex(1)
    const onTabCardsClick = () => setActivePane('cards')
    const onTabInfoClick = () => setActivePane('info')

    sectionTabsEl?.addEventListener('click', onSectionClick)
    filtersEl?.addEventListener('click', onFilterClick)
    prevDetailCardBtn?.addEventListener('click', onPrevClick)
    nextDetailCardBtn?.addEventListener('click', onNextClick)
    tabCardsBtn?.addEventListener('click', onTabCardsClick)
    tabInfoBtn?.addEventListener('click', onTabInfoClick)

    let isSwipingCards = false
    let isHorizontalSwipe = false
    let swipeStartX = 0
    let swipeStartY = 0
    let swipeDeltaX = 0
    let justSwiped = false

    const applySwipeVisual = () => {
      swipeRaf = 0
      if (!pocketPopBoxEl) return
      const isMobileView = window.innerWidth <= 768
      const maxShift = isMobileView ? 28 : 64
      const clampedX = Math.max(-maxShift, Math.min(maxShift, swipeDeltaX * 0.5))
      const rotDeg = (clampedX / maxShift) * (isMobileView ? 3 : 5)
      pocketPopBoxEl.style.transform = `translate3d(${clampedX}px, 0, 0) rotate(${rotDeg}deg)`
    }

    const onStagePointerDown = (e) => {
      if (e.target.closest('.pc-stack-card-back, .pocket-nav')) return
      isSwipingCards = true
      isHorizontalSwipe = false
      swipeStartX = e.clientX
      swipeStartY = e.clientY
      swipeDeltaX = 0
      pocketPopBoxEl?.classList.add('is-dragging')
    }

    const onWindowPointerMove = (e) => {
      if (!isSwipingCards) return
      const dx = e.clientX - swipeStartX
      const dy = e.clientY - swipeStartY

      if (!isHorizontalSwipe) {
        if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) {
          isHorizontalSwipe = true
        } else if (Math.abs(dy) > 14 && Math.abs(dy) > Math.abs(dx) * 1.3) {
          isSwipingCards = false
          pocketPopBoxEl?.classList.remove('is-dragging')
          return
        } else {
          return
        }
      }

      swipeDeltaX = dx
      if (!swipeRaf) {
        swipeRaf = requestAnimationFrame(applySwipeVisual)
      }
    }

    const onWindowPointerUp = () => {
      if (!isSwipingCards) return
      isSwipingCards = false
      const didHorizontalSwipe = isHorizontalSwipe
      isHorizontalSwipe = false

      if (swipeRaf) {
        cancelAnimationFrame(swipeRaf)
        swipeRaf = 0
      }
      pocketPopBoxEl?.classList.remove('is-dragging')

      if (didHorizontalSwipe && Math.abs(swipeDeltaX) > 10) {
        justSwiped = true
        setTimeout(() => {
          justSwiped = false
        }, 120)
      }

      if (didHorizontalSwipe && swipeDeltaX < -38) {
        stepUnlockedIndex(1)
      } else if (didHorizontalSwipe && swipeDeltaX > 38) {
        stepUnlockedIndex(-1)
      } else if (pocketPopBoxEl) {
        pocketPopBoxEl.style.transition = `transform 0.2s ${SMOOTH_EASE}`
        pocketPopBoxEl.style.transform = 'translate3d(0, 0, 0) rotate(0deg) scale(1)'
      }

      swipeDeltaX = 0
    }

    pocketStageEl?.addEventListener('pointerdown', onStagePointerDown, { passive: true })
    window.addEventListener('pointermove', onWindowPointerMove, { passive: true })
    window.addEventListener('pointerup', onWindowPointerUp, { passive: true })
    window.addEventListener('pointercancel', onWindowPointerUp, { passive: true })

    let backdropPointerDown = false

    const onDetailPointerDown = (e) => {
      backdropPointerDown =
        e.target === detailModal || e.target.classList.contains('card-detail-modal__backdrop')
    }

    const onDetailClick = (e) => {
      if (justSwiped) return
      if (
        backdropPointerDown &&
        (e.target === detailModal || e.target.classList.contains('card-detail-modal__backdrop'))
      ) {
        closeCardDetail()
      }
      backdropPointerDown = false
    }

    const onDetailPlayClick = () => {
      const currentCard = getCurrentDetailCard()
      if (!currentCard) return
      toggleDetailSnippet(currentCard)
    }

    const onKeyDown = (e) => {
      if (!detailModal?.classList.contains('is-open')) return
      if (e.key === 'Escape') closeCardDetail()
      else if (e.key === 'ArrowLeft') stepUnlockedIndex(-1)
      else if (e.key === 'ArrowRight') stepUnlockedIndex(1)
    }

    const onVisibilityChange = () => {
      if (document.hidden) {
        stopAudioImmediate()
      }
    }

    const onPageHide = () => {
      stopAudioImmediate()
    }

    const onClosePack = () => {
      packModal?.classList.remove('is-open')
      clearPackPulls()
    }

    const onBackClick = () => {
      stopAudioImmediate()
      closeCardDetail()
      packModal?.classList.remove('is-open')
      clearPackPulls()
      onBackToInicio?.()
    }

    closeDetailModalBtn?.addEventListener('click', closeCardDetail)
    detailModal?.addEventListener('pointerdown', onDetailPointerDown, { passive: true })
    detailModal?.addEventListener('click', onDetailClick)
    detailPlayBtn?.addEventListener('click', onDetailPlayClick)
    window.addEventListener('keydown', onKeyDown)
    document.addEventListener('visibilitychange', onVisibilityChange)
    window.addEventListener('pagehide', onPageHide)
    openPackBtn?.addEventListener('click', openMysteryPack)
    closePackModalBtn?.addEventListener('click', onClosePack)
    packEnvelopeBtn?.addEventListener('click', onEnvelopeClick)
    openAnotherPackBtn?.addEventListener('click', resetPackToClosedEnvelope)
    packTabsEl?.addEventListener('click', onPackTabClick)
    backBtn?.addEventListener('click', onBackClick)

    preloadAlbumImages()
    renderAlbum()
    startCooldownTicker()
    setSection('music')

    return () => {
      stopCooldownTicker()
      stopAudioImmediate()
      if (slideRaf) cancelAnimationFrame(slideRaf)
      if (swipeRaf) cancelAnimationFrame(swipeRaf)
      closeCardDetail()
      clearPackPulls()
      backCardPool.length = 0
      if (backStackContainerEl) backStackContainerEl.innerHTML = ''
      detailSlots.forEach((entry) => {
        try {
          entry.unmount()
        } catch {
          // Ignorar
        }
      })
      detailSlots.clear()
      if (detailCardHost) detailCardHost.innerHTML = ''
      mountedCards.forEach((entry) => {
        try {
          entry.unmount()
        } catch {
          // Ignorar
        }
      })
      mountedCards.clear()
      if (gridEl) gridEl.innerHTML = ''

      sectionTabsEl?.removeEventListener('click', onSectionClick)
      filtersEl?.removeEventListener('click', onFilterClick)
      prevDetailCardBtn?.removeEventListener('click', onPrevClick)
      nextDetailCardBtn?.removeEventListener('click', onNextClick)
      tabCardsBtn?.removeEventListener('click', onTabCardsClick)
      tabInfoBtn?.removeEventListener('click', onTabInfoClick)
      pocketStageEl?.removeEventListener('pointerdown', onStagePointerDown)
      window.removeEventListener('pointermove', onWindowPointerMove)
      window.removeEventListener('pointerup', onWindowPointerUp)
      window.removeEventListener('pointercancel', onWindowPointerUp)
      closeDetailModalBtn?.removeEventListener('click', closeCardDetail)
      detailModal?.removeEventListener('pointerdown', onDetailPointerDown)
      detailModal?.removeEventListener('click', onDetailClick)
      detailPlayBtn?.removeEventListener('click', onDetailPlayClick)
      window.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('visibilitychange', onVisibilityChange)
      window.removeEventListener('pagehide', onPageHide)
      openPackBtn?.removeEventListener('click', openMysteryPack)
      closePackModalBtn?.removeEventListener('click', onClosePack)
      packEnvelopeBtn?.removeEventListener('click', onEnvelopeClick)
      openAnotherPackBtn?.removeEventListener('click', resetPackToClosedEnvelope)
      packTabsEl?.removeEventListener('click', onPackTabClick)
      backBtn?.removeEventListener('click', onBackClick)
    }
  }, [onBackToInicio])

  useEffect(() => {
    const root = rootRef.current
    if (!root || theme === 'light') return
    const galaxyHost = root.querySelector('#galaxyBg')
    if (!galaxyHost) return

    const isMobile = window.innerWidth <= 768
    const unmountGalaxy = mountGalaxyBackground(galaxyHost, {
      density: isMobile ? 0.28 : 0.5,
      glowIntensity: 0.2,
      flareIntensity: 0.75,
      starSpeed: 0.22,
      starSize: 0.95,
      starColors: COLORFUL_STARS,
      saturation: 0.85,
      twinkleIntensity: 0.22,
      speed: 0.7,
      rotationSpeed: 0.04,
      layers: isMobile ? 1 : 2,
      direction: 'forward',
      mouseInteraction: false,
      mouseRepulsion: false,
      repulsionStrength: 0,
      clickWarp: false,
      hueShift: 140,
      opacity: 1,
      dpr: 1,
    })

    return () => {
      unmountGalaxy()
    }
  }, [theme])

  return (
    <div className={`album-section-page ${theme === "light" ? "is-light-theme" : "is-dark-theme"}`} ref={rootRef}>
      {theme === 'light' ? (
        <div
          className="day-rays-bg-layer"
          aria-hidden="true"
          style={{
            position: 'fixed',
            inset: 0,
            width: '100%',
            height: '100%',
            zIndex: 0,
            background: 'linear-gradient(180deg, #fffbeb 0%, #fef9c3 38%, #f8fafc 100%)',
            pointerEvents: 'none',
            overflow: 'hidden',
          }}
        >
          <ParticleRays
            color="#f59e0b"
            particleColor="#fde047"
            intensity={0.9}
            spread={1.35}
            length={1.25}
            originX={0.5}
            angle={0}
            rayCount={10}
            particleCount={typeof window !== 'undefined' && window.innerWidth <= 768 ? 2200 : 5200}
            particleSize={1.15}
            speed={0.8}
            intro
            introDuration={1.1}
            lightMode={true}
          />
        </div>
      ) : (
        <div
          id="galaxyBg"
          className="galaxy-bg-layer"
          aria-hidden="true"
          style={{
            position: 'fixed',
            inset: 0,
            width: '100%',
            height: '100%',
            zIndex: 0,
            backgroundColor: '#050508',
            pointerEvents: 'none',
          }}
        ></div>
      )}

            <style>{`
        @media (max-width: 768px) {
          .album-section-page .cards-grid {
            display: grid !important;
            grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
            gap: 0.75rem !important;
          }
          .album-section-page .card-slot {
            min-width: 0 !important;
          }
          .album-section-page .pack-pulls {
            display: grid !important;
            grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
            gap: 0.75rem !important;
            width: 100% !important;
            align-items: start !important;
            justify-items: center !important;
          }
          .album-section-page .pack-pull-item {
            display: flex !important;
            flex-direction: column !important;
            align-items: center !important;
            gap: 0.45rem !important;
            width: 100% !important;
            min-width: 0 !important;
          }
          .album-section-page .pack-pull-tag {
            font-size: 0.72rem !important;
            text-align: center !important;
            white-space: nowrap !important;
            overflow: hidden !important;
            text-overflow: ellipsis !important;
            max-width: 100% !important;
          }
          .album-section-page .pack-modal__box--v2 {
            max-height: 90vh !important;
            overflow-y: auto !important;
          }
        }

        /* === NUEVO DISEÑO CENTRO DE SOBRES (estilo referencia) === */
        .album-section-page .pack-modal__box--v2 {
          background: #f8fafc !important;
          color: #0f172a !important;
          border: 1px solid #e2e8f0 !important;
          border-radius: 22px !important;
          box-shadow: 0 24px 60px rgba(0, 0, 0, 0.35) !important;
          padding: 1.25rem !important;
        }
        .album-section-page .pack-modal__header .album-tag {
          color: #475569 !important;
          letter-spacing: 0.08em !important;
        }
        .album-section-page .pack-modal__header h2 {
          color: #0f172a !important;
          font-weight: 800 !important;
        }
        .album-section-page #closePackModalBtn {
          background: #f1f5f9 !important;
          color: #334155 !important;
          border: 1px solid #cbd5e1 !important;
        }
        .album-section-page #closePackModalBtn:hover {
          background: #e2e8f0 !important;
        }
        .album-section-page .pack-tabs {
          background: #ffffff !important;
          border: 1px solid #e2e8f0 !important;
          border-radius: 16px !important;
          padding: 0.45rem !important;
          box-shadow: 0 4px 14px rgba(15, 23, 42, 0.06) !important;
          gap: 0.5rem !important;
        }
        .album-section-page .pack-tab {
          color: #475569 !important;
          background: transparent !important;
          border: 1px solid transparent !important;
          border-radius: 12px !important;
          font-weight: 600 !important;
        }
        .album-section-page .pack-tab.is-active {
          background: #1e293b !important;
          color: #ffffff !important;
          border-color: #1e293b !important;
        }
        .album-section-page .pack-tab-count {
          background: #e2e8f0 !important;
          color: #0f172a !important;
          border-radius: 999px !important;
          padding: 0.1rem 0.48rem !important;
          font-weight: 800 !important;
        }
        .album-section-page .pack-tab.is-active .pack-tab-count {
          background: rgba(255,255,255,0.2) !important;
          color: #ffffff !important;
        }

        /* Sobre horizontal metálico/holográfico con bordes dentados */
        .album-section-page .pack-envelope-stage {
          padding: 0.75rem 0 !important;
        }
        .album-section-page .pack-envelope {
          width: 100% !important;
          max-width: 440px !important;
          min-height: 165px !important;
          border-radius: 12px !important;
          border: 1px solid #cbd5e1 !important;
          background: linear-gradient(
            125deg,
            #e2e8f0 0%,
            #f8fafc 18%,
            #dbeafe 34%,
            #fce7f3 50%,
            #dcfce7 66%,
            #fef9c3 82%,
            #e2e8f0 100%
          ) !important;
          box-shadow: 0 12px 28px rgba(15, 23, 42, 0.14), inset 0 1px 0 rgba(255, 255, 255, 0.9) !important;
          position: relative !important;
          overflow: hidden !important;
          display: flex !important;
          align-items: center !important;
          justify-content: center !important;
          padding: 1.15rem 1.75rem !important;
          color: #0f172a !important;
        }
        .album-section-page .pack-envelope::before,
        .album-section-page .pack-envelope::after {
          content: '' !important;
          position: absolute !important;
          top: 0 !important;
          bottom: 0 !important;
          width: 18px !important;
          background: repeating-linear-gradient(
            to bottom,
            rgba(148, 163, 184, 0.55) 0px,
            rgba(148, 163, 184, 0.55) 3px,
            rgba(255, 255, 255, 0.75) 3px,
            rgba(255, 255, 255, 0.75) 6px
          ) !important;
          pointer-events: none !important;
        }
        .album-section-page .pack-envelope::before {
          left: 0 !important;
          border-right: 1px solid rgba(148, 163, 184, 0.4) !important;
        }
        .album-section-page .pack-envelope::after {
          right: 0 !important;
          border-left: 1px solid rgba(148, 163, 184, 0.4) !important;
        }
        .album-section-page .pack-envelope__flap {
          display: none !important;
        }
        .album-section-page .pack-envelope__body {
          display: flex !important;
          flex-direction: column !important;
          align-items: center !important;
          justify-content: center !important;
          gap: 0.4rem !important;
          padding: 0 !important;
          background: transparent !important;
          text-align: center !important;
          color: #0f172a !important;
        }
        .album-section-page .pack-envelope__badge {
          display: none !important;
        }
        .album-section-page .pack-envelope__title {
          font-size: 1.25rem !important;
          line-height: 1.1 !important;
          letter-spacing: 0.08em !important;
          color: #0f172a !important;
          background: none !important;
          -webkit-text-fill-color: #0f172a !important;
          font-weight: 900 !important;
        }
        .album-section-page .pack-envelope__title br {
          display: none !important;
        }
        .album-section-page #packEnvelopeSub {
          color: #334155 !important;
          font-size: 0.85rem !important;
          font-weight: 600 !important;
        }
        .album-section-page .pack-timer-boxes {
          display: inline-flex !important;
          align-items: center !important;
          gap: 0.25rem !important;
          margin-top: 0.2rem !important;
        }
        .album-section-page .pack-timer-box {
          display: inline-flex !important;
          align-items: center !important;
          justify-content: center !important;
          min-width: 2.3rem !important;
          padding: 0.3rem 0.45rem !important;
          border-radius: 8px !important;
          border: 1px solid #94a3b8 !important;
          background: rgba(255, 255, 255, 0.72) !important;
          color: #0f172a !important;
          font-weight: 800 !important;
          font-size: 0.95rem !important;
          font-variant-numeric: tabular-nums !important;
          line-height: 1 !important;
        }
        .album-section-page .pack-timer-sep {
          color: #475569 !important;
          font-weight: 800 !important;
        }
        .album-section-page .pack-envelope__cta {
          color: #1e293b !important;
          background: transparent !important;
          border: none !important;
          padding: 0.15rem 0 0 !important;
          font-size: 0.84rem !important;
          font-weight: 600 !important;
        }
        .album-section-page .pack-locked-card,
        .album-section-page .pack-owned-row,
        .album-section-page .pack-empty-state {
          background: #ffffff !important;
          border: 1px solid #e2e8f0 !important;
          color: #0f172a !important;
        }
        .album-section-page .pack-locked-info span,
        .album-section-page .pack-owned-hint,
        .album-section-page .pack-owned-meta {
          color: #475569 !important;
        }
        .album-section-page .pack-reveal-header span {
          color: #0f172a !important;
          font-weight: 700 !important;
        }

        /* === MODO DÍA (is-light-theme) === */
        .album-section-page.is-light-theme {
          background: transparent !important;
          color: #0f172a !important;
          min-height: 100vh !important;
        }
        .album-section-page.is-light-theme .galaxy-bg-layer {
          opacity: 0 !important;
          transition: opacity 0.25s ease !important;
        }
        .album-section-page.is-light-theme .album-tag {
          color: #64748b !important;
        }
        .album-section-page.is-light-theme h1 {
          color: #0f172a !important;
        }
        .album-section-page.is-light-theme .album-stats {
          background: #f1f5f9 !important;
          color: #0f172a !important;
          border: 1px solid #cbd5e1 !important;
        }
        .album-section-page.is-light-theme .album-btn {
          background: #ffffff !important;
          color: #0f172a !important;
          border: 1px solid #cbd5e1 !important;
        }
        .album-section-page.is-light-theme .album-btn--primary {
          background: #1e293b !important;
          color: #ffffff !important;
          border-color: #1e293b !important;
        }
        /* Pestañas Música / Memes con línea de separación en ambos temas */
        .album-section-page #albumSectionTabs {
          border-bottom: 1px solid rgba(255, 255, 255, 0.16) !important;
          padding-bottom: 0 !important;
          gap: 0 !important;
        }
        .album-section-page #albumSectionTabs .album-chip {
          flex: 1 !important;
          background: transparent !important;
          border: none !important;
          border-bottom: 2px solid transparent !important;
          border-radius: 0 !important;
          color: #94a3b8 !important;
          font-weight: 600 !important;
          padding: 0.65rem 0.5rem !important;
        }
        .album-section-page #albumSectionTabs .album-chip.is-active {
          color: #fde047 !important;
          border-bottom-color: #fde047 !important;
        }
        .album-section-page.is-light-theme #albumSectionTabs {
          border-bottom-color: #e2e8f0 !important;
        }
        .album-section-page.is-light-theme #albumSectionTabs .album-chip {
          color: #64748b !important;
        }
        .album-section-page.is-light-theme #albumSectionTabs .album-chip.is-active {
          color: #0f172a !important;
          border-bottom-color: #0f172a !important;
        }
        .album-section-page.is-light-theme #albumFilters .album-chip {
          background: #ffffff !important;
          color: #334155 !important;
          border: 1px solid #cbd5e1 !important;
        }
        .album-section-page.is-light-theme #albumFilters .album-chip.is-active {
          background: #1e293b !important;
          color: #ffffff !important;
          border-color: #1e293b !important;
        }
        .album-section-page.is-light-theme .card-meta-label {
          color: #334155 !important;
        }
        .album-section-page.is-light-theme #memesComingSoon {
          background: #ffffff !important;
          border-color: #cbd5e1 !important;
          color: #0f172a !important;
        }

        .album-section-page .pack-owned-thumb {
          width: 38px !important;
          height: 52px !important;
          object-fit: cover !important;
          border-radius: 6px !important;
          border: 1px solid #cbd5e1 !important;
          box-shadow: 0 2px 6px rgba(15, 23, 42, 0.14) !important;
          flex-shrink: 0 !important;
        }
        .album-section-page .pack-owned-row {
          display: flex !important;
          align-items: center !important;
          gap: 0.75rem !important;
          padding: 0.5rem 0.75rem !important;
        }
        .album-section-page .pack-complete-badge {
          font-size: 2rem !important;
          line-height: 1 !important;
          margin-bottom: 0.25rem !important;
        }
        .album-section-page .pack-complete-title {
          color: #0f172a !important;
          font-size: 1.05rem !important;
          font-weight: 800 !important;
        }
        .album-section-page .pack-complete-sub {
          color: #475569 !important;
          font-size: 0.88rem !important;
          max-width: 340px !important;
        }
        .album-section-page .pack-envelope__body {
          border: none !important;
          box-shadow: none !important;
        }
        .album-section-page .pack-envelope__title {
          font-size: 1.5rem !important;
          letter-spacing: 0.14em !important;
        }
      `}</style>
      <div className="album-app" style={{ position: 'relative', zIndex: 2, background: 'transparent' }}>
        <header className="album-topbar">
          <div className="album-title-group">
            <span className="album-tag">COLECCIÓN MUSICAL · HOLO WEBGL</span>
            <h1>Álbum de Cartas</h1>
          </div>

          <div className="album-controls">
            <button
              type="button"
              className="album-btn album-theme-toggle"
              onClick={toggleTheme}
              aria-label={theme === 'light' ? 'Cambiar a modo noche' : 'Cambiar a modo día'}
            >
              {theme === 'light' ? 'Noche' : 'Día'}
            </button>
            <span className="album-stats" id="albumStats">Cartas: 0 / 0</span>
            <button type="button" className="album-btn album-btn--primary" id="openPackBtn">
              Abrir sobre
            </button>
            <button type="button" className="album-btn" id="backToStartBtn">
              ← Inicio
            </button>
          </div>
        </header>

        <nav
          id="albumSectionTabs"
          aria-label="Secciones del álbum"
          style={{
            display: 'flex',
            gap: '0.5rem',
            marginBottom: '0.85rem',
            flexWrap: 'wrap',
          }}
        >
          <button type="button" className="album-chip is-active" data-section="music">
            Música
          </button>
          <button type="button" className="album-chip" data-section="memes">
            ? Memes
          </button>
        </nav>

        <section className="album-toolbar" id="albumToolbar" aria-label="Filtros del álbum">
          <div className="album-filters" id="albumFilters">
            <button type="button" className="album-chip is-active" data-filter="all">Todas</button>
            <button type="button" className="album-chip" data-filter="unlocked">En el álbum</button>
            <button type="button" className="album-chip" data-filter="locked">Por descubrir</button>
          </div>
        </section>

        <main id="albumMainGridWrap">
          <div className="cards-grid" id="cardsGrid"></div>
        </main>

        <section
          id="memesComingSoon"
          style={{
            display: 'none',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
            minHeight: '320px',
            padding: '2.5rem 1.5rem',
            borderRadius: '20px',
            border: '1px dashed rgba(255, 255, 255, 0.22)',
            background: 'rgba(10, 14, 24, 0.65)',
            backdropFilter: 'blur(12px)',
            marginTop: '0.75rem',
            gap: '0.85rem',
          }}
        >
          <div
            style={{
              width: '76px',
              height: '104px',
              borderRadius: '14px',
              border: '1px dashed rgba(250, 204, 21, 0.55)',
              background: 'rgba(250, 204, 21, 0.08)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '2.2rem',
              fontWeight: 800,
              color: '#fde047',
            }}
            aria-hidden="true"
          >
            ?
          </div>
          <span className="album-tag">COLECCIÓN DE MEMES</span>
          <h2 style={{ margin: 0, fontSize: '1.5rem' }}>Próximamente</h2>
          <p style={{ margin: 0, maxWidth: '420px', opacity: 0.78, lineHeight: 1.5 }}>
            Estamos preparando esta nueva colección. Muy pronto podrás descubrir, coleccionar y abrir sobres de cartas de memes con efectos holográficos.
          </p>
        </section>
      </div>

      <div className="card-detail-modal pc-detail-modal" id="cardDetailModal" role="dialog" aria-modal="true" aria-label="Detalle de carta">
        <div className="card-detail-modal__backdrop"></div>
        <button type="button" className="card-detail-modal__close" id="closeDetailModalBtn" aria-label="Cerrar">✕</button>

        <div className="pc-detail-layout" id="detailWorkspace">
          <button
            type="button"
            className="mobile-side-tab mobile-side-tab--left"
            id="tabCardsBtn"
            aria-label="Volver a cartas"
          >
            <span>CARTAS</span>
          </button>

          <div className="mobile-stage-row">
            <div className="pc-detail-left mobile-drawer mobile-drawer--cards" id="cardsDrawer">
              <div
                className="pocket-stage pc-stack-stage"
                id="pocketStage"
                style={{ touchAction: 'none' }}
              >
                <button type="button" className="pocket-nav pocket-nav--prev" id="prevDetailCardBtn" aria-label="Carta anterior">‹</button>

                <div className="pocket-center-wrap pc-stack-front" id="pocketCenterWrap">
                  <div className="pocket-stars" id="pocketStars" aria-hidden="true"></div>
                  <div className="pocket-pop-box" id="pocketPopBox">
                    <div className="pocket-card-host" id="detailCardHost"></div>
                  </div>
                </div>

                <div className="pc-stack-back-group" id="backStackContainer" aria-label="Cartas siguientes"></div>

                <button type="button" className="pocket-nav pocket-nav--next" id="nextDetailCardBtn" aria-label="Carta siguiente">›</button>
              </div>

              <div className="pocket-dots" id="pocketDots" aria-label="Selector de cartas"></div>
            </div>

            <aside className="pc-detail-right mobile-drawer mobile-drawer--info" id="infoDrawer" aria-label="Información de la carta">
              <div className="pc-detail-info-box">
                <span className="pc-detail-badge" id="detailCardBadge">EN TU ÁLBUM</span>
                <h2 className="pc-detail-title" id="detailCardTitle"></h2>
                <p className="pc-detail-meta" id="detailCardMeta"></p>
                <blockquote className="pc-detail-quote" id="detailCardQuote"></blockquote>
                <p className="pc-detail-summary" id="detailCardSummary"></p>
                <div className="pc-detail-specs" id="detailCardSpecs"></div>
              </div>
            </aside>
          </div>

          <button
            type="button"
            className="mobile-side-tab mobile-side-tab--right"
            id="tabInfoBtn"
            aria-label="Ver información"
          >
            <span>INFO</span>
          </button>

          <div className="pc-detail-song-box mobile-music-bar">
            <span className="pc-detail-song-label" id="detailSongLabel">MÚSICA</span>
            <button type="button" className="card-song-pill" id="detailPlayBtn">▶ Fragmento</button>
          </div>
        </div>
      </div>

      <div className="pack-modal" id="packModal" role="dialog" aria-modal="true" aria-label="Sobre sorpresa">
        <div className="pack-modal__box pack-modal__box--v2">
          <div className="pack-modal__header">
            <div>
              <span className="album-tag">SOBRE SORPRESA</span>
              <h2 style={{ margin: '2px 0 0', fontSize: '1.1rem' }}>Centro de Sobres</h2>
            </div>
            <button type="button" className="album-btn" id="closePackModalBtn">Cerrar</button>
          </div>

          <div className="pack-tabs" id="packTabs" role="tablist" aria-label="Secciones del sobre">
            <button type="button" className="pack-tab is-active" data-pack-tab="open" role="tab">
              Abrir sobre
            </button>
            <button type="button" className="pack-tab" data-pack-tab="locked" role="tab">
              Por obtener <span className="pack-tab-count" id="packTabLockedCount">0</span>
            </button>
            <button type="button" className="pack-tab" data-pack-tab="owned" role="tab">
              Obtenidas <span className="pack-tab-count" id="packTabOwnedCount">0</span>
            </button>
          </div>

          <div className="pack-pane" id="packPaneOpen">
            <div className="pack-envelope-stage" id="packEnvelopeStage">
              <button
                type="button"
                className="pack-envelope"
                id="packEnvelopeBtn"
                aria-label="Rasgar y abrir sobre musical"
              >
                <span className="pack-envelope__flap">
                  <span className="pack-envelope__tear-line"></span>
                </span>
                <span className="pack-envelope__body">
                  <span className="pack-envelope__badge">COLECCIÓN MUSICAL</span>
                  <strong className="pack-envelope__title">SOBRE</strong>
                  <span id="packEnvelopeSub" style={{ fontSize: '0.78rem', opacity: 0.9, letterSpacing: '0.04em' }}>
                    3 cartas por descubrir
                  </span>
                  <span className="pack-envelope__cta" id="packEnvelopeCta">Clic para rasgar</span>
                </span>
              </button>
            </div>

            <div className="pack-reveal-header" id="packRevealHeader" style={{ display: 'none' }}>
              <span>Cartas reveladas</span>
              <button type="button" className="album-btn album-btn--primary" id="openAnotherPackBtn">
                Abrir otro sobre
              </button>
            </div>

            <div className="pack-pulls" id="packPulls" style={{ display: 'none' }}></div>
          </div>

          <div className="pack-pane" id="packPaneLocked" style={{ display: 'none' }}>
            <div className="pack-locked-list" id="packLockedList"></div>
          </div>

          <div className="pack-pane" id="packPaneOwned" style={{ display: 'none' }}>
            <p className="pack-owned-hint">Lista compacta del álbum con contador de copias. Toca cualquiera para verla en detalle.</p>
            <div className="pack-owned-list" id="packOwnedList"></div>
          </div>
        </div>
      </div>

      <audio id="snippetAudio"></audio>
    </div>
  )
}
