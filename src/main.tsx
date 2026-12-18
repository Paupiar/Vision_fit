// PUNTO DE ENTRADA: React monta el componente App dentro del <div id="root"> de index.html.
// StrictMode solo añade comprobaciones extra en desarrollo.
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
