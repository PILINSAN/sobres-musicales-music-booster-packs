import { mountGalaxyBackground } from './fondo-galaxy/galaxy-bg.js';
import { mountHoloCard } from './holo-webgl.js';
import { CARD_LINKS } from '../../config/cardLinks.js';

const STORAGE_KEY = 'strokes_music_album_unlocked_v1';

const MUSIC_CARDS = [
  {
    id: 'card-meet-me',
    name: 'Meet Me in the Bathroom',
    artist: 'The Strokes',
    hp: 160,
    preset: 'bursts',
    foilColor: '#fb923c',
    image: CARD_LINKS.meetMeInTheBathroom,
    audioFile: '../assets/music/Meet Me in the Bathroom.mp3',
    snippetStart: 12,
    snippetDuration: 18,
    unlockedByDefault: true
  },
  {
    id: 'card-babble-on',
    name: 'Going to Babble On',
    artist: 'The Strokes',
    hp: 140,
    preset: 'stars',
    foilColor: '#60a5fa',
    image: CARD_LINKS.goingToBabbleOn,
    audioFile: '../assets/music/The Strokes - Going to Babble On (Audio).mp3',
    snippetStart: 20,
    snippetDuration: 18,
    unlockedByDefault: true
  },
  {
    id: 'card-selfless',
    name: 'Selfless',
    artist: 'The Strokes',
    hp: 280,
    preset: 'cosmos',
    foilColor: '#facc15',
    image: CARD_LINKS.theNewAbnormal,
    audioFile: '../assets/music/The Strokes - Selfless (Official Audio).mp3',
    snippetStart: 35,
    snippetDuration: 18,
    unlockedByDefault: false
  },
  {
    id: 'card-ayer-culie',
    name: 'Ayer Culie',
    artist: 'Ruloklk',
    hp: 150,
    preset: 'bursts',
    foilColor: '#f59e0b',
    image:
      CARD_LINKS.ayerCulie ||
      'https://res.cloudinary.com/ghoav03o/image/upload/v1797887101/Gemini_Generated_Image.jpg',
    audioFile: '../assets/music/Ayer culie - Rulo Klk.mp3',
    snippetStart: 18,
    snippetDuration: 18,
    unlockedByDefault: true
  },
  {
    id: 'card-me-fui-de-vacaciones',
    name: 'Me Fui de Vacaciones',
    artist: 'Bad Bunny',
    hp: 210,
    preset: 'cosmos',
    foilColor: '#38bdf8',
    image: 'https://res.cloudinary.com/ghoav03o/image/upload/v1797889146/Gemini_Generated_Image_7c995a24a80cff93.jpg',
    audioFile: '../assets/music/Me Fui de Vacaciones - Bad Bunny.mp3',
    snippetStart: 36,
    snippetDuration: 18,
    unlockedByDefault: true
  }
];

const STAR_SPOTS = [
  { x: '18%', y: '14%', size: 20, dur: '1.4s', delay: '0s' },
  { x: '82%', y: '18%', size: 22, dur: '1.5s', delay: '0.3s' },
  { x: '15%', y: '82%', size: 20, dur: '1.45s', delay: '0.5s' },
  { x: '85%', y: '80%', size: 18, dur: '1.35s', delay: '0.2s' },
  { x: '50%', y: '8%',  size: 16, dur: '1.3s', delay: '0.4s' },
  { x: '50%', y: '92%', size: 16, dur: '1.5s', delay: '0.6s' }
];

const preloadedImages = new Set();
function preloadCardImages() {
  MUSIC_CARDS.forEach((card) => {
    if (!card.image || preloadedImages.has(card.image)) return;
    preloadedImages.add(card.image);
    const img = new Image();
    img.decoding = 'async';
    img.src = encodeURI(card.image);
    img.decode?.().catch(() => {});
  });
}

