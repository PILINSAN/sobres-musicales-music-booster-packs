import { useEffect, useState } from 'react'
import '../css/mobile-tilt-hint.css'
import { normalizeTiltHintText } from '../js/tilt-hint-motion.js'

export default function MobileTiltHint({ text }) {
  const label = normalizeTiltHintText(text)
  const [visible, setVisible] = useState(true)
  const [fading, setFading] = useState(false)

  useEffect(() => {
    setVisible(true)
    setFading(false)

    const fadeTimer = window.setTimeout(() => {
      setFading(true)
    }, 10000)

    const hideTimer = window.setTimeout(() => {
      setVisible(false)
    }, 10900)

    return () => {
      window.clearTimeout(fadeTimer)
      window.clearTimeout(hideTimer)
    }
  }, [])

  if (!visible) return null

  return (
    <div
      className={`mobile-tilt-hint${fading ? ' is-fading' : ''}`}
      role="status"
      aria-live="polite"
    >
      <span className="mobile-tilt-hint__arrows" aria-hidden="true">↔</span>
      <span className="mobile-tilt-hint__phone" aria-hidden="true"></span>
      <span>{label}</span>
    </div>
  )
}