import { useEffect, useState } from 'react'
import InicioView from './components/InicioView'
import AlbumView from './components/AlbumView'

function getInitialSection() {
  if (typeof window !== 'undefined' && window.location.hash === '#album') {
    return 'album'
  }
  return 'inicio'
}

function TransparentSkeleton({ section }) {
  return (
    <div
      className="section-skeleton"
      data-skeleton-section={section}
      role="status"
      aria-live="polite"
      aria-label={section === 'album' ? 'Cargando álbum' : 'Cargando inicio'}
    >
      <div className="section-skeleton__inner">
        <div className="skeleton-block skeleton-block--pill" />
        <div className="skeleton-block skeleton-block--title" />
        <div className="skeleton-block skeleton-block--subtitle" />

        <div className="skeleton-grid">
          <div className="skeleton-card" />
          <div className="skeleton-card" />
          <div className="skeleton-card" />
        </div>
      </div>
    </div>
  )
}

export default function App() {
  const [section, setSection] = useState(getInitialSection)
  const [showSkeleton, setShowSkeleton] = useState(false)
  const [viewReady, setViewReady] = useState(false)

  useEffect(() => {
    const onHashChange = () => {
      setSection(window.location.hash === '#album' ? 'album' : 'inicio')
    }
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  useEffect(() => {
    document.documentElement.setAttribute('data-active-section', section)
    document.body.setAttribute('data-active-section', section)

    setViewReady(false)
    setShowSkeleton(false)

    const skeletonTimer = window.setTimeout(() => {
      setShowSkeleton(true)
    }, 120)

    const readyTimer = window.setTimeout(() => {
      setViewReady(true)
      setShowSkeleton(false)
      window.dispatchEvent(new Event('resize'))
    }, 180)

    return () => {
      window.clearTimeout(skeletonTimer)
      window.clearTimeout(readyTimer)
      document.documentElement.removeAttribute('data-active-section')
      document.body.removeAttribute('data-active-section')
    }
  }, [section])

  const goToAlbum = () => {
    const mainAudio = document.getElementById('audioPlayer')
    if (mainAudio && typeof mainAudio.pause === 'function') {
      mainAudio.pause()
    }
    if (window.location.hash !== '#album') {
      window.history.replaceState(null, '', '#album')
    }
    setSection('album')
  }

  const goToInicio = () => {
    if (window.location.hash === '#album') {
      window.history.replaceState(null, '', '#inicio')
    }
    setSection('inicio')
  }

  return (
    <div
      className="app-sections-root"
      data-section={section}
      style={{
        minHeight: '100dvh',
        width: '100%',
        position: 'relative',
        backgroundColor: '#000000',
      }}
    >
      {showSkeleton && !viewReady && <TransparentSkeleton section={section} />}

      {section === 'inicio' ? (
        <div
          key="inicio"
          className={`view-slot view-slot--inicio ${viewReady ? 'is-ready' : 'is-loading'}`}
          data-view="inicio"
          style={{
            width: '100%',
            minHeight: '100dvh',
            backgroundColor: 'transparent',
          }}
        >
          <InicioView onOpenAlbum={goToAlbum} />
        </div>
      ) : (
        <div
          key="album"
          className={`view-slot view-slot--album ${viewReady ? 'is-ready' : 'is-loading'}`}
          data-view="album"
          style={{
            width: '100%',
            minHeight: '100dvh',
            backgroundColor: 'transparent',
          }}
        >
          <AlbumView onBackToInicio={goToInicio} />
        </div>
      )}
    </div>
  )
}