const galaxyHost = document.getElementById('galaxyBg');
if (galaxyHost) {
  const isMobile = window.innerWidth <= 768;
  mountGalaxyBackground(galaxyHost, {
    density: isMobile ? 0.65 : 0.85,
    glowIntensity: 0.72,
    flareIntensity: 1.35,
    starSpeed: 0.48,
    mouseRepulsion: !isMobile,
    clickWarp: true,
    starColors: ['#fde047', '#7dd3fc', '#f9a8d4', '#86efac'],
    starSize: 1.25,
    twinkleIntensity: 0.35,
    speed: 1,
    rotationSpeed: 0.08,
    layers: isMobile ? 2 : 2,
    direction: 'forward',
    mouseInteraction: !isMobile,
    intro: false,
    opacity: 1,
    dpr: 1
  });
}

const gridEl = document.getElementById('cardsGrid');
const statsEl = document.getElementById('albumStats');
const filtersEl = document.getElementById('albumFilters');
const openPackBtn = document.getElementById('openPackBtn');

const detailModal = document.getElementById('cardDetailModal');
const closeDetailModalBtn = document.getElementById('closeDetailModalBtn');
const pocketStageEl = document.getElementById('pocketStage');
const pocketPopBoxEl = document.getElementById('pocketPopBox');
const sideCardLeftEl = document.getElementById('sideCardLeft');
const sideCardLeftImgEl = document.getElementById('sideCardLeftImg');
const sideCardRightEl = document.getElementById('sideCardRight');
const sideCardRightImgEl = document.getElementById('sideCardRightImg');
const pocketDotsEl = document.getElementById('pocketDots');
const detailCardHost = document.getElementById('detailCardHost');
const pocketStarsEl = document.getElementById('pocketStars');
const detailCardTitle = document.getElementById('detailCardTitle');
const detailCardMeta = document.getElementById('detailCardMeta');
const detailPlayBtn = document.getElementById('detailPlayBtn');

const packModal = document.getElementById('packModal');
const closePackModalBtn = document.getElementById('closePackModalBtn');
const packPullsEl = document.getElementById('packPulls');
const snippetAudio = document.getElementById('snippetAudio');

let currentFilter = 'all';
let unlockedIds = loadUnlocked();
let activeCardId = null;
let carouselIndex = 0;
let detailUnmount = null;
let snippetTimer = null;
const cardSlots = new Map();
let packCleanups = [];

let swipeHintEl = null;
let swipeHintTimeout = null;

function ensureSwipeHint() {
  if (!detailModal) return null;
  if (!swipeHintEl) {
    swipeHintEl = document.createElement('div');
    swipeHintEl.className = 'pocket-swipe-hint';
    swipeHintEl.innerHTML = '<span>Desliza</span><span class="pocket-swipe-hint__arrows">↔</span>';
    const infoBox = detailModal.querySelector('.card-detail-modal__info');
    if (infoBox) {
      infoBox.prepend(swipeHintEl);
    } else {
      detailModal.querySelector('.card-detail-modal__content')?.appendChild(swipeHintEl);
    }
  }
  return swipeHintEl;
}

function showSwipeHint(durationMs = 2600) {
  const hint = ensureSwipeHint();
  if (!hint) return;
  if (swipeHintTimeout) clearTimeout(swipeHintTimeout);
  hint.classList.remove('is-dismissed');
  hint.classList.add('is-visible');
  swipeHintTimeout = setTimeout(() => {
    hint.classList.remove('is-visible');
  }, durationMs);
}

function dismissSwipeHint() {
  const hint = ensureSwipeHint();
  if (!hint) return;
  if (swipeHintTimeout) clearTimeout(swipeHintTimeout);
  hint.classList.remove('is-visible');
  hint.classList.add('is-dismissed');
}

function loadUnlocked() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return new Set(parsed);
      }
    }
  } catch {
    // Usar predeterminados
  }
  return new Set(MUSIC_CARDS.filter((c) => c.unlockedByDefault).map((c) => c.id));
}

function saveUnlocked() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...unlockedIds]));
  } catch {
    // Ignorar error de almacenamiento
  }
}

