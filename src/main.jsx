import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './styles.css'

const TITULO_BASE = '🚀 AVANTE CX 3.0 • GESTÃO QUE IMPULSIONA   '

function iniciarTituloDeslizante() {
  let titulo = TITULO_BASE

  document.title = titulo.trim()

  window.setInterval(() => {
    // Move o último caractere para o início, criando o efeito
    // visual de deslocamento contínuo para a direita.
    titulo = titulo.slice(-1) + titulo.slice(0, -1)
    document.title = titulo
  }, 320)
}

iniciarTituloDeslizante()

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)
