import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './legacy/styles/main.css'
import './legacy/styles/sling-ui.css'
import './legacy/styles/music-player.css'
import './legacy/styles/music-dock.css'
import './legacy/styles/album.css'
import './legacy/styles/galaxy.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)