import { useEffect, useMemo, useState } from 'react'
import { listarClientes, resumoJornadaCliente } from '../services/api'

function texto(v, fallback = '—') {
  const s = String(v ?? '').trim()
  return s || fallback
}

function dataBR(v) {
  if (!v) return '—'
  const s = String(v).slice(0, 10)
  const [a, m, d] = s.split('-')
  return a && m && d ? `${d}/${m}/${a}` : String(v)
}

function badge(status) {
  const s = String(status || '').toUpperCase()
  if (s.includes('CONCLU') || s.includes('REALIZ') || s === 'ATIVO') return 'journey-badge journey-ok'
  if (s.includes('ATRAS') || s.includes('CANCEL') || s.includes('INAT')) return 'journey-badge journey-danger'
  return 'journey-badge journey-neutral'
}

function Card({ label, value }) {
  return (
    <div className="journey-kpi">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  )
}

export default function JornadaPage() {
  const [clientes, setClientes] = useState([])
  const [clienteId, setClienteId] = useState('')
  const [busca, setBusca] = useState('')
  const [dados, setDados] = useState(null)
  const [loadingClientes, setLoadingClientes] = useState(true)
  const [loading, setLoading] = useState(false)
  const [erro, setErro] = useState('')
  const [aba, setAba] = useState('metas')

  useEffect(() => {
    async function carregar() {
      setLoadingClientes(true)
      setErro('')
      try {
        const r = await listarClientes()
        setClientes(Array.isArray(r?.clientes) ? r.clientes : [])
      } catch (e) {
        setErro(e?.message || 'Não foi possível carregar os clientes.')
      } finally {
        setLoadingClientes(false)
      }
    }
    carregar()
  }, [])

  const clientesFiltrados = useMemo(() => {
    const q = busca.trim().toLowerCase()
    if (!q) return clientes
    return clientes.filter((c) => [c.nome_completo, c.empresa, c.id_cliente]
      .map((v) => String(v ?? '').toLowerCase()).join(' ').includes(q))
  }, [clientes, busca])

  async function carregarJornada(id = clienteId) {
    if (!id) return
    setLoading(true)
    setErro('')
    try {
      const r = await resumoJornadaCliente(id)
      setDados(r)
    } catch (e) {
      setDados(null)
      setErro(e?.message || 'Não foi possível carregar a jornada.')
    } finally {
      setLoading(false)
    }
  }

  function escolherCliente(id) {
    setClienteId(id)
    carregarJornada(id)
  }

  const c = dados?.cliente || {}
  const j = dados?.jornada || {}
  const metas = Array.isArray(dados?.metas) ? dados.metas : []
  const atividades = Array.isArray(dados?.atividades) ? dados.atividades : []
  const sessoes = Array.isArray(dados?.sessoes) ? dados.sessoes : []

  return (
    <div className="journey-page">
      <div className="page-heading-row">
        <div>
          <p className="eyebrow">GESTÃO DA JORNADA</p>
          <h1>Jornada</h1>
          <p className="page-description">Acompanhamento individual conectado à API Node/PostgreSQL.</p>
        </div>
        {dados && <button className="secondary-button" onClick={() => carregarJornada()}>Atualizar</button>}
      </div>

      {erro && <div className="api-message error">{erro}</div>}

      <div className="journey-layout">
        <aside className="journey-client-panel">
          <div className="journey-panel-title">Clientes</div>
          <input
            className="journey-search"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar cliente..."
          />
          <div className="journey-client-list">
            {loadingClientes && <div className="journey-empty">Carregando clientes...</div>}
            {!loadingClientes && clientesFiltrados.map((cliente) => {
              const id = cliente.id_cliente || cliente.id
              return (
                <button
                  type="button"
                  key={id}
                  className={`journey-client-item ${clienteId === id ? 'active' : ''}`}
                  onClick={() => escolherCliente(id)}
                >
                  <strong>{texto(cliente.nome_completo, 'Cliente')}</strong>
                  <span>{texto(cliente.empresa, id)}</span>
                </button>
              )
            })}
            {!loadingClientes && !clientesFiltrados.length && <div className="journey-empty">Nenhum cliente encontrado.</div>}
          </div>
        </aside>

        <section className="journey-content">
          {!clienteId && (
            <div className="journey-welcome">
              <h2>Selecione um cliente</h2>
              <p>Escolha um cliente ao lado para visualizar jornada, metas, atividades e sessões.</p>
            </div>
          )}

          {clienteId && loading && <div className="journey-welcome"><h2>Carregando jornada...</h2></div>}

          {clienteId && !loading && dados && (
            <>
              <div className="journey-hero">
                <div>
                  <p className="eyebrow">CLIENTE</p>
                  <h2>{texto(c.NOME_COMPLETO, 'Cliente')}</h2>
                  <p>{texto(c.EMPRESA, 'Sem empresa informada')}</p>
                </div>
                <span className="journey-stage">{texto(c.ETAPA_JORNADA || j.ETAPA_JORNADA, 'Etapa não definida')}</span>
              </div>

              <div className="journey-kpis">
                <Card label="Health Score" value={`${Number(c.HEALTH_SCORE ?? j.HEALTH_SCORE ?? 0)}`} />
                <Card label="Metas" value={metas.length} />
                <Card label="Atividades" value={atividades.length} />
                <Card label="Sessões" value={sessoes.length} />
              </div>

              <div className="journey-summary-grid">
                <div className="journey-summary-card"><span>Objetivo principal</span><strong>{texto(c.OBJETIVO_PRINCIPAL || j.OBJETIVO_PRINCIPAL)}</strong></div>
                <div className="journey-summary-card"><span>Meta principal</span><strong>{texto(c.META_PRINCIPAL || j.META_PRINCIPAL)}</strong></div>
                <div className="journey-summary-card"><span>Mentor / Consultor</span><strong>{texto(c.MENTOR_CONSULTOR || j.MENTOR_CONSULTOR)}</strong></div>
                <div className="journey-summary-card"><span>Próxima sessão</span><strong>{dataBR(c.PROXIMA_SESSAO)}</strong></div>
              </div>

              <div className="journey-tabs">
                <button className={aba === 'metas' ? 'active' : ''} onClick={() => setAba('metas')}>Metas ({metas.length})</button>
                <button className={aba === 'atividades' ? 'active' : ''} onClick={() => setAba('atividades')}>Atividades ({atividades.length})</button>
                <button className={aba === 'sessoes' ? 'active' : ''} onClick={() => setAba('sessoes')}>Sessões ({sessoes.length})</button>
              </div>

              <div className="journey-table-wrap">
                {aba === 'metas' && (
                  metas.length ? <table className="journey-table"><thead><tr><th>Meta</th><th>Prazo</th><th>Progresso</th><th>Status</th></tr></thead><tbody>
                    {metas.map((m, i) => <tr key={m.ID_META || i}><td><strong>{texto(m.TITULO)}</strong><small>{texto(m.CATEGORIA, '')}</small></td><td>{dataBR(m.DATA_PREVISTA || m.DATA_LIMITE)}</td><td><div className="journey-progress"><div style={{width: `${Math.max(0, Math.min(100, Number(m.PERCENTUAL_CONCLUSAO || 0)))}%`}} /></div><span>{Number(m.PERCENTUAL_CONCLUSAO || 0)}%</span></td><td><span className={badge(m.STATUS)}>{texto(m.STATUS)}</span></td></tr>)}
                  </tbody></table> : <div className="journey-empty-large">Nenhuma meta cadastrada para este cliente.</div>
                )}

                {aba === 'atividades' && (
                  atividades.length ? <table className="journey-table"><thead><tr><th>Atividade</th><th>Prazo</th><th>Prioridade</th><th>Status</th></tr></thead><tbody>
                    {atividades.map((a, i) => <tr key={a.ID_ATIVIDADE || i}><td><strong>{texto(a.TITULO)}</strong><small>{texto(a.CATEGORIA, '')}</small></td><td>{dataBR(a.PRAZO)}</td><td>{texto(a.PRIORIDADE)}</td><td><span className={badge(a.STATUS)}>{texto(a.STATUS)}</span></td></tr>)}
                  </tbody></table> : <div className="journey-empty-large">Nenhuma atividade cadastrada para este cliente.</div>
                )}

                {aba === 'sessoes' && (
                  sessoes.length ? <table className="journey-table"><thead><tr><th>Data</th><th>Tipo</th><th>Pauta</th><th>Status</th></tr></thead><tbody>
                    {sessoes.map((s, i) => <tr key={s.ID_SESSAO || i}><td><strong>{dataBR(s.DATA)}</strong><small>{texto(s.HORA_INICIO, '')}</small></td><td>{texto(s.TIPO_SESSAO)}</td><td>{texto(s.PAUTA)}</td><td><span className={badge(s.STATUS)}>{texto(s.STATUS)}</span></td></tr>)}
                  </tbody></table> : <div className="journey-empty-large">Nenhuma sessão cadastrada para este cliente.</div>
                )}
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  )
}
