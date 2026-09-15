import { useEffect, useRef, useState } from 'react'
import * as pdfjsLib from 'pdfjs-dist'
import pdfWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url'

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorker

function PdfPage({ pdf, pageNumber, scale }) {
  const canvasRef = useRef(null)
  const [erro, setErro] = useState('')

  useEffect(() => {
    let cancelled = false
    let renderTask = null

    async function render() {
      try {
        setErro('')
        const page = await pdf.getPage(pageNumber)
        if (cancelled) return

        const viewport = page.getViewport({ scale })
        const canvas = canvasRef.current
        if (!canvas) return

        const outputScale = window.devicePixelRatio || 1
        const context = canvas.getContext('2d', { alpha: false })

        canvas.width = Math.floor(viewport.width * outputScale)
        canvas.height = Math.floor(viewport.height * outputScale)
        canvas.style.width = `${Math.floor(viewport.width)}px`
        canvas.style.height = `${Math.floor(viewport.height)}px`

        renderTask = page.render({
          canvasContext: context,
          transform: outputScale !== 1 ? [outputScale, 0, 0, outputScale, 0, 0] : null,
          viewport
        })

        await renderTask.promise
      } catch (e) {
        if (!cancelled && e?.name !== 'RenderingCancelledException') {
          setErro('Não foi possível renderizar esta página.')
        }
      }
    }

    render()

    return () => {
      cancelled = true
      try { renderTask?.cancel() } catch {}
    }
  }, [pdf, pageNumber, scale])

  return (
    <div style={{ display: 'flex', justifyContent: 'center', padding: '14px 10px' }}>
      <div style={{ background: '#fff', boxShadow: '0 2px 10px rgba(0,0,0,.28)', borderRadius: 3, overflow: 'hidden', maxWidth: '100%' }}>
        {erro ? (
          <div style={{ padding: 20, color: '#7a1b1b' }}>{erro}</div>
        ) : (
          <canvas
            ref={canvasRef}
            aria-label={`Página ${pageNumber}`}
            style={{ display: 'block', maxWidth: '100%', height: 'auto' }}
          />
        )}
      </div>
    </div>
  )
}

export default function PdfInlineViewer({ data }) {
  const [pdf, setPdf] = useState(null)
  const [erro, setErro] = useState('')
  const [loading, setLoading] = useState(true)
  const [scale, setScale] = useState(1.1)

  useEffect(() => {
    if (!data) return

    let cancelled = false
    let task = null

    async function carregar() {
      try {
        setLoading(true)
        setErro('')
        setPdf(null)

        const bytes = data instanceof Uint8Array ? data : new Uint8Array(data)
        task = pdfjsLib.getDocument({ data: bytes })
        const loadedPdf = await task.promise

        if (!cancelled) setPdf(loadedPdf)
      } catch (e) {
        if (!cancelled) {
          console.error('Falha ao carregar PDF:', e)
          setErro('Não foi possível abrir este PDF dentro do sistema.')
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    carregar()

    return () => {
      cancelled = true
      try { task?.destroy() } catch {}
    }
  }, [data])

  return (
    <div style={{ height: '100%', minHeight: 0, display: 'flex', flexDirection: 'column', background: '#2b2d31' }}>
      <div style={{ flex: '0 0 auto', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, padding: 8, background: '#1d1f23', borderBottom: '1px solid rgba(255,255,255,.08)' }}>
        <button
          type="button"
          onClick={() => setScale(v => Math.max(.65, Number((v - .15).toFixed(2))))}
          disabled={scale <= .65}
          style={{ minWidth: 38, height: 34, borderRadius: 8, border: '1px solid rgba(255,255,255,.14)', background: 'rgba(255,255,255,.06)', color: '#fff', cursor: 'pointer' }}
        >
          −
        </button>

        <span style={{ color: '#fff', fontSize: 12, minWidth: 54, textAlign: 'center' }}>
          {Math.round(scale * 100)}%
        </span>

        <button
          type="button"
          onClick={() => setScale(v => Math.min(2.2, Number((v + .15).toFixed(2))))}
          disabled={scale >= 2.2}
          style={{ minWidth: 38, height: 34, borderRadius: 8, border: '1px solid rgba(255,255,255,.14)', background: 'rgba(255,255,255,.06)', color: '#fff', cursor: 'pointer' }}
        >
          +
        </button>

        {pdf ? (
          <span style={{ color: '#b9bbc2', fontSize: 12, marginLeft: 8 }}>
            {pdf.numPages} {pdf.numPages === 1 ? 'página' : 'páginas'}
          </span>
        ) : null}
      </div>

      <div style={{ flex: '1 1 auto', minHeight: 0, overflow: 'auto', padding: 10 }}>
        {loading ? <div style={{ color: '#fff', padding: 28, textAlign: 'center' }}>Carregando contrato...</div> : null}
        {erro ? <div style={{ color: '#fff', padding: 28, textAlign: 'center' }}>{erro}</div> : null}

        {pdf && !loading && !erro
          ? Array.from({ length: pdf.numPages }, (_, index) => (
              <PdfPage
                key={index + 1}
                pdf={pdf}
                pageNumber={index + 1}
                scale={scale}
              />
            ))
          : null}
      </div>
    </div>
  )
}