function stopSnippetTimer() {
  if (snippetTimer) {
    clearTimeout(snippetTimer);
    snippetTimer = null;
  }
}

function getCurrentDetailCard() {
  return MUSIC_CARDS[carouselIndex] || MUSIC_CARDS[0];
}

function resetAllPillLabels() {
  cardSlots.forEach((entry, id) => {
    if (unlockedIds.has(id)) {
      entry.actionBtn.textContent = '▶ Fragmento';
    }
  });
  if (detailPlayBtn && getCurrentDetailCard()) {
    detailPlayBtn.textContent = '▶ Fragmento';
  }
}

function playCardSnippet(card, btnEl) {
  if (!card || !snippetAudio) return;

  const currentDetail = getCurrentDetailCard();

  if (activeCardId === card.id && !snippetAudio.paused) {
    snippetAudio.pause();
    stopSnippetTimer();
    if (btnEl) btnEl.textContent = '▶ Fragmento';
    if (currentDetail && currentDetail.id === card.id && detailPlayBtn) {
      detailPlayBtn.textContent = '▶ Fragmento';
    }
    activeCardId = null;
    return;
  }

  resetAllPillLabels();
  activeCardId = card.id;
  stopSnippetTimer();

  const isFullTrack = card.id === 'card-ayer-culie' || card.id === 'card-me-fui-de-vacaciones';
  snippetAudio.preload = 'auto';
  snippetAudio.src = encodeURI(card.audioFile);
  snippetAudio.currentTime = isFullTrack ? 0 : (card.snippetStart || 0);
  snippetAudio.onended = () => {
    if (activeCardId === card.id) {
      if (btnEl) btnEl.textContent = '▶ Fragmento';
      if (currentDetail && currentDetail.id === card.id && detailPlayBtn) {
        detailPlayBtn.textContent = '▶ Fragmento';
      }
      activeCardId = null;
    }
  };
  snippetAudio.play().then(() => {
    if (btnEl) btnEl.textContent = '❚❚ Pausar';
    if (currentDetail && currentDetail.id === card.id && detailPlayBtn) {
      detailPlayBtn.textContent = '❚❚ Pausar';
    }
    if (!isFullTrack) {
      snippetTimer = setTimeout(() => {
        snippetAudio.pause();
        if (btnEl) btnEl.textContent = '▶ Fragmento';
        if (currentDetail && currentDetail.id === card.id && detailPlayBtn) {
          detailPlayBtn.textContent = '▶ Fragmento';
        }
        activeCardId = null;
      }, (card.snippetDuration || 18) * 1000);
    }
  }).catch(() => {
    if (btnEl) btnEl.textContent = '▶ Fragmento';
  });
}

function buildPocketStars(color) {
  if (!pocketStarsEl) return;
  if (pocketStarsEl.childElementCount === STAR_SPOTS.length) {
    pocketStarsEl.querySelectorAll('.pocket-star').forEach((star) => {
      star.style.setProperty('--star-color', color || '#fef08a');
    });
    return;
  }

  pocketStarsEl.innerHTML = '';
  const frag = document.createDocumentFragment();
  STAR_SPOTS.forEach((spot) => {
    const star = document.createElement('span');
    star.className = 'pocket-star';
    star.style.setProperty('--x', spot.x);
    star.style.setProperty('--y', spot.y);
    star.style.setProperty('--size', `${spot.size}px`);
    star.style.setProperty('--dur', spot.dur);
    star.style.setProperty('--delay', spot.delay);
    star.style.setProperty('--star-color', color || '#fef08a');
    frag.appendChild(star);
  });
  pocketStarsEl.appendChild(frag);
}

