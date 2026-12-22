import { useEffect, useRef, useState } from 'react'
import { mountGalaxyBackground } from '../legacy/js/galaxy-bg.js'
import ParticleRays from './ParticleRays.jsx'
import { mountHoloCard } from '../legacy/js/holo-webgl.js'
import { CARD_LINKS } from '../config/cardLinks.js'
import '../legacy/styles/pack-modal-v2.css'

const STORAGE_KEY = 'strokes_music_album_unlocked_v4'
const CUSTOM_CARDS_KEY = 'sobres_musicales_custom_cards_v1'
const COUNTS_STORAGE_KEY = 'strokes_music_album_counts_v4'
const PACK_COOLDOWN_KEY = 'strokes_music_pack_next_open_v3'
const THEME_STORAGE_KEY = 'strokes_music_theme_v1'
const PACK_COOLDOWN_MS = 24 * 60 * 60 * 1000
const COLORFUL_STARS = ['#fde047', '#38bdf8', '#f472b6', '#a78bfa']
const MAX_VISIBLE_BACK_CARDS = 4

const PACK_TYPES = [
  {
    id: 'silver',
    name: 'Sobre Plateado',
    tier: 'Básico',
    desc: 'Cartas básicas de la colección musical',
    available: true,
    cardsPerPack: 3,
  },
  {
    id: 'gold',
    name: 'Sobre Dorado',
    tier: 'Legendario',
    desc: 'Cartas legendarias con foil especial',
    available: false,
    cardsPerPack: 3,
  },
  {
    id: 'diamond',
    name: 'Sobre Diamante',
    tier: 'Premium',
    desc: 'Las mejores cartas de toda la colección',
    available: false,
    cardsPerPack: 3,
  },
]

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
    rarityLabel: 'Básica',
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
    rarityLabel: 'Básica',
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
    rarityLabel: 'Básica',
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
    rarityLabel: 'Básica',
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
    rarityLabel: 'Básica',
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
  const [selectedPackType, setSelectedPackType] = useState('silver')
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
        if (getPackCooldownRemainingMs() <= 0) {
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
    const relockCardsForPack = (countToHide = 3) => {
      const ownedCards = MUSIC_CARDS.filter((c) => unlockedIds.has(c.id))
      if (ownedCards.length === 0) return
      const nonDefault = ownedCards.filter((c) => !c.unlockedByDefault).map((c) => c.id)
      const defaults = ownedCards.filter((c) => c.unlockedByDefault).map((c) => c.id)
      const shuffle = (arr) => {
        const copy = [...arr]
        for (let i = copy.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1))
          ;[copy[i], copy[j]] = [copy[j], copy[i]]
        }
        return copy
      }
      const ordered = [...shuffle(nonDefault), ...shuffle(defaults)]
      const toHide = ordered.slice(0, Math.min(countToHide, ordered.length))
      toHide.forEach((id) => {
        unlockedIds.delete(id)
      })
      saveUnlocked()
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
        img.style.height = '100%'
        img.style.aspectRatio = '5 / 7'
        img.style.display = 'block'
        img.style.objectFit = 'cover'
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

    const stopSnippetTimeWatch = () => {
      if (snippetAudio && snippetAudio._onSnippetTimeUpdate) {
        snippetAudio.removeEventListener('timeupdate', snippetAudio._onSnippetTimeUpdate)
        snippetAudio._onSnippetTimeUpdate = null
      }
      if (snippetAudio && snippetAudio._onSnippetMeta) {
        snippetAudio.removeEventListener('loadedmetadata', snippetAudio._onSnippetMeta)
        snippetAudio._onSnippetMeta = null
      }
    }

    const stopAudioImmediate = () => {
      stopSnippetTimer()
      stopSnippetTimeWatch()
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
        snippetAudio.volume = Math.max(0, Math.min(1, startVol + (clampedTarget - startVol) * eased))
        if (t < 1) volumeRaf = requestAnimationFrame(step)
        else {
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
      const isFullTrack = card.id === 'card-ayer-culie' || card.id === 'card-me-fui-de-vacaciones'
      const startSec = isFullTrack ? 0 : Number(card.snippetStart) || 0
      const durationSec = Number(card.snippetDuration) || 18
      const endSec = startSec + durationSec
      const fadeOutStartSec = Math.max(startSec + 0.5, endSec - FADE_OUT_SEC)

      stopSnippetTimer()
      stopSnippetTimeWatch()
      stopVolumeAnimation()
      isStoppingWithFade = false
      resetDetailPlayLabel()
      activeCardId = card.id

      const onAudioError = () => {
        if (activeCardId !== card.id) return
        stopAudioImmediate()
        if (detailSongLabel) {
          detailSongLabel.textContent = `AUDIO NO DISPONIBLE · ${card.name}`
          detailSongLabel.style.color = '#f87171'
        }
      }

      const onTimeUpdate = () => {
        if (activeCardId !== card.id || snippetAudio.paused) return
        if (isFullTrack) return
        if (snippetAudio.currentTime >= endSec) {
          stopAudioImmediate()
          return
        }
        if (snippetAudio.currentTime >= fadeOutStartSec && !isStoppingWithFade) {
          fadeOutAndStopAudio(card)
        }
      }

      const onMetaLoaded = () => {
        if (activeCardId !== card.id) return
        try {
          snippetAudio.currentTime = startSec
        } catch {
          // Ignorar seek inicial si el navegador lo bloquea
        }
      }

      snippetAudio._onSnippetTimeUpdate = onTimeUpdate
      snippetAudio._onSnippetMeta = onMetaLoaded
      snippetAudio.addEventListener('timeupdate', onTimeUpdate)
      snippetAudio.addEventListener('loadedmetadata', onMetaLoaded, { once: true })
      snippetAudio.addEventListener('error', onAudioError, { once: true })

      snippetAudio.preload = 'auto'
      snippetAudio.volume = 0.08
      snippetAudio.src = encodeURI(card.audioFile)
      snippetAudio.load()
      snippetAudio.onended = () => {
        if (activeCardId === card.id) stopAudioImmediate()
      }
      snippetAudio
        .play()
        .then(() => {
          if (document.hidden || activeCardId !== card.id) {
            stopAudioImmediate()
            return
          }
          if (currentDetail && currentDetail.id === card.id) {
            if (detailPlayBtn) detailPlayBtn.textContent = '❚❚ Pausar'
            updateDetailSongStatus(card, true)
          }
          fadeVolumeTo(TARGET_VOLUME, Math.min(FADE_IN_SEC, isFullTrack ? 1.5 : durationSec * 0.35))
        })
        .catch(onAudioError)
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
      if (slideRaf) cancelAnimationFrame(slideRaf)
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
        const targetIdx = (startIndex + i + 1) % total
        const backCard = MUSIC_CARDS[targetIdx]
        const backUnlocked = unlockedIds.has(backCard.id)
        slotObj.targetIdx = targetIdx
        slotObj.btn.style.display = backUnlocked ? 'block' : 'none'
        slotObj.btn.style.borderColor = backCard.foilColor || 'rgba(255,255,255,0.28)'
        const encodedSrc = encodeURI(backCard.image)
        if (!slotObj.img.src.endsWith(encodedSrc)) slotObj.img.src = encodedSrc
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
      wrap.dataset.cardId = card.id
      wrap.style.display = 'none'
      wrap.style.justifyContent = 'center'
      wrap.style.alignItems = 'center'
      const unmount = mountHoloCard(wrap, {
        image: card.image,
        alt: card.name,
        preset: card.preset,
        foilColor: card.foilColor,
        width: getDetailCardWidth(),
        radius: 15,
        tiltMax: window.innerWidth <= 768 ? 6 : 12,
        hoverScale: 1.02,
        idle: true,
        shadow: false,
      })
      tuneImagesImmediate(wrap)
      detailCardHost?.appendChild(wrap)
      wrap.addEventListener('pointermove', (e) => {
        const rect = wrap.getBoundingClientRect()
        if (!rect.width || !rect.height) return
        const px = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width))
        const py = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height))
        const rx = ((0.5 - py) * 16).toFixed(2)
        const ry = ((px - 0.5) * 16).toFixed(2)
        wrap.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`)
        wrap.style.setProperty('--my', `${(py * 100).toFixed(1)}%`)
        wrap.style.setProperty('--rx', `${rx}deg`)
        wrap.style.setProperty('--ry', `${ry}deg`)
        wrap.classList.add('is-hovered')
      })
      wrap.addEventListener('pointerleave', () => {
        wrap.classList.remove('is-hovered')
        wrap.style.setProperty('--mx', '50%')
        wrap.style.setProperty('--my', '50%')
        wrap.style.setProperty('--rx', '0deg')
        wrap.style.setProperty('--ry', '0deg')
      })
      entry = { wrap, unmount }
      detailSlots.set(card.id, entry)
      return entry
    }

    const mountCenterDetailCard = (card, direction = 0) => {
      if (!detailCardHost || !card) return
      detailCardHost.style.setProperty('--hc-border', card.foilColor || '#fde047')
      detailSlots.forEach((entry, id) => {
        entry.wrap.style.display = id === card.id ? 'flex' : 'none'
      })
      const activeEntry = getOrCreateDetailSlot(card)
      activeEntry.wrap.style.display = 'flex'
      const activeCanvas = activeEntry.wrap.querySelector('canvas')
      if (activeCanvas) {
        activeCanvas.style.opacity = '1'
        activeCanvas.style.visibility = 'visible'
      }
      requestAnimationFrame(() => {
        activeEntry.wrap.dispatchEvent(new Event('pointermove', { bubbles: true }))
      })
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
      if (detailCardQuote) detailCardQuote.textContent = isUnlocked ? (card.quote || '') : ''
      if (detailCardSummary) {
        detailCardSummary.textContent = isUnlocked
          ? (card.summary || '')
          : 'Abre sobres para descubrir qué canción se esconde aquí.'
      }
      if (detailCardSpecs) {
        detailCardSpecs.innerHTML = `
          <div class="pc-detail-spec"><span>Pista</span><strong>${card.track || '-'}</strong></div>
          <div class="pc-detail-spec"><span>Duración</span><strong>${card.duration || '-'}</strong></div>
          <div class="pc-detail-spec"><span>HP</span><strong>${card.hp}</strong></div>
          <div class="pc-detail-spec"><span>Rareza</span><strong>${card.rarityLabel || 'Básica'}</strong></div>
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
          if (shouldAutoPlay) startSnippetForCard(card)
          else {
            const isPlaying = activeCardId === card.id && snippetAudio && !snippetAudio.paused
            detailPlayBtn.textContent = isPlaying ? '❚❚ Pausar' : '▶ Fragmento'
            updateDetailSongStatus(card, isPlaying)
          }
        } else {
          stopAudioImmediate()
          detailPlayBtn.style.display = 'none'
          if (detailSongLabel) {
            detailSongLabel.textContent = 'MÚSICA · BLOQUEADA'
            detailSongLabel.style.color = '#94a3b8'
          }
        }
      }
    }

    const openCardDetailById = (cardId) => {
      if (!detailModal || !unlockedIds.has(cardId)) return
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
      holoHost.className = 'card-tilt-3d'
      holoHost.dataset.cardId = card.id
      holoHost.style.display = 'flex'
      holoHost.style.justifyContent = 'center'
      holoHost.style.width = '100%'
      holoHost.addEventListener('click', () => openCardDetailById(card.id))
      slot.addEventListener('pointermove', (e) => {
        const rect = slot.getBoundingClientRect()
        if (!rect.width || !rect.height) return
        const px = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width))
        const py = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height))
        const rx = ((0.5 - py) * 16).toFixed(2)
        const ry = ((px - 0.5) * 16).toFixed(2)
        slot.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`)
        slot.style.setProperty('--my', `${(py * 100).toFixed(1)}%`)
        slot.style.setProperty('--rx', `${rx}deg`)
        slot.style.setProperty('--ry', `${ry}deg`)
        slot.classList.add('is-hovered')
      })
      slot.addEventListener('pointerleave', () => {
        slot.classList.remove('is-hovered')
        slot.style.setProperty('--mx', '50%')
        slot.style.setProperty('--my', '50%')
        slot.style.setProperty('--rx', '0deg')
        slot.style.setProperty('--ry', '0deg')
      })
      const meta = document.createElement('div')
      meta.className = 'card-meta-footer'
      const label = document.createElement('span')
      label.className = 'card-meta-label'
      meta.appendChild(label)
      slot.appendChild(holoHost)
      slot.appendChild(meta)
      const isMobileGrid = window.innerWidth <= 768
      const gridCardWidth = isMobileGrid ? Math.max(135, Math.floor((window.innerWidth - 48) / 2)) : 255
      let unmount = () => {}
      if (isMobileGrid) {
        const img = document.createElement('img')
        img.src = encodeURI(card.image)
        img.alt = card.name
        img.loading = 'eager'
        img.decoding = 'async'
        img.style.width = '100%'
        img.style.height = 'auto'
        img.style.aspectRatio = '5 / 7'
        img.style.display = 'block'
        img.style.borderRadius = '14px'
        img.style.objectFit = 'cover'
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
          idle: true,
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
          : 'Carta sorpresa · ?'
        entry.label.title = entry.label.textContent
        if (!gridEl.querySelector(`[data-card-id="${card.id}"]`)) fragment.appendChild(entry.slot)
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
      const isAvailablePack = packEnvelopeBtn && !packEnvelopeBtn.classList.contains('is-coming-soon')
      const isComplete = lockedCount === 0
      const remainingMs = getPackCooldownRemainingMs()
      const isCoolingDown = remainingMs > 0
      const isDisabled = !isAvailablePack || isCoolingDown
      const displayMs = remainingMs

      if (packEnvelopeBtn) {
        packEnvelopeBtn.disabled = isDisabled
        packEnvelopeBtn.style.opacity = !isAvailablePack ? '0.96' : (isDisabled ? '0.78' : '1')
        packEnvelopeBtn.style.cursor = !isAvailablePack ? 'default' : (isDisabled ? 'not-allowed' : 'pointer')
      }
      if (packEnvelopeSubEl && isAvailablePack) {
        if (isCoolingDown) {
          packEnvelopeSubEl.innerHTML = `<span style="display:block;margin-bottom:0.25rem;">Próximo sobre en</span>${renderTimerBoxes(displayMs)}`
        } else if (isComplete) {
          packEnvelopeSubEl.innerHTML = `<span style="display:block;margin-bottom:0.25rem;">Álbum completo · Se ocultarán 3 cartas al abrir</span>${renderTimerBoxes(0)}`
        } else {
          packEnvelopeSubEl.innerHTML = `<span style="display:block;margin-bottom:0.25rem;">Salen ${Math.min(3, lockedCount)} cartas básicas</span>${renderTimerBoxes(0)}`
        }
      }
      if (packEnvelopeCtaEl && packEnvelopeBtn && !packEnvelopeBtn.classList.contains('is-coming-soon')) {
        packEnvelopeCtaEl.textContent = isCoolingDown
          ? `Espera ${formatCooldown(remainingMs)}`
          : 'Desliza de un costado para rasgar →'
      }
      if (openAnotherPackBtn) {
        openAnotherPackBtn.disabled = isCoolingDown
        openAnotherPackBtn.style.display = ''
        openAnotherPackBtn.textContent = isCoolingDown ? formatCooldown(remainingMs) : 'Abrir otro sobre'
      }
      if (openPackBtn) {
        openPackBtn.textContent = isCoolingDown ? formatCooldown(remainingMs) : 'Abrir sobre'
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
          done.innerHTML = `<strong class="pack-complete-title">¡Colección básica completa!</strong><span class="pack-complete-sub">Ya tienes las ${MUSIC_CARDS.length}/${MUSIC_CARDS.length} cartas. Pronto llegarán el Sobre Dorado y el Sobre Diamante.</span>`
          packLockedList.appendChild(done)
        } else {
          lockedCards.forEach(() => {
            const row = document.createElement('div')
            row.className = 'pack-locked-card'
            row.innerHTML = `
              <div class="pack-locked-silhouette" aria-hidden="true">?</div>
              <div class="pack-locked-info">
                <strong>Carta sorpresa</strong>
                <span>Disponible en el Sobre Plateado</span>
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
          empty.innerHTML = '<strong>Aún no tienes cartas</strong><span>Abre un sobre para descubrir tus cartas.</span>'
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
      let lockedCards = MUSIC_CARDS.filter((c) => !unlockedIds.has(c.id))
      if (lockedCards.length === 0) {
        relockCardsForPack(3)
        lockedCards = MUSIC_CARDS.filter((c) => !unlockedIds.has(c.id))
      }
      const pool = lockedCards.length > 0 ? [...lockedCards] : [...MUSIC_CARDS]
      for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1))
        ;[pool[i], pool[j]] = [pool[j], pool[i]]
      }
      // Siempre salen hasta 3 cartas al abrir el sobre
      const pulled = pool.slice(0, Math.min(3, pool.length))
      let changed = false
      const isMobile = window.innerWidth <= 768

      pulled.forEach((pulledCard, idx) => {
        const wasAlreadyUnlocked = unlockedIds.has(pulledCard.id)
        if (!wasAlreadyUnlocked) {
          unlockedIds.add(pulledCard.id)
          changed = true
        }
        cardCounts[pulledCard.id] = (Number(cardCounts[pulledCard.id] || 0) || 0) + 1
        const copies = cardCounts[pulledCard.id]

        const item = document.createElement('article')
        item.className = 'pack-pull-card'
        item.style.animationDelay = `${idx * 110}ms`
        item.style.setProperty('--hc-border', pulledCard.foilColor || '#fde047')
        item.addEventListener('click', () => {
          packModal?.classList.remove('is-open')
          clearPackPulls()
          openCardDetailById(pulledCard.id)
        })

        const badge = document.createElement('span')
        badge.className = `pack-pull-badge ${wasAlreadyUnlocked ? 'is-dup' : 'is-new'}`
        badge.textContent = wasAlreadyUnlocked ? `REPETIDA · ×${copies}` : 'NUEVA'

        const cardHost = document.createElement('div')
        cardHost.className = 'pack-pull-card-host'
        cardHost.dataset.cardId = pulledCard.id

        const title = document.createElement('strong')
        title.className = 'pack-pull-title'
        title.textContent = pulledCard.name

        const sub = document.createElement('span')
        sub.className = 'pack-pull-sub'
        sub.textContent = `${pulledCard.artist} · HP ${pulledCard.hp} · Toca para abrir`

        item.appendChild(badge)
        item.appendChild(cardHost)
        item.appendChild(title)
        item.appendChild(sub)
        packPullsEl.appendChild(item)

        if (isMobile) {
          const img = document.createElement('img')
          img.className = 'pack-pull-img'
          img.src = encodeURI(pulledCard.image)
          img.alt = pulledCard.name
          img.loading = 'eager'
          img.decoding = 'async'
          img.style.border = `2px solid ${pulledCard.foilColor || '#fde047'}`
          cardHost.appendChild(img)
        } else {
          const unmount = mountHoloCard(cardHost, {
            image: pulledCard.image,
            alt: pulledCard.name,
            preset: pulledCard.preset,
            foilColor: pulledCard.foilColor,
            width: 185,
            radius: 13,
            tiltMax: 12,
            hoverScale: 1.03,
            idle: true,
            shadow: false,
          })
          tuneImagesImmediate(cardHost)
          packCleanups.push(unmount)
        }
      })

      if (changed) saveUnlocked()
      saveCounts()
      startPackCooldown()
      renderAlbum()
      renderPackTabsData()

      if (packEnvelopeStage) packEnvelopeStage.style.display = 'none'
      if (packRevealHeader) packRevealHeader.style.display = 'flex'
      if (packPullsEl) packPullsEl.style.display = 'grid'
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

    const packTearCutEl = root.querySelector('#packTearCut')
    const packTearHandleEl = root.querySelector('#packTearHandle')
    let isTearing = false
    let tearStartX = 0
    let tearProgress = 0
    let tearWidth = 1

    const resetTearVisual = () => {
      tearProgress = 0
      if (packTearCutEl) packTearCutEl.style.width = '0%'
      if (packTearHandleEl) packTearHandleEl.style.left = '0%'
      packEnvelopeBtn?.classList.remove('is-tearing')
    }

    const triggerPackRip = () => {
      if (isPackOpening || getPackCooldownRemainingMs() > 0) return
      isPackOpening = true
      isTearing = false
      if (packTearCutEl) packTearCutEl.style.width = '100%'
      if (packTearHandleEl) packTearHandleEl.style.left = '100%'
      packEnvelopeBtn?.classList.remove('is-tearing')
      packEnvelopeBtn?.classList.add('is-ripping')
      setTimeout(() => {
        isPackOpening = false
        resetTearVisual()
        revealPackCards()
      }, 680)
    }

    const onEnvelopePointerDown = (e) => {
      if (!packEnvelopeBtn || isPackOpening || getPackCooldownRemainingMs() > 0) return
      if (packEnvelopeBtn.disabled) return
      const rect = packEnvelopeBtn.getBoundingClientRect()
      tearWidth = Math.max(120, rect.width - 36)
      tearStartX = e.clientX
      isTearing = true
      tearProgress = 0
      packEnvelopeBtn.classList.add('is-tearing')
      try {
        packEnvelopeBtn.setPointerCapture?.(e.pointerId)
      } catch {
        // Ignorar
      }
    }

    const onEnvelopePointerMove = (e) => {
      if (!isTearing || !packEnvelopeBtn) return
      const dx = Math.abs(e.clientX - tearStartX)
      tearProgress = Math.max(0, Math.min(1, dx / tearWidth))
      const pct = `${Math.round(tearProgress * 100)}%`
      if (packTearCutEl) packTearCutEl.style.width = pct
      if (packTearHandleEl) packTearHandleEl.style.left = pct
      if (tearProgress >= 0.58) {
        triggerPackRip()
      }
    }

    const onEnvelopePointerUp = (e) => {
      if (!isTearing) return
      isTearing = false
      try {
        packEnvelopeBtn?.releasePointerCapture?.(e.pointerId)
      } catch {
        // Ignorar
      }
      if (tearProgress >= 0.58) {
        triggerPackRip()
      } else {
        resetTearVisual()
      }
    }

    const onEnvelopeClick = (e) => {
      // No abrir con un clic simple: solo se rasga deslizando de un costado
      e.preventDefault()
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

    sectionTabsEl?.addEventListener('click', onSectionClick)
    filtersEl?.addEventListener('click', onFilterClick)
    prevDetailCardBtn?.addEventListener('click', () => stepUnlockedIndex(-1))
    nextDetailCardBtn?.addEventListener('click', () => stepUnlockedIndex(1))
    tabCardsBtn?.addEventListener('click', () => setActivePane('cards'))
    tabInfoBtn?.addEventListener('click', () => setActivePane('info'))

    let isSwipingCards = false
    let isHorizontalSwipe = false
    let swipeStartX = 0
    let swipeStartY = 0
    let swipeDeltaX = 0
    let justSwiped = false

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
        if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) isHorizontalSwipe = true
        else if (Math.abs(dy) > 14 && Math.abs(dy) > Math.abs(dx) * 1.3) {
          isSwipingCards = false
          pocketPopBoxEl?.classList.remove('is-dragging')
          return
        } else return
      }
      swipeDeltaX = dx
      if (!swipeRaf) {
        swipeRaf = requestAnimationFrame(() => {
          swipeRaf = 0
          if (!pocketPopBoxEl) return
          const maxShift = window.innerWidth <= 768 ? 28 : 64
          const clampedX = Math.max(-maxShift, Math.min(maxShift, swipeDeltaX * 0.5))
          pocketPopBoxEl.style.transform = `translate3d(${clampedX}px, 0, 0) rotate(${(clampedX / maxShift) * 4}deg)`
        })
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
        setTimeout(() => (justSwiped = false), 120)
      }
      if (didHorizontalSwipe && swipeDeltaX < -38) stepUnlockedIndex(1)
      else if (didHorizontalSwipe && swipeDeltaX > 38) stepUnlockedIndex(-1)
      else if (pocketPopBoxEl) {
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
      backdropPointerDown = e.target === detailModal || e.target.classList.contains('card-detail-modal__backdrop')
    }
    const onDetailClick = (e) => {
      if (justSwiped) return
      if (backdropPointerDown && (e.target === detailModal || e.target.classList.contains('card-detail-modal__backdrop'))) {
        closeCardDetail()
      }
      backdropPointerDown = false
    }
    const onDetailPlayClick = () => toggleDetailSnippet(getCurrentDetailCard())
    const onKeyDown = (e) => {
      if (!detailModal?.classList.contains('is-open')) return
      if (e.key === 'Escape') closeCardDetail()
      else if (e.key === 'ArrowLeft') stepUnlockedIndex(-1)
      else if (e.key === 'ArrowRight') stepUnlockedIndex(1)
    }
    const onVisibilityChange = () => {
      if (document.hidden) stopAudioImmediate()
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
    window.addEventListener('pagehide', stopAudioImmediate)
    openPackBtn?.addEventListener('click', openMysteryPack)
    closePackModalBtn?.addEventListener('click', onClosePack)
    packEnvelopeBtn?.addEventListener('click', onEnvelopeClick)
    packEnvelopeBtn?.addEventListener('pointerdown', onEnvelopePointerDown)
    packEnvelopeBtn?.addEventListener('pointermove', onEnvelopePointerMove)
    packEnvelopeBtn?.addEventListener('pointerup', onEnvelopePointerUp)
    packEnvelopeBtn?.addEventListener('pointercancel', onEnvelopePointerUp)
    openAnotherPackBtn?.addEventListener('click', resetPackToClosedEnvelope)
    packTabsEl?.addEventListener('click', onPackTabClick)
    backBtn?.addEventListener('click', onBackClick)

    window.__relock3Cards = () => {
      relockCardsForPack(3)
      renderAlbum()
      renderPackTabsData()
    }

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
      detailSlots.forEach((entry) => entry.unmount?.())
      detailSlots.clear()
      mountedCards.forEach((entry) => entry.unmount?.())
      mountedCards.clear()
      sectionTabsEl?.removeEventListener('click', onSectionClick)
      filtersEl?.removeEventListener('click', onFilterClick)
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
      window.removeEventListener('pagehide', stopAudioImmediate)
      openPackBtn?.removeEventListener('click', openMysteryPack)
      closePackModalBtn?.removeEventListener('click', onClosePack)
      packEnvelopeBtn?.removeEventListener('click', onEnvelopeClick)
      packEnvelopeBtn?.removeEventListener('pointerdown', onEnvelopePointerDown)
      packEnvelopeBtn?.removeEventListener('pointermove', onEnvelopePointerMove)
      packEnvelopeBtn?.removeEventListener('pointerup', onEnvelopePointerUp)
      packEnvelopeBtn?.removeEventListener('pointercancel', onEnvelopePointerUp)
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
      density: isMobile ? 0.65 : 0.72,
      glowIntensity: isMobile ? 0.65 : 0.45,
      flareIntensity: isMobile ? 1.25 : 0.95,
      starSpeed: isMobile ? 0.35 : 0.25,
      starSize: isMobile ? 1.55 : 1.15,
      starColors: COLORFUL_STARS,
      saturation: 0.95,
      twinkleIntensity: 0.32,
      speed: 0.85,
      rotationSpeed: 0.05,
      layers: isMobile ? 2 : 2,
      direction: 'forward',
      mouseInteraction: false,
      mouseRepulsion: false,
      repulsionStrength: 0,
      clickWarp: false,
      hueShift: 140,
      opacity: 1,
      dpr: isMobile ? 1.25 : 1,
    })

    return () => {
      unmountGalaxy()
    }
  }, [theme])

  const activePackMeta = PACK_TYPES.find((p) => p.id === selectedPackType) || PACK_TYPES[0]

  return (
    <div className={`album-section-page ${theme === 'light' ? 'is-light-theme' : 'is-dark-theme'}`} ref={rootRef}>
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

      <div className="album-app" style={{ position: 'relative', zIndex: 2, background: 'transparent' }}>
        <header className="album-topbar album-topbar--split">
          <div className="album-topbar__left">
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
              <span className="album-stats" id="albumStats">Cartas: 2 / {MUSIC_CARDS.length}</span>
              <button type="button" className="album-btn album-btn--primary" id="openPackBtn">
                Abrir sobre
              </button>
              <button type="button" className="album-btn" id="backToStartBtn">
                ← Inicio
              </button>
            </div>
          </div>

          <nav
            id="albumSectionTabs"
            className="album-section-tabs"
            aria-label="Secciones del álbum"
          >
            <button type="button" className="album-chip is-active" data-section="music">
              Música
            </button>
            <button type="button" className="album-chip" data-section="memes">
              ? Memes
            </button>
          </nav>
        </header>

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
          <button type="button" className="mobile-side-tab mobile-side-tab--left" id="tabCardsBtn" aria-label="Volver a cartas">
            <span>CARTAS</span>
          </button>

          <div className="mobile-stage-row">
            <div className="pc-detail-left mobile-drawer mobile-drawer--cards" id="cardsDrawer">
              <div className="pocket-stage pc-stack-stage" id="pocketStage" style={{ touchAction: 'none' }}>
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

          <button type="button" className="mobile-side-tab mobile-side-tab--right" id="tabInfoBtn" aria-label="Ver información">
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
              <span className="album-tag">SOBRE SORPRESA · 3 CATEGORÍAS</span>
              <h2 style={{ margin: '2px 0 0', fontSize: '1.15rem' }}>Centro de Sobres</h2>
            </div>
            <button type="button" className="album-btn" id="closePackModalBtn">Cerrar</button>
          </div>

          {/* Apartado de los 3 tipos de sobres: Plateado, Dorado y Diamante */}
          <div className="pack-tiers-grid" role="group" aria-label="Tipos de sobres disponibles">
            {PACK_TYPES.map((pack) => (
              <button
                key={pack.id}
                type="button"
                className={`pack-tier-card pack-tier-card--${pack.id} ${selectedPackType === pack.id ? 'is-selected' : ''} ${!pack.available ? 'is-locked' : ''}`}
                onClick={() => setSelectedPackType(pack.id)}
              >
                <span className="pack-tier-badge">{pack.available ? pack.tier : 'Próximamente'}</span>
                <strong className="pack-tier-name">{pack.name}</strong>
                <span className="pack-tier-desc">{pack.desc}</span>
              </button>
            ))}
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
                className={`pack-envelope pack-envelope--${activePackMeta.id} ${!activePackMeta.available ? 'is-coming-soon' : ''}`}
                id="packEnvelopeBtn"
                aria-label={
                  activePackMeta.available
                    ? `Rasgar y abrir ${activePackMeta.name}`
                    : `${activePackMeta.name} - Próximamente`
                }
                disabled={!activePackMeta.available}
              >
                <span className="pack-envelope__crimp pack-envelope__crimp--left" aria-hidden="true"></span>
                <span className="pack-envelope__crimp pack-envelope__crimp--right" aria-hidden="true"></span>
                <span className="pack-envelope__sheen" aria-hidden="true"></span>
                {activePackMeta.available && (
                  <>
                    <span className="pack-tear-line" id="packTearLine" aria-hidden="true">
                      <span className="pack-tear-cut" id="packTearCut"></span>
                      <span className="pack-tear-handle" id="packTearHandle">⟶</span>
                    </span>
                  </>
                )}
                <span className="pack-envelope__body">
                  <span className="pack-envelope__badge">
                    {activePackMeta.available
                      ? `${activePackMeta.name.toUpperCase()} · ${activePackMeta.tier.toUpperCase()}`
                      : `PRÓXIMAMENTE · ${activePackMeta.tier.toUpperCase()}`}
                  </span>
                  <strong className="pack-envelope__title">{activePackMeta.name.toUpperCase()}</strong>
                  {activePackMeta.available ? (
                    <>
                      <span id="packEnvelopeSub" style={{ fontSize: '0.82rem', fontWeight: 600 }}>
                        Salen 3 cartas básicas
                      </span>
                      <span className="pack-envelope__cta" id="packEnvelopeCta">
                        Desliza de un costado para rasgar →
                      </span>
                    </>
                  ) : (
                    <>
                      <span className="pack-envelope__soon-desc">{activePackMeta.desc}</span>
                      <span className="pack-envelope__cta pack-envelope__cta--soon">
                        Próximamente · No disponible
                      </span>
                    </>
                  )}
                </span>
              </button>
            </div>

            {activePackMeta.available && (
              <>
                <div className="pack-reveal-header" id="packRevealHeader" style={{ display: 'none' }}>
                  <span>Cartas reveladas</span>
                  <button type="button" className="album-btn album-btn--primary" id="openAnotherPackBtn">
                    Abrir otro sobre
                  </button>
                </div>

                <div className="pack-pulls" id="packPulls" style={{ display: 'none' }}></div>
              </>
            )}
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
