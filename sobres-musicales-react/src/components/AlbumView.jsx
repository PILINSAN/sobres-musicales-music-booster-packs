import { useEffect, useRef } from 'react'
import { mountGalaxyBackground } from '../legacy/js/galaxy-bg.js'
import { mountHoloCard } from '../legacy/js/holo-webgl.js'
import { CARD_LINKS } from '../config/cardLinks.js'

const STORAGE_KEY = 'strokes_music_album_unlocked_v1'
const COLORFUL_STARS = ['#fde047', '#38bdf8', '#f472b6', '#a78bfa']
const MAX_VISIBLE_BACK_CARDS = 4

const MUSIC_CARDS = [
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
]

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

  useEffect(() => {
    const root = rootRef.current
    if (!root) return

    const gridEl = root.querySelector('#cardsGrid')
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
          if (Array.isArray(parsed) && parsed.length > 0) return new Set(parsed)
        }
      } catch {
        // Predeterminados
      }
      return new Set(MUSIC_CARDS.filter((c) => c.unlockedByDefault).map((c) => c.id))
    }

    let currentFilter = 'all'
    let unlockedIds = loadUnlocked()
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
        img.decoding = 'sync'
        img.style.transition = 'none'
        img.style.opacity = '1'
        img.style.visibility = 'visible'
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

        slotObj.targetIdx = targetIdx
        slotObj.btn.style.display = 'block'
        slotObj.btn.style.borderColor = backCard.foilColor || 'rgba(255,255,255,0.28)'
        slotObj.btn.setAttribute('aria-label', `Ir a ${backCard.name}`)
        slotObj.btn.title = `Ver ${backCard.name}`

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

      MUSIC_CARDS.forEach((c) => {
        const entry = getOrCreateDetailSlot(c)
        entry.wrap.style.display = c.id === card.id ? 'flex' : 'none'
      })

      animateSmoothCardSwap(direction)
    }

    const renderCardInfoPanel = (card, isUnlocked, total) => {
      if (detailCardBadge) {
        detailCardBadge.textContent = isUnlocked ? 'EN TU ÁLBUM' : 'POR DESCUBRIR'
        detailCardBadge.style.borderColor = card.foilColor || '#fde047'
        detailCardBadge.style.color = card.foilColor || '#fde047'
      }
      if (detailCardTitle) detailCardTitle.textContent = card.name
      if (detailCardMeta) {
        detailCardMeta.textContent = `${card.artist} · ${card.album} (${card.year}) · ${carouselIndex + 1}/${total}`
      }
      if (detailCardQuote) {
        detailCardQuote.textContent = card.quote || ''
      }
      if (detailCardSummary) {
        detailCardSummary.textContent = card.summary || ''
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
        if (pocketDotsEl.childElementCount !== total) {
          pocketDotsEl.innerHTML = ''
          MUSIC_CARDS.forEach((c, idx) => {
            const dot = document.createElement('button')
            dot.type = 'button'
            dot.className = 'pocket-dot'
            dot.setAttribute('aria-label', `Ver ${c.name}`)
            dot.addEventListener('click', () => goToCarouselIndex(idx, idx > carouselIndex ? 1 : -1, true))
            pocketDotsEl.appendChild(dot)
          })
        }
        pocketDotsEl.querySelectorAll('.pocket-dot').forEach((dot, idx) => {
          dot.classList.toggle('is-active', idx === carouselIndex)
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
            detailSongLabel.textContent = `MÚSICA · ${card.name} (BLOQUEADA)`
            detailSongLabel.style.color = '#94a3b8'
          }
        }
      }
    }

    const openCardDetailById = (cardId) => {
      if (!detailModal) return
      const idx = MUSIC_CARDS.findIndex((c) => c.id === cardId)
      carouselIndex = idx >= 0 ? idx : 0
      setActivePane('cards')
      MUSIC_CARDS.forEach((c) => getOrCreateDetailSlot(c))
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

      const gridCardWidth = window.innerWidth >= 769 ? 255 : 205

      const unmount = mountHoloCard(holoHost, {
        image: card.image,
        alt: card.name,
        preset: card.preset,
        foilColor: card.foilColor,
        width: gridCardWidth,
        radius: 14,
        tiltMax: window.innerWidth <= 768 ? 8 : 14,
        hoverScale: 1.04,
        idle: false,
        shadow: false,
      })

      tuneImagesImmediate(holoHost)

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
      if (statsEl) statsEl.textContent = `Cartas: ${unlockedIds.size} / ${MUSIC_CARDS.length}`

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
        entry.label.textContent = isUnlocked ? `${card.name} · HP ${card.hp}` : `Por sacar · ${card.name}`
        entry.label.title = entry.label.textContent

        if (!gridEl.querySelector(`[data-card-id="${card.id}"]`)) {
          fragment.appendChild(entry.slot)
        }
      })

      if (fragment.childNodes.length > 0) gridEl.appendChild(fragment)
    }

    const openMysteryPack = () => {
      if (!packModal || !packPullsEl) return
      clearPackPulls()
      const shuffled = [...MUSIC_CARDS].sort(() => Math.random() - 0.5).slice(0, 2)
      let changed = false

      shuffled.forEach((pulledCard) => {
        const wasNew = !unlockedIds.has(pulledCard.id)
        if (wasNew) {
          unlockedIds.add(pulledCard.id)
          changed = true
        }

        const item = document.createElement('div')
        item.style.display = 'flex'
        item.style.flexDirection = 'column'
        item.style.alignItems = 'center'
        item.style.gap = '8px'
        item.style.setProperty('--hc-border', pulledCard.foilColor || '#fde047')

        const cardHost = document.createElement('div')
        cardHost.style.cursor = 'pointer'
        cardHost.addEventListener('click', () => {
          packModal.classList.remove('is-open')
          clearPackPulls()
          openCardDetailById(pulledCard.id)
        })

        const tag = document.createElement('span')
        tag.style.fontSize = '0.74rem'
        tag.style.fontWeight = '700'
        tag.style.color = wasNew ? '#facc15' : '#94a3b8'
        tag.textContent = wasNew ? `NUEVA · ${pulledCard.name}` : `REPETIDA · ${pulledCard.name}`

        item.appendChild(cardHost)
        item.appendChild(tag)
        packPullsEl.appendChild(item)

        const unmount = mountHoloCard(cardHost, {
          image: pulledCard.image,
          alt: pulledCard.name,
          preset: pulledCard.preset,
          foilColor: pulledCard.foilColor,
          width: 185,
          radius: 13,
          tiltMax: 14,
          hoverScale: 1.04,
          idle: false,
          shadow: false,
        })
        tuneImagesImmediate(cardHost)
        packCleanups.push(unmount)
      })

      if (changed) saveUnlocked()
      renderAlbum()
      packModal.classList.add('is-open')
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

    const onPrevClick = () => goToCarouselIndex(carouselIndex - 1, -1, true)
    const onNextClick = () => goToCarouselIndex(carouselIndex + 1, 1, true)
    const onTabCardsClick = () => setActivePane('cards')
    const onTabInfoClick = () => setActivePane('info')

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
        goToCarouselIndex(carouselIndex + 1, 1, true)
      } else if (didHorizontalSwipe && swipeDeltaX > 38) {
        goToCarouselIndex(carouselIndex - 1, -1, true)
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
      else if (e.key === 'ArrowLeft') goToCarouselIndex(carouselIndex - 1, -1, true)
      else if (e.key === 'ArrowRight') goToCarouselIndex(carouselIndex + 1, 1, true)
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
    backBtn?.addEventListener('click', onBackClick)

    preloadAlbumImages()
    renderAlbum()

    const isMobile = window.innerWidth <= 768
    const unmountGalaxy = galaxyHost
      ? mountGalaxyBackground(galaxyHost, {
          density: isMobile ? 0.5 : 0.9,
          glowIntensity: 0.25,
          flareIntensity: 1.0,
          starSpeed: 0.45,
          starSize: 1,
          starColors: COLORFUL_STARS,
          saturation: 0.9,
          twinkleIntensity: 0.3,
          speed: 1,
          rotationSpeed: 0.08,
          layers: isMobile ? 2 : 3,
          direction: 'forward',
          mouseInteraction: false,
          mouseRepulsion: false,
          repulsionStrength: 0,
          clickWarp: false,
          hueShift: 140,
          opacity: 1,
          dpr: 1,
        })
      : () => {}

    return () => {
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
      unmountGalaxy()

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
      backBtn?.removeEventListener('click', onBackClick)
    }
  }, [onBackToInicio])

  return (
    <div className="album-section-page" ref={rootRef}>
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

      <div className="album-app" style={{ position: 'relative', zIndex: 2, background: 'transparent' }}>
        <header className="album-topbar">
          <div className="album-title-group">
            <span className="album-tag">COLECCIÓN MUSICAL · HOLO WEBGL</span>
            <h1>Álbum de Cartas</h1>
          </div>

          <div className="album-controls">
            <span className="album-stats" id="albumStats">Cartas: 0 / 0</span>
            <button type="button" className="album-btn album-btn--primary" id="openPackBtn">
              ◈ Abrir sobre
            </button>
            <button type="button" className="album-btn" id="backToStartBtn">
              ← Inicio
            </button>
          </div>
        </header>

        <section className="album-toolbar" aria-label="Filtros del álbum">
          <div className="album-filters" id="albumFilters">
            <button type="button" className="album-chip is-active" data-filter="all">Todas</button>
            <button type="button" className="album-chip" data-filter="unlocked">En el álbum</button>
            <button type="button" className="album-chip" data-filter="locked">Por descubrir</button>
          </div>
        </section>

        <main>
          <div className="cards-grid" id="cardsGrid"></div>
        </main>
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
        <div className="pack-modal__box">
          <div className="pack-modal__header">
            <div>
              <span className="album-tag">SOBRE SORPRESA</span>
              <h2 style={{ margin: '2px 0 0', fontSize: '1.1rem' }}>Cartas obtenidas</h2>
            </div>
            <button type="button" className="album-btn" id="closePackModalBtn">Cerrar</button>
          </div>
          <div className="pack-pulls" id="packPulls"></div>
        </div>
      </div>

      <audio id="snippetAudio"></audio>
    </div>
  )
}