function animateSlideIn(slideDirection = 0) {
  if (!pocketPopBoxEl) return;
  pocketPopBoxEl.classList.remove('is-dragging');
  pocketPopBoxEl.style.transition = 'none';
  pocketPopBoxEl.style.transform = slideDirection
    ? `translate3d(${slideDirection * 28}px, 0, 0)`
    : 'translate3d(0, 0, 0)';

  requestAnimationFrame(() => {
    if (!pocketPopBoxEl) return;
    pocketPopBoxEl.style.transition = 'transform 0.14s ease-out';
    pocketPopBoxEl.style.transform = 'translate3d(0, 0, 0)';
  });
}

function renderSidePreview(sideEl, imgEl, card) {
  if (!sideEl || !imgEl) return;
  if (!card || MUSIC_CARDS.length <= 1) {
    sideEl.style.display = 'none';
    return;
  }

  sideEl.style.display = 'block';
  sideEl.style.borderColor = card.foilColor || 'rgba(255,255,255,0.32)';
  imgEl.loading = 'eager';
  imgEl.decoding = 'async';
  imgEl.src = encodeURI(card.image);
  imgEl.alt = card.name;
}

function renderPocketDots() {
  if (!pocketDotsEl) return;
  if (pocketDotsEl.childElementCount !== MUSIC_CARDS.length) {
    pocketDotsEl.innerHTML = '';
    MUSIC_CARDS.forEach((card, idx) => {
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'pocket-dot';
      dot.setAttribute('aria-label', `Ver ${card.name}`);
      dot.addEventListener('click', () => goToCarouselIndex(idx, idx > carouselIndex ? 1 : -1));
      pocketDotsEl.appendChild(dot);
    });
  }
  const dots = pocketDotsEl.querySelectorAll('.pocket-dot');
  dots.forEach((dot, idx) => {
    dot.classList.toggle('is-active', idx === carouselIndex);
  });
}

function mountCenterDetailCard(card, slideDirection = 0) {
  if (!detailCardHost || !card) return;

  const foil = card.foilColor || '#fde047';
  const isMobile = window.innerWidth <= 640;
  const cardSize = isMobile
    ? Math.min(200, Math.max(155, Math.round(window.innerWidth * 0.56)))
    : Math.min(275, Math.max(210, Math.round(window.innerWidth * 0.32)));

  const prevUnmount = detailUnmount;
  detailCardHost.style.setProperty('--hc-border', foil);
  detailCardHost.innerHTML = '';

  detailUnmount = mountHoloCard(detailCardHost, {
    image: card.image,
    alt: card.name,
    preset: card.preset,
    foilColor: foil,
    width: cardSize,
    radius: isMobile ? 12 : 15,
    tiltMax: 15,
    hoverScale: 1.03,
    idle: false,
    shadow: false
  });

  if (prevUnmount) {
    try {
      prevUnmount();
    } catch {
      // Ignorar
    }
  }

  animateSlideIn(slideDirection);
}

function goToCarouselIndex(nextIndex, direction = 0) {
  const total = MUSIC_CARDS.length;
  if (!total) return;
  carouselIndex = ((nextIndex % total) + total) % total;

  const card = MUSIC_CARDS[carouselIndex];
  const prevCard = MUSIC_CARDS[(carouselIndex - 1 + total) % total];
  const nextCard = MUSIC_CARDS[(carouselIndex + 1) % total];

  renderSidePreview(sideCardLeftEl, sideCardLeftImgEl, prevCard);
  renderSidePreview(sideCardRightEl, sideCardRightImgEl, nextCard);
  renderPocketDots();
  buildPocketStars(card.foilColor || '#fde047');

  const isUnlocked = unlockedIds.has(card.id);
  if (detailCardTitle) detailCardTitle.textContent = card.name;
  if (detailCardMeta) {
    detailCardMeta.textContent = isUnlocked
      ? `${card.artist} · HP ${card.hp} (${carouselIndex + 1}/${total})`
      : `${card.artist} · Por descubrir en sobre (${carouselIndex + 1}/${total})`;
  }

  if (detailPlayBtn) {
    if (isUnlocked) {
      detailPlayBtn.style.display = '';
      const isPlaying = activeCardId === card.id && snippetAudio && !snippetAudio.paused;
      detailPlayBtn.textContent = isPlaying ? '❚❚ Pausar' : '▶ Fragmento';
    } else {
      detailPlayBtn.style.display = 'none';
    }
  }

  mountCenterDetailCard(card, direction);
}

