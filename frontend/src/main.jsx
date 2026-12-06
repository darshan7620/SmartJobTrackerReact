import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { initializeStorage } from './services/storage/storageInitializer.js'

try {
  initializeStorage()
} catch (error) {
  // Non-fatal: services also use safe storage fallbacks, but initialization should not crash render.
  console.error('[storage] Initialization failed; continuing with safe fallbacks.', error)
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
