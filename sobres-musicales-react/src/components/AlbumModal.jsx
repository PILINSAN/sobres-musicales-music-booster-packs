import { useEffect, useRef, useState } from 'react'
import { CARD_LINKS } from '../config/cardLinks.js'

const BOOSTER_CARDS = [
  {
    id: 'meet-me-in-the-bathroom',
    title: 'Meet Me in the Bathroom',
    album: 'Comedown Machine / Is This It',
    rarity: 'HOLO ★',
    image: CARD_LINKS.meetMeInTheBathroom,
    audio: '/assets/music/Meet Me in the Bathroom.mp3',
  },
  {
    id: 'going-to-babble-on',
    title: 'Going to Babble On',
    album: 'The New Abnormal',
    rarity: 'RARE ◆',
    image: CARD_LINKS.goingToBabbleOn,
    audio: '/assets/music/The Strokes - Going to Babble On (Audio).mp3',
  },
  {
    id: 'selfless',
    title: 'Selfless',
    album: 'The New Abnormal',
    rarity: 'VSTAR ✦',
    image: CARD_LINKS.theNewAbnormal,
    audio: '/assets/music/The Strokes - Selfless (Official Audio).mp3',
  },
  {
    id: 'ayer-culie',
    title: 'Ayer Culie',
    album: 'Ruloklk · Colección Urbana',
    rarity: 'HOLO ★',
    image:
      CARD_LINKS.ayerCulie ||
      'https://res.cloudinary.com/ghoav03o/image/upload/v1797887101/Gemini_Generated_Image.jpg',
    audio: '/assets/music/Ayer culie - Rulo Klk.mp3',
  },
]