function openCardDetailById(cardId) {
  if (!detailModal) return;
  const idx = MUSIC_CARDS.findIndex((c) => c.id === cardId);
  carouselIndex = idx >= 0 ? idx : 0;
  detailModal.classList.add('is-open');
  goToCarouselIndex(carouselIndex, 0);
  showSwipeHint(2400);
}

function closeCardDetail() {
  if (!detailModal) return;
  if (swipeHintTimeout) clearTimeout(swipeHintTimeout);
  detailModal.classList.remove('is-open');
  if (detailUnmount) {
    try {
      detailUnmount();
    } catch {
      // Ignorar
    }
    detailUnmount = null;
  }
  if (detailCardHost) detailCardHost.innerHTML = '';
}

function activateSlotHolo(entry, card) {
  if (!entry || entry.holoMounted) return;
  entry.holoMounted = true;
  entry.unmount = mountHoloCard(entry.holoHost, {
    image: card.image,
    alt: card.name,
    preset: card.preset,
    foilColor: card.foilColor,
    width: 205,
    radius: 13,
    tiltMax: 14,
    hoverScale: 1.04,
    idle: false,
    shadow: false
  });
}

function getOrCreateCardSlot(card) {
  let entry = cardSlots.get(card.id);
  if (entry) return entry;

  const slot = document.createElement('article');
  slot.className = 'card-slot';
  slot.style.setProperty('--hc-border', card.foilColor || '#fde047');

  const holoHost = document.createElement('div');
  holoHost.style.display = 'flex';
  holoHost.style.justifyContent = 'center';
  holoHost.style.width = '100%';

  const previewCard = document.createElement('div');
  previewCard.className = 'holo-card';
  previewCard.style.setProperty('--hc-w', '205px');
  previewCard.style.setProperty('--hc-radius', '13px');
  previewCard.style.cursor = 'pointer';

  const rotor = document.createElement('div');
  rotor.className = 'holo-card__rotor';

  const face = document.createElement('div');
  face.className = 'holo-card__face';

  const previewImg = document.createElement('img');
  previewImg.src = encodeURI(card.image);
  previewImg.alt = card.name;
  previewImg.loading = 'eager';
  previewImg.decoding = 'async';

  face.appendChild(previewImg);
  rotor.appendChild(face);
  previewCard.appendChild(rotor);
  holoHost.appendChild(previewCard);

  const activateOnInteract = () => {
    if (!cardSlots.get(card.id)?.holoMounted) {
      activateSlotHolo(cardSlots.get(card.id), card);
    }
  };

  previewCard.addEventListener('pointerenter', activateOnInteract, { passive: true });
  previewCard.addEventListener('pointerdown', activateOnInteract, { passive: true });
  holoHost.addEventListener('click', () => openCardDetailById(card.id));

  const meta = document.createElement('div');
  meta.className = 'card-meta-footer';

  const label = document.createElement('span');
  label.className = 'card-meta-label';

  const actionBtn = document.createElement('button');
  actionBtn.type = 'button';
  actionBtn.className = 'card-song-pill';

  meta.appendChild(label);
  meta.appendChild(actionBtn);
  slot.appendChild(holoHost);
  slot.appendChild(meta);

  entry = {
    slot,
    holoHost,
    label,
    actionBtn,
    holoMounted: false,
    unmount: null
  };
  cardSlots.set(card.id, entry);
  return entry;
}

