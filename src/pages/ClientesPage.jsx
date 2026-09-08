import { useEffect, useMemo, useState } from 'react'
import { listarClientes, obterCliente } from '../services/api'

function texto(valor, fallback = '—') {
  const v = String(valor ?? '').trim()
  return v || fallback
}

function telefoneCliente(cliente) {
  return texto(cliente?.whatsapp || cliente?.telefone)
}

function statusCliente(cliente) {
  if (cliente?.ativo === false) return 'INATIVO'
  return texto(cliente?.status_cliente || cliente?.status_comercial || (cliente?.ativo ? 'ATIVO' : ''), '—').toUpperCase()
}

function statusClasse(status) {
  const s = String(status || '').toUpperCase()
  if (s === 'ATIVO' || s.includes('ATIV')) return 'status-badge status-active'
  if (s === 'INATIVO' || s.includes('INAT')) return 'status-badge status-inactive'
  return 'status-badge status-neutral'
}

function formatarMoeda(valor) {
  const numero = Number(valor)
  if (!Number.isFinite(numero)) return '—'
  return numero.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}

function CampoDetalhe({ label, value }) {
  return (
    <div className="client-detail-item">
      <span>{label}</span>
      <strong>{texto(value)}</strong>
    </div>
  )
}

export default function ClientesPage() {
  const [clientes, setClientes] = useState([])
  const [busca, setBusca] = useState('')
  const [filtroStatus, setFiltroStatus] = useState('TODOS')
  const [loading, setLoading] = useState(true)
  const [erro, setErro] = useState('')
  const [clienteSelecionado, setClienteSelecionado] = useState(null)
  const [loadingDetalhe, setLoadingDetalhe] = useState(false)

  async function carregarClientes() {
    setLoading(true)
    setErro('')

    try {
      const data = await listarClientes()
      setClientes(Array.isArray(data?.clientes) ? data.clientes : [])
    } catch (e) {
      setErro(e?.message || 'Não foi possível carregar os clientes.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    carregarClientes()
  }, [])

  const clientesFiltrados = useMemo(() => {
    const termo = busca.trim().toLowerCase()

    return clientes.filter((cliente) => {
      const status = statusCliente(cliente)
      const atendeStatus = filtroStatus === 'TODOS' || status === filtroStatus

      if (!atendeStatus) return false
      if (!termo) return true

      const base = [
        cliente?.nome_completo,
        cliente?.id_cliente,
        cliente?.cpf,
        cliente?.cnpj,
        cliente?.telefone,
        cliente?.whatsapp,
        cliente?.email,
        cliente?.empresa,
        cliente?.nome_fantasia,
        cliente?.cidade,
        cliente?.estado,
        cliente?.produto_servico,
        cliente?.mentor_consultor
      ]
        .map((v) => String(v ?? '').toLowerCase())
        .join(' ')

      return base.includes(termo)
    })
  }, [clientes, busca, filtroStatus])

  const totalAtivos = useMemo(
    () => clientes.filter((c) => statusCliente(c) === 'ATIVO').length,
    [clientes]
  )

  async function abrirCliente(cliente) {
    const id = cliente?.id_cliente || cliente?.id
    if (!id) return

    setLoadingDetalhe(true)
    setErro('')

    try {
      const data = await obterCliente(id)
      setClienteSelecionado(data?.cliente || cliente)
    } catch (e) {
      setErro(e?.message || 'Não foi possível abrir a ficha do cliente.')
    } finally {
      setLoadingDetalhe(false)
    }
  }

  return (
    <>
      <div className="page-heading clients-heading">
        <div>
          <span className="eyebrow">GESTÃO DE CLIENTES</span>
          <h1>Clientes</h1>
          <p>Base carregada diretamente da API Node/PostgreSQL.</p>
        </div>
        <button className="secondary-button" type="button" onClick={carregarClientes} disabled={loading}>
          {loading ? 'Atualizando...' : 'Atualizar'}
        </button>
      </div>

      <div className="clients-kpis">
        <div className="kpi-card">
          <span>Total de clientes</span>
          <strong>{clientes.length}</strong>
        </div>
        <div className="kpi-card">
          <span>Clientes ativos</span>
          <strong>{totalAtivos}</strong>
        </div>
        <div className="kpi-card">
          <span>Exibidos</span>
          <strong>{clientesFiltrados.length}</strong>
        </div>
      </div>

      <div className="panel clients-panel">
        <div className="clients-toolbar">
          <div className="clients-search-wrap">
            <input
              className="clients-search"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Buscar por nome, telefone, CPF/CNPJ, empresa, cidade..."
            />
          </div>

          <select
            className="clients-filter"
            value={filtroStatus}
            onChange={(e) => setFiltroStatus(e.target.value)}
          >
            <option value="TODOS">Todos os status</option>
            <option value="ATIVO">Ativos</option>
            <option value="INATIVO">Inativos</option>
          </select>
        </div>

        {erro && <div className="error-box clients-error">{erro}</div>}

        {loading ? (
          <div className="empty-state">Carregando clientes...</div>
        ) : clientesFiltrados.length === 0 ? (
          <div className="empty-state">Nenhum cliente encontrado.</div>
        ) : (
          <div className="table-scroll">
            <table className="clients-table">
              <thead>
                <tr>
                  <th>Cliente</th>
                  <th>Telefone</th>
                  <th>Produto / Serviço</th>
                  <th>Responsável</th>
                  <th>Status</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {clientesFiltrados.map((cliente) => {
                  const status = statusCliente(cliente)
                  return (
                    <tr key={cliente.id || cliente.id_cliente}>
                      <td>
                        <div className="client-name-cell">
                          <strong>{texto(cliente.nome_completo)}</strong>
                          <span>{texto(cliente.email || cliente.empresa || cliente.nome_fantasia, '')}</span>
                        </div>
                      </td>
                      <td>{telefoneCliente(cliente)}</td>
                      <td>{texto(cliente.produto_servico)}</td>
                      <td>{texto(cliente.mentor_consultor || cliente.responsavel)}</td>
                      <td><span className={statusClasse(status)}>{status}</span></td>
                      <td className="clients-actions-cell">
                        <button
                          className="link-button"
                          type="button"
                          onClick={() => abrirCliente(cliente)}
                          disabled={loadingDetalhe}
                        >
                          Visualizar
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {clienteSelecionado && (
        <div className="modal-backdrop" onMouseDown={() => setClienteSelecionado(null)}>
          <section className="client-modal" onMouseDown={(e) => e.stopPropagation()}>
            <div className="client-modal-header">
              <div>
                <span className="eyebrow pink">FICHA DO CLIENTE</span>
                <h2>{texto(clienteSelecionado.nome_completo)}</h2>
                <p>{texto(clienteSelecionado.id_cliente, 'Cadastro AVANTE CX')}</p>
              </div>
              <button className="modal-close" type="button" onClick={() => setClienteSelecionado(null)} aria-label="Fechar">
                ×
              </button>
            </div>

            <div className="client-detail-grid">
              <CampoDetalhe label="Status" value={statusCliente(clienteSelecionado)} />
              <CampoDetalhe label="Telefone" value={clienteSelecionado.telefone} />
              <CampoDetalhe label="WhatsApp" value={clienteSelecionado.whatsapp} />
              <CampoDetalhe label="E-mail" value={clienteSelecionado.email} />
              <CampoDetalhe label="CPF" value={clienteSelecionado.cpf} />
              <CampoDetalhe label="CNPJ" value={clienteSelecionado.cnpj} />
              <CampoDetalhe label="Empresa" value={clienteSelecionado.empresa || clienteSelecionado.nome_fantasia} />
              <CampoDetalhe label="Cidade / UF" value={[clienteSelecionado.cidade, clienteSelecionado.estado].filter(Boolean).join(' / ')} />
              <CampoDetalhe label="Produto / Serviço" value={clienteSelecionado.produto_servico} />
              <CampoDetalhe label="Valor do contrato" value={formatarMoeda(clienteSelecionado.valor_contrato)} />
              <CampoDetalhe label="Responsável" value={clienteSelecionado.mentor_consultor || clienteSelecionado.responsavel} />
              <CampoDetalhe label="Etapa da jornada" value={clienteSelecionado.etapa_jornada} />
            </div>

            {clienteSelecionado.observacoes && (
              <div className="client-notes">
                <span>Observações</span>
                <p>{clienteSelecionado.observacoes}</p>
              </div>
            )}
          </section>
        </div>
      )}
    </>
  )
}
