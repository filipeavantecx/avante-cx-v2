import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import WhatsAppPage from './pages/WhatsAppPage'
import './styles.css'

const TITULO_BASE = '🚀 AVANTE CX 3.0 • GESTÃO QUE IMPULSIONA   '

function iniciarTituloDeslizante() {
  let titulo = TITULO_BASE

  document.title = titulo.trim()

  window.setInterval(() => {
    // Move o primeiro caractere para o final,
    // criando o efeito de deslocamento contínuo para a esquerda.
    titulo = titulo.slice(1) + titulo[0]
    document.title = titulo
  }, 320)
}

iniciarTituloDeslizante()

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    {import.meta.env.VITE_AVANTE_CONNECT_PREVIEW==='true' ? <main className="connect-preview-shell"><WhatsAppPage preview/></main> : <App />}
  </React.StrictMode>
)