function renderAlbum() {
  if (!gridEl) return;

  if (statsEl) {
    statsEl.textContent = `Cartas: ${unlockedIds.size} / ${MUSIC_CARDS.length}`;
  }

  const fragment = document.createDocumentFragment();

  MUSIC_CARDS.forEach((card) => {
    const isUnlocked = unlockedIds.has(card.id);
    const matchesFilter =
      currentFilter === 'all' ||
      (currentFilter === 'unlocked' && isUnlocked) ||
      (currentFilter === 'locked' && !isUnlocked);

    const entry = getOrCreateCardSlot(card);
    entry.slot.classList.toggle('is-locked', !isUnlocked);
    entry.slot.style.display = matchesFilter ? '' : 'none';
    entry.label.textContent = isUnlocked ? `${card.name} · HP ${card.hp}` : `Por sacar · ${card.name}`;
    entry.label.title = entry.label.textContent;

    const isPlayingThis = activeCardId === card.id && snippetAudio && !snippetAudio.paused;
    entry.actionBtn.textContent = isUnlocked
      ? (isPlayingThis ? '❚❚ Pausar' : '▶ Fragmento')
      : 'Sobre';

    entry.actionBtn.onclick = (e) => {
      e.stopPropagation();
      if (isUnlocked) {
        playCardSnippet(card, entry.actionBtn);
      } else {
        openMysteryPack();
      }
    };

    if (!entry.slot.parentNode) {
      fragment.appendChild(entry.slot);
    }
  });

  if (fragment.childNodes.length > 0) {
    gridEl.appendChild(fragment);
  }
}

function clearPackPulls() {
  packCleanups.forEach((fn) => {
    try {
      fn();
    } catch {
      // Ignorar
    }
  });
  packCleanups = [];
  if (packPullsEl) packPullsEl.innerHTML = '';
}

function openMysteryPack() {
  if (!packModal || !packPullsEl) return;
  clearPackPulls();

  const lockedCards = MUSIC_CARDS.filter((c) => !unlockedIds.has(c.id));
  const unlockedCards = MUSIC_CARDS.filter((c) => unlockedIds.has(c.id));
  const shuffle = (arr) => [...arr].sort(() => Math.random() - 0.5);
  const shuffled = [...shuffle(lockedCards), ...shuffle(unlockedCards)].slice(0, 2);
  let changed = false;

  shuffled.forEach((pulledCard) => {
    const wasNew = !unlockedIds.has(pulledCard.id);
    if (wasNew) {
      unlockedIds.add(pulledCard.id);
      changed = true;
    }

    const item = document.createElement('div');
    item.style.display = 'flex';
    item.style.flexDirection = 'column';
    item.style.alignItems = 'center';
    item.style.gap = '8px';
    item.style.setProperty('--hc-border', pulledCard.foilColor || '#fde047');

    const cardHost = document.createElement('div');
    cardHost.style.cursor = 'pointer';
    cardHost.addEventListener('click', () => {
      packModal.classList.remove('is-open');
      clearPackPulls();
      openCardDetailById(pulledCard.id);
    });

    const tag = document.createElement('span');
    tag.style.fontSize = '0.74rem';
    tag.style.fontWeight = '700';
    tag.style.color = wasNew ? '#facc15' : '#94a3b8';
    tag.textContent = wasNew ? `NUEVA · ${pulledCard.name}` : `REPETIDA · ${pulledCard.name}`;

    const previewBtn = document.createElement('button');
    previewBtn.type = 'button';
    previewBtn.className = 'card-song-pill';
    previewBtn.textContent = '▶ Fragmento';
    previewBtn.addEventListener('click', () => playCardSnippet(pulledCard, previewBtn));

    item.appendChild(cardHost);
    item.appendChild(tag);
    item.appendChild(previewBtn);
    packPullsEl.appendChild(item);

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
      shadow: false
    });
    packCleanups.push(unmount);
  });

  if (changed) saveUnlocked();
  renderAlbum();
  packModal.classList.add('is-open');
}

if (filtersEl) {
  filtersEl.addEventListener('click', (e) => {
    const chip = e.target.closest('[data-filter]');
    if (!chip) return;
    currentFilter = chip.dataset.filter || 'all';
    filtersEl.querySelectorAll('.album-chip').forEach((btn) => {
      btn.classList.toggle('is-active', btn === chip);
    });
    renderAlbum();
  });
}