export default function AlbumModal({ isOpen, onClose, onSelectTrack }) {
  const galaxyScriptLoadedRef = useRef(false)
  const [unlockedIds, setUnlockedIds] = useState(['meet-me-in-the-bathroom', 'ayer-culie'])
  const [packPulled, setPackPulled] = useState([])
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 })

  useEffect(() => {
    if (!isOpen || galaxyScriptLoadedRef.current) return

    const script = document.createElement('script')
    script.src = '/src/legacy/js/galaxy-bg.js'
    script.async = true
    script.onload = () => {
      galaxyScriptLoadedRef.current = true
    }
    document.body.appendChild(script)
  }, [isOpen])

  if (!isOpen) return null

  const openBoosterPack = () => {
    const shuffled = [...BOOSTER_CARDS].sort(() => Math.random() - 0.5)
    const pulled = shuffled.slice(0, 3)
    setPackPulled(pulled)
    setUnlockedIds((prev) => Array.from(new Set([...prev, ...pulled.map((c) => c.id)])))
  }

  const handleCardMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const x = (e.clientX - rect.left) / rect.width - 0.5
    const y = (e.clientY - rect.top) / rect.height - 0.5
    setTilt({ rx: (-y * 18).toFixed(2), ry: (x * 18).toFixed(2) })
  }

  const resetCardTilt = () => setTilt({ rx: 0, ry: 0 })

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 120,
        background: 'rgba(6, 9, 16, 0.94)',
        backdropFilter: 'blur(16px)',
        color: '#f8fafc',
        overflowY: 'auto',
        padding: '1.25rem',
      }}
    >
      <canvas
        id="albumGalaxyCanvas"
        style={{
          position: 'fixed',
          inset: 0,
          width: '100%',
          height: '100%',
          pointerEvents: 'none',
          opacity: 0.45,
        }}
      />

      <div style={{ position: 'relative', zIndex: 2, maxWidth: 880, margin: '0 auto' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '1rem',
            flexWrap: 'wrap',
            marginBottom: '1.25rem',
          }}
        >
          <div>
            <div style={{ fontSize: '0.75rem', letterSpacing: '0.12em', color: '#00ff66' }}>
              BOOSTER PACKS &amp; ALBUM
            </div>
            <h2 style={{ margin: '0.2rem 0 0', fontSize: '1.45rem' }}>
              Álbum de Cartas ({unlockedIds.length}/{BOOSTER_CARDS.length})
            </h2>
          </div>

          <div style={{ display: 'flex', gap: '0.6rem' }}>
            <button
              type="button"
              onClick={openBoosterPack}
              style={{
                padding: '0.6rem 1rem',
                borderRadius: 999,
                border: 'none',
                background: '#00ff66',
                color: '#07110b',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              ✦ Abrir Sobre
            </button>

            <button
              type="button"
              onClick={onClose}
              style={{
                padding: '0.6rem 0.95rem',
                borderRadius: 999,
                border: '1px solid rgba(255,255,255,0.2)',
                background: 'rgba(20,26,40,0.8)',
                color: '#fff',
                cursor: 'pointer',
              }}
            >
              Cerrar ✕
            </button>
          </div>
        </div>

        {packPulled.length > 0 && (
          <section
            style={{
              marginBottom: '1.75rem',
              padding: '1rem',
              borderRadius: 16,
              border: '1px solid rgba(0,255,102,0.35)',
              background: 'rgba(14,20,34,0.85)',
            }}
          >
            <div style={{ fontSize: '0.8rem', color: '#00ff66', marginBottom: '0.75rem', fontWeight: 700 }}>
              ¡NUEVO SOBRE ABIERTO! (Toca una carta desbloqueada para escuchar su pista)
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '0.9rem' }}>
              {packPulled.map((card) => (
                <div
                  key={`pulled-${card.id}`}
                  onMouseMove={handleCardMove}
                  onMouseLeave={resetCardTilt}
                  onClick={() => {
                    onSelectTrack?.(card.audio)
                    onClose()
                  }}
                  style={{
                    cursor: 'pointer',
                    borderRadius: 14,
                    padding: '0.55rem',
                    background: '#111624',
                    border: '1px solid rgba(255,255,255,0.16)',
                    transform: `perspective(800px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
                    transition: 'transform 0.12s ease-out',
                  }}
                >
                  <div style={{ fontSize: '0.7rem', color: '#a6f3fa', marginBottom: '0.35rem' }}>{card.rarity}</div>
                  <img
                    src={card.image}
                    alt={card.title}
                    style={{ width: '100%', aspectRatio: '3 / 4', objectFit: 'cover', borderRadius: 10 }}
                  />
                  <div style={{ marginTop: '0.45rem', fontWeight: 700, fontSize: '0.9rem' }}>{card.title}</div>
                </div>
              ))}
            </div>
          </section>
        )}

        <section>
          <h3 style={{ fontSize: '1rem', marginBottom: '0.75rem', opacity: 0.85 }}>Colección Completa</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1rem' }}>
            {BOOSTER_CARDS.map((card) => {
              const isUnlocked = unlockedIds.includes(card.id)
              return (
                <div
                  key={card.id}
                  onClick={() => {
                    if (isUnlocked) {
                      onSelectTrack?.(card.audio)
                      onClose()
                    }
                  }}
                  style={{
                    borderRadius: 14,
                    padding: '0.6rem',
                    background: '#121726',
                    border: isUnlocked ? '1px solid rgba(255,255,255,0.16)' : '1px dashed rgba(255,255,255,0.15)',
                    opacity: isUnlocked ? 1 : 0.45,
                    cursor: isUnlocked ? 'pointer' : 'default',
                  }}
                >
                  <img
                    src={card.image}
                    alt={card.title}
                    style={{
                      width: '100%',
                      aspectRatio: '3 / 4',
                      objectFit: 'cover',
                      borderRadius: 10,
                      filter: isUnlocked ? 'none' : 'grayscale(1) brightness(0.4)',
                    }}
                  />
                  <div style={{ marginTop: '0.5rem', fontWeight: 700, fontSize: '0.92rem' }}>
                    {isUnlocked ? card.title : 'Carta bloqueada'}
                  </div>
                  <div style={{ fontSize: '0.75rem', opacity: 0.7 }}>{card.album}</div>
                </div>
              )
            })}
          </div>
        </section>
      </div>
    </div>
  )
}
