import { useEffect, useState } from 'react'
import { dashboardCrm } from '../services/api'

function money(value) {
  return Number(value || 0).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  })
}

export default function DashboardPage() {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    dashboardCrm()
      .then(setData)
      .catch(err => setError(err?.message || 'Falha ao carregar Dashboard.'))
  }, [])

  const cards = [
    ['Clientes', data?.clientes ?? data?.totalClientes ?? 0],
    ['Clientes ativos', data?.clientesAtivos ?? data?.ativos ?? 0],
    ['Leads', data?.leads ?? 0],
    ['Vendas', data?.vendas ?? 0],
    ['Receita recebida', money(data?.receitaRecebida ?? 0)]
  ]

  return (
    <>
      <div className="page-heading">
        <span className="eyebrow">VISÃO GERAL</span>
        <h1>Dashboard</h1>
        <p>Dados carregados diretamente da API Node/PostgreSQL.</p>
      </div>

      {error ? <div className="error-box">{error}</div> : null}

      <div className="kpi-grid">
        {cards.map(([label, value]) => (
          <article className="kpi-card" key={label}>
            <span>{label}</span>
            <strong>{value}</strong>
          </article>
        ))}
      </div>

      <article className="panel">
        <h2>Base 2.0 conectada</h2>
        <p>
          Login JWT, sessão e Dashboard já estão fora do Apps Script.
          Os módulos serão migrados em sequência sem alterar a versão atual.
        </p>
      </article>
    </>
  )
}