if (sideCardLeftEl) {
  sideCardLeftEl.addEventListener('click', () => goToCarouselIndex(carouselIndex - 1, -1));
}
if (sideCardRightEl) {
  sideCardRightEl.addEventListener('click', () => goToCarouselIndex(carouselIndex + 1, 1));
}

let isDraggingCard = false;
let dragStartX = 0;
let dragStartY = 0;
let dragDeltaX = 0;
let justSwiped = false;
let backdropPointerDown = false;

if (pocketStageEl && pocketPopBoxEl) {
  pocketStageEl.addEventListener('pointerdown', (e) => {
    if (e.target.closest('.pocket-side')) return;
    isDraggingCard = true;
    dragStartX = e.clientX;
    dragStartY = e.clientY;
    dragDeltaX = 0;
    pocketPopBoxEl.classList.add('is-dragging');
  }, { passive: true });

  window.addEventListener('pointermove', (e) => {
    if (!isDraggingCard) return;
    const dx = e.clientX - dragStartX;
    const dy = e.clientY - dragStartY;
    if (Math.abs(dx) > Math.abs(dy)) {
      if (Math.abs(dx) > 10) dismissSwipeHint();
      dragDeltaX = Math.max(-90, Math.min(90, dx));
      pocketPopBoxEl.style.transform = `translate3d(${dragDeltaX}px, 0, 0) rotate(${dragDeltaX * 0.04}deg)`;
    }
  }, { passive: true });

  window.addEventListener('pointerup', () => {
    if (!isDraggingCard) return;
    isDraggingCard = false;
    pocketPopBoxEl.classList.remove('is-dragging');

    if (Math.abs(dragDeltaX) > 12) {
      justSwiped = true;
      setTimeout(() => { justSwiped = false; }, 120);
    }

    if (dragDeltaX < -42) {
      goToCarouselIndex(carouselIndex + 1, 1);
    } else if (dragDeltaX > 42) {
      goToCarouselIndex(carouselIndex - 1, -1);
    } else {
      pocketPopBoxEl.style.transform = 'translate3d(0, 0, 0) scale(1)';
      pocketPopBoxEl.style.opacity = '1';
    }
    dragDeltaX = 0;
  }, { passive: true });
}

if (closeDetailModalBtn) closeDetailModalBtn.addEventListener('click', closeCardDetail);
if (detailModal) {
  detailModal.addEventListener('pointerdown', (e) => {
    backdropPointerDown = (e.target === detailModal || e.target.classList.contains('card-detail-modal__backdrop'));
  }, { passive: true });

  detailModal.addEventListener('click', (e) => {
    if (justSwiped) return;
    if (backdropPointerDown && (e.target === detailModal || e.target.classList.contains('card-detail-modal__backdrop'))) {
      closeCardDetail();
    }
    backdropPointerDown = false;
  });
}

if (detailPlayBtn) {
  detailPlayBtn.addEventListener('click', () => {
    const currentCard = getCurrentDetailCard();
    if (!currentCard) return;
    const gridEntry = cardSlots.get(currentCard.id);
    playCardSnippet(currentCard, gridEntry ? gridEntry.actionBtn : null);
  });
}

window.addEventListener('keydown', (e) => {
  if (!detailModal?.classList.contains('is-open')) return;
  if (e.key === 'Escape') closeCardDetail();
  else if (e.key === 'ArrowLeft') {
    dismissSwipeHint();
    goToCarouselIndex(carouselIndex - 1, -1);
  } else if (e.key === 'ArrowRight') {
    dismissSwipeHint();
    goToCarouselIndex(carouselIndex + 1, 1);
  }
});

if (openPackBtn) openPackBtn.addEventListener('click', openMysteryPack);
if (closePackModalBtn && packModal) {
  closePackModalBtn.addEventListener('click', () => {
    packModal.classList.remove('is-open');
    clearPackPulls();
  });
}

renderAlbum();
preloadCardImages();
