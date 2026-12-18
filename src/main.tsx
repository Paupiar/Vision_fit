// PUNTO DE ENTRADA: React monta el componente App dentro del <div id="root"> de index.html.
// StrictMode solo añade comprobaciones extra en desarrollo.
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// Tipografías alojadas en el proyecto (sin peticiones a servicios externos):
// Barlow Condensed 600/700 para títulos y cifras, Inter variable para el texto.
import '@fontsource/barlow-condensed/600.css'
import '@fontsource/barlow-condensed/700.css'
import '@fontsource-variable/inter'
import './index.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
