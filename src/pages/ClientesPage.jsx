import { useEffect, useMemo, useState } from 'react'
import {
  listarClientes,
  obterCliente,
  criarCliente,
  atualizarCliente
} from '../services/api'

function texto(valor, fallback = '—') {
  const v = String(valor ?? '').trim()
  return v || fallback
}

function telefoneCliente(cliente) {
  return texto(cliente?.whatsapp || cliente?.telefone)
}

function statusCliente(cliente) {
  if (cliente?.ativo === false) return 'INATIVO'
  return texto(
    cliente?.status_cliente ||
      cliente?.status_comercial ||
      (cliente?.ativo ? 'ATIVO' : ''),
    '—'
  ).toUpperCase()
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

const FORM_VAZIO = {
  nome_completo: '',
  cpf: '',
  cnpj: '',
  data_nascimento: '',
  telefone: '',
  whatsapp: '',
  email: '',
  cargo: '',
  empresa: '',
  nome_fantasia: '',
  segmento: '',
  cidade: '',
  estado: '',
  cep: '',
  endereco: '',
  instagram: '',
  origem_lead: '',
  responsavel: '',
  produto_servico: '',
  valor_contrato: '',
  forma_pagamento: '',
  status_cliente: 'ATIVO',
  etapa_jornada: '',
  mentor_consultor: '',
  objetivo_principal: '',
  meta_principal: '',
  observacoes: '',
  ativo: true
}

const CAMPOS_FORM = [
  ['nome_completo', 'Nome completo', 'text', true],
  ['cpf', 'CPF', 'text'],
  ['cnpj', 'CNPJ', 'text'],
  ['data_nascimento', 'Data de nascimento', 'date'],
  ['telefone', 'Telefone', 'text'],
  ['whatsapp', 'WhatsApp', 'text'],
  ['email', 'E-mail', 'email'],
  ['cargo', 'Cargo', 'text'],
  ['empresa', 'Empresa', 'text'],
  ['nome_fantasia', 'Nome fantasia', 'text'],
  ['segmento', 'Segmento', 'text'],
  ['cidade', 'Cidade', 'text'],
  ['estado', 'UF', 'text'],
  ['cep', 'CEP', 'text'],
  ['endereco', 'Endereço', 'text'],
  ['instagram', 'Instagram', 'text'],
  ['origem_lead', 'Origem do lead', 'text'],
  ['responsavel', 'Responsável', 'text'],
  ['produto_servico', 'Produto / Serviço', 'text'],
  ['valor_contrato', 'Valor do contrato', 'number'],
  ['forma_pagamento', 'Forma de pagamento', 'text'],
  ['etapa_jornada', 'Etapa da jornada', 'text'],
  ['mentor_consultor', 'Mentor / Consultor', 'text'],
  ['objetivo_principal', 'Objetivo principal', 'text'],
  ['meta_principal', 'Meta principal', 'text']
]

function normalizarParaForm(cliente = {}) {
  const form = { ...FORM_VAZIO }
  Object.keys(form).forEach((chave) => {
    if (cliente[chave] !== undefined && cliente[chave] !== null) {
      form[chave] = cliente[chave]
    }
  })

  if (form.data_nascimento) {
    form.data_nascimento = String(form.data_nascimento).slice(0, 10)
  }

  if (cliente.ativo === false) {
    form.ativo = false
    form.status_cliente = cliente.status_cliente || 'INATIVO'
  }

  return form
}

export default function ClientesPage() {
  const [clientes, setClientes] = useState([])
  const [busca, setBusca] = useState('')
  const [filtroStatus, setFiltroStatus] = useState('TODOS')
  const [loading, setLoading] = useState(true)
  const [erro, setErro] = useState('')
  const [sucesso, setSucesso] = useState('')
  const [clienteSelecionado, setClienteSelecionado] = useState(null)
  const [loadingDetalhe, setLoadingDetalhe] = useState(false)
  const [formAberto, setFormAberto] = useState(false)
  const [modoForm, setModoForm] = useState('novo')
  const [clienteBaseEdicao, setClienteBaseEdicao] = useState(null)
  const [form, setForm] = useState(FORM_VAZIO)
  const [salvando, setSalvando] = useState(false)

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

  function abrirNovoCliente() {
    setErro('')
    setSucesso('')
    setModoForm('novo')
    setClienteBaseEdicao(null)
    setForm({ ...FORM_VAZIO })
    setFormAberto(true)
  }

  async function abrirEdicao(cliente) {
    const id = cliente?.id_cliente || cliente?.id
    if (!id) return

    setErro('')
    setSucesso('')
    setLoadingDetalhe(true)

    try {
      const data = await obterCliente(id)
      const completo = data?.cliente || cliente
      setClienteBaseEdicao(completo)
      setForm(normalizarParaForm(completo))
      setModoForm('editar')
      setFormAberto(true)
      setClienteSelecionado(null)
    } catch (e) {
      setErro(e?.message || 'Não foi possível carregar os dados para edição.')
    } finally {
      setLoadingDetalhe(false)
    }
  }

  function alterarCampo(chave, valor) {
    setForm((atual) => ({ ...atual, [chave]: valor }))
  }

  async function salvarCliente(e) {
    e.preventDefault()
    setErro('')
    setSucesso('')

    if (!String(form.nome_completo || '').trim()) {
      setErro('Informe o nome completo do cliente.')
      return
    }

    setSalvando(true)

    try {
      const status = String(form.status_cliente || '').trim().toUpperCase() || 'ATIVO'
      const payloadForm = {
        ...form,
        nome_completo: String(form.nome_completo || '').trim(),
        valor_contrato: form.valor_contrato === '' ? null : Number(form.valor_contrato),
        ativo: status !== 'INATIVO',
        status_cliente: status
      }

      let resposta

      if (modoForm === 'editar') {
        const id = clienteBaseEdicao?.id_cliente || clienteBaseEdicao?.id
        if (!id) throw new Error('Cliente sem identificador para atualização.')

        // PUT da API substitui o cadastro completo. Por isso preservamos
        // os campos já existentes e sobrescrevemos apenas o que foi editado.
        resposta = await atualizarCliente(id, {
          ...clienteBaseEdicao,
          ...payloadForm
        })
      } else {
        resposta = await criarCliente(payloadForm)
      }

      setFormAberto(false)
      setClienteBaseEdicao(null)
      setForm({ ...FORM_VAZIO })
      setSucesso(
        resposta?.mensagem ||
          (modoForm === 'editar'
            ? 'Cliente atualizado com sucesso.'
            : 'Cliente cadastrado com sucesso.')
      )
      await carregarClientes()
    } catch (e) {
      setErro(e?.message || 'Não foi possível salvar o cliente.')
    } finally {
      setSalvando(false)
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
        <div className="clients-heading-actions">
          <button className="secondary-button" type="button" onClick={carregarClientes} disabled={loading}>
            {loading ? 'Atualizando...' : 'Atualizar'}
          </button>
          <button className="primary-button" type="button" onClick={abrirNovoCliente}>
            + Novo cliente
          </button>
        </div>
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

      {sucesso && <div className="success-box clients-feedback">{sucesso}</div>}
      {erro && <div className="error-box clients-feedback">{erro}</div>}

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
                        <button
                          className="link-button"
                          type="button"
                          onClick={() => abrirEdicao(cliente)}
                          disabled={loadingDetalhe}
                        >
                          Editar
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

            <div className="client-modal-footer">
              <button className="secondary-button" type="button" onClick={() => setClienteSelecionado(null)}>
                Fechar
              </button>
              <button className="primary-button" type="button" onClick={() => abrirEdicao(clienteSelecionado)}>
                Editar cliente
              </button>
            </div>
          </section>
        </div>
      )}

      {formAberto && (
        <div className="modal-backdrop" onMouseDown={() => !salvando && setFormAberto(false)}>
          <section className="client-modal client-form-modal" onMouseDown={(e) => e.stopPropagation()}>
            <form onSubmit={salvarCliente}>
              <div className="client-modal-header">
                <div>
                  <span className="eyebrow pink">{modoForm === 'editar' ? 'EDITAR CLIENTE' : 'NOVO CLIENTE'}</span>
                  <h2>{modoForm === 'editar' ? texto(form.nome_completo, 'Cliente') : 'Cadastrar cliente'}</h2>
                  <p>{modoForm === 'editar' ? 'Atualize os dados e salve as alterações.' : 'Preencha os dados principais do cliente.'}</p>
                </div>
                <button
                  className="modal-close"
                  type="button"
                  onClick={() => setFormAberto(false)}
                  disabled={salvando}
                  aria-label="Fechar"
                >
                  ×
                </button>
              </div>

              <div className="client-form-grid">
                {CAMPOS_FORM.map(([chave, label, tipo, obrigatorio]) => (
                  <label className={chave === 'nome_completo' ? 'client-form-field client-form-field-wide' : 'client-form-field'} key={chave}>
                    <span>{label}{obrigatorio ? ' *' : ''}</span>
                    <input
                      type={tipo}
                      step={tipo === 'number' ? '0.01' : undefined}
                      value={form[chave] ?? ''}
                      onChange={(e) => alterarCampo(chave, e.target.value)}
                      required={Boolean(obrigatorio)}
                    />
                  </label>
                ))}

                <label className="client-form-field">
                  <span>Status</span>
                  <select
                    value={form.status_cliente || 'ATIVO'}
                    onChange={(e) => alterarCampo('status_cliente', e.target.value)}
                  >
                    <option value="ATIVO">Ativo</option>
                    <option value="INATIVO">Inativo</option>
                  </select>
                </label>

                <label className="client-form-field client-form-field-full">
                  <span>Observações</span>
                  <textarea
                    rows="4"
                    value={form.observacoes ?? ''}
                    onChange={(e) => alterarCampo('observacoes', e.target.value)}
                  />
                </label>
              </div>

              <div className="client-modal-footer">
                <button className="secondary-button" type="button" onClick={() => setFormAberto(false)} disabled={salvando}>
                  Cancelar
                </button>
                <button className="primary-button" type="submit" disabled={salvando}>
                  {salvando ? 'Salvando...' : modoForm === 'editar' ? 'Salvar alterações' : 'Cadastrar cliente'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </>
  )
}
