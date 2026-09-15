import { useEffect, useMemo, useState } from 'react'
import {
  listarClientes,
  obterCliente,
  criarCliente,
  atualizarCliente,
  listarAnexosCliente,
  anexarArquivoCliente,
  excluirAnexoCliente,
  baixarAnexoCliente,
  visualizarAnexoCliente,
  listarClicksignCliente,
  enviarContratoClicksign,
  sincronizarClicksign
} from '../services/api'



function somenteDigitos(valor, limite) {
  return String(valor ?? '').replace(/\D/g, '').slice(0, limite)
}

function mascararCpf(valor) {
  const v = somenteDigitos(valor, 11)
  return v
    .replace(/^(\d{3})(\d)/, '$1.$2')
    .replace(/^(\d{3})\.(\d{3})(\d)/, '$1.$2.$3')
    .replace(/(\d{3})(\d{1,2})$/, '$1-$2')
}

function mascararCnpj(valor) {
  const v = somenteDigitos(valor, 14)
  return v
    .replace(/^(\d{2})(\d)/, '$1.$2')
    .replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3')
    .replace(/\.(\d{3})(\d)/, '.$1/$2')
    .replace(/(\d{4})(\d{1,2})$/, '$1-$2')
}

function mascararTelefone(valor) {
  const v = somenteDigitos(valor, 11)
  if (!v) return ''
  if (v.length <= 10) {
    return v
      .replace(/^(\d{2})(\d)/, '($1) $2')
      .replace(/(\d{4})(\d{1,4})$/, '$1-$2')
  }
  return v
    .replace(/^(\d{2})(\d)/, '($1) $2')
    .replace(/(\d{5})(\d{1,4})$/, '$1-$2')
}

function mascararCep(valor) {
  const v = somenteDigitos(valor, 8)
  return v.replace(/^(\d{5})(\d)/, '$1-$2')
}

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
  bairro: '',
  cep: '',
  endereco: '',
  instagram: '',
  origem_lead: '',
  responsavel: '',
  produto_servico: '',
  valor_contrato: '',
  data_inicio_contrato: '',
  data_fim_contrato: '',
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
  ['bairro', 'Bairro', 'text'],
  ['cep', 'CEP', 'text'],
  ['endereco', 'Endereço', 'text'],
  ['instagram', 'Instagram', 'text'],
  ['origem_lead', 'Origem do lead', 'text'],
  ['responsavel', 'Responsável', 'text'],
  ['produto_servico', 'Produto / Serviço', 'text'],
  ['valor_contrato', 'Valor do contrato', 'number'],
  ['data_inicio_contrato', 'Início do contrato', 'date'],
  ['data_fim_contrato', 'Fim do contrato', 'date'],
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
  if (form.data_inicio_contrato) {
    form.data_inicio_contrato = String(form.data_inicio_contrato).slice(0, 10)
  }
  if (form.data_fim_contrato) {
    form.data_fim_contrato = String(form.data_fim_contrato).slice(0, 10)
  }

  if (cliente.ativo === false) {
    form.ativo = false
    form.status_cliente = cliente.status_cliente || 'INATIVO'
  }

  form.cpf = mascararCpf(form.cpf)
  form.cnpj = mascararCnpj(form.cnpj)
  form.telefone = mascararTelefone(form.telefone)
  form.whatsapp = mascararTelefone(form.whatsapp)
  form.cep = mascararCep(form.cep)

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
  const [consultandoCep, setConsultandoCep] = useState(false)
  const [cepErro, setCepErro] = useState('')
  const [anexos, setAnexos] = useState([])
  const [anexosLoading, setAnexosLoading] = useState(false)
  const [anexosErro, setAnexosErro] = useState('')
  const [enviandoAnexo, setEnviandoAnexo] = useState(false)
  const [categoriaAnexo, setCategoriaAnexo] = useState('CONTRATO')
  const [anexosPendentes, setAnexosPendentes] = useState([])
  const [clicksignIntegracoes, setClicksignIntegracoes] = useState([])
  const [clicksignLoading, setClicksignLoading] = useState(false)
  const [clicksignErro, setClicksignErro] = useState('')
  const [clicksignEnviandoId, setClicksignEnviandoId] = useState(null)
  const [pdfViewer, setPdfViewer] = useState(null)
  const [pdfViewerLoading, setPdfViewerLoading] = useState(false)
  const [pdfViewerErro, setPdfViewerErro] = useState('')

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
      const selecionado = data?.cliente || cliente
      setClienteSelecionado(selecionado)
      carregarAnexos(selecionado)
      carregarClicksign(selecionado)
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
    setAnexosPendentes([])
    setAnexosErro('')
    setClicksignIntegracoes([])
    setClicksignErro('')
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
      setAnexosPendentes([])
      setAnexosErro('')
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
    let novoValor = valor
    if (chave === 'cpf') novoValor = mascararCpf(valor)
    if (chave === 'cnpj') novoValor = mascararCnpj(valor)
    if (chave === 'telefone' || chave === 'whatsapp') novoValor = mascararTelefone(valor)
    if (chave === 'cep') novoValor = mascararCep(valor)
    if (chave === 'estado') novoValor = String(valor || '').toUpperCase().slice(0, 2)
    setForm((atual) => ({ ...atual, [chave]: novoValor }))
  }

  useEffect(() => {
    const cep = somenteDigitos(form.cep, 8)
    if (cep.length !== 8) {
      setCepErro('')
      return
    }

    const controller = new AbortController()
    const timer = setTimeout(async () => {
      setConsultandoCep(true)
      setCepErro('')
      try {
        const response = await fetch(`https://viacep.com.br/ws/${cep}/json/`, { signal: controller.signal })
        if (!response.ok) throw new Error('Falha na consulta do CEP')
        const data = await response.json()
        if (data?.erro) {
          setCepErro('CEP não encontrado. Você pode preencher o endereço manualmente.')
          return
        }
        setForm((atual) => ({
          ...atual,
          endereco: data.logradouro || atual.endereco,
          cidade: data.localidade || atual.cidade,
          estado: data.uf || atual.estado
        }))
      } catch (e) {
        if (e?.name !== 'AbortError') setCepErro('Não foi possível consultar o CEP agora. Preencha o endereço manualmente.')
      } finally {
        setConsultandoCep(false)
      }
    }, 350)

    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [form.cep])

  async function carregarAnexos(cliente) {
    const id = cliente?.id_cliente || cliente?.id
    if (!id) return
    setAnexosLoading(true)
    setAnexosErro('')
    try {
      const data = await listarAnexosCliente(id)
      setAnexos(Array.isArray(data?.anexos) ? data.anexos : Array.isArray(data) ? data : [])
    } catch (e) {
      setAnexos([])
      if (e?.status === 404) {
        setAnexosErro('O backend ainda não possui a rota de anexos. As demais funções do cliente continuam disponíveis.')
      } else {
        setAnexosErro(e?.message || 'Não foi possível carregar os anexos.')
      }
    } finally {
      setAnexosLoading(false)
    }
  }

  async function carregarClicksign(cliente) {
    const id = cliente?.id_cliente || cliente?.id
    if (!id) return
    setClicksignLoading(true)
    setClicksignErro('')
    try {
      const data = await listarClicksignCliente(id)
      setClicksignIntegracoes(Array.isArray(data?.integracoes) ? data.integracoes : [])
    } catch (e) {
      setClicksignIntegracoes([])
      if (e?.status === 503) {
        setClicksignErro('Clicksign ainda não configurada no Railway.')
      } else if (e?.status !== 404) {
        setClicksignErro(e?.message || 'Não foi possível consultar a Clicksign.')
      }
    } finally {
      setClicksignLoading(false)
    }
  }

  function integracaoDoAnexo(anexoId) {
    return clicksignIntegracoes.find((item) => String(item?.anexo_id) === String(anexoId)) || null
  }

  async function enviarParaClicksign(anexo) {
    const cliente = clienteSelecionado
    const clienteId = cliente?.id_cliente || cliente?.id
    const anexoId = anexo?.id || anexo?.id_anexo
    if (!clienteId || !anexoId) return

    const email = String(cliente?.email || '').trim()
    const nome = String(cliente?.nome_completo || '').trim()
    if (!email || !email.includes('@')) {
      setClicksignErro('Cadastre um e-mail válido no cliente antes de enviar o contrato para assinatura.')
      return
    }
    if (nome.split(/\s+/).filter(Boolean).length < 2) {
      setClicksignErro('Cadastre o nome completo do cliente antes de enviar para assinatura.')
      return
    }

    if (!window.confirm(`Enviar este contrato para assinatura de ${nome} pelo e-mail ${email}?`)) return

    setClicksignEnviandoId(anexoId)
    setClicksignErro('')
    try {
      await enviarContratoClicksign(clienteId, {
        anexo_id: anexoId,
        signatario_nome: nome,
        signatario_email: email,
        signatario_cpf: cliente?.cpf || ''
      })
      await carregarClicksign(cliente)
    } catch (e) {
      setClicksignErro(e?.message || 'Não foi possível enviar o contrato para a Clicksign.')
    } finally {
      setClicksignEnviandoId(null)
    }
  }

  async function sincronizarAssinatura(integracao) {
    const clienteId = clienteSelecionado?.id_cliente || clienteSelecionado?.id
    if (!clienteId || !integracao?.id) return
    setClicksignErro('')
    try {
      await sincronizarClicksign(clienteId, integracao.id)
      await carregarClicksign(clienteSelecionado)
    } catch (e) {
      setClicksignErro(e?.message || 'Não foi possível sincronizar o status da assinatura.')
    }
  }

  function fecharPdfViewer() {
    setPdfViewer((atual) => {
      if (atual?.url) URL.revokeObjectURL(atual.url)
      return null
    })
    setPdfViewerErro('')
    setPdfViewerLoading(false)
  }

  async function visualizarPdf(anexo) {
    const clienteId = clienteSelecionado?.id_cliente || clienteSelecionado?.id
    const anexoId = anexo?.id || anexo?.id_anexo
    const nome = anexo?.nome_original || anexo?.nome_arquivo || anexo?.nome || 'Contrato.pdf'

    if (!clienteId || !anexoId) return

    if (!String(nome).toLowerCase().endsWith('.pdf')) {
      setAnexosErro('A visualização interna está disponível apenas para arquivos PDF.')
      return
    }

    fecharPdfViewer()
    setPdfViewerLoading(true)
    setPdfViewerErro('')

    try {
      const resultado = await visualizarAnexoCliente(clienteId, anexoId)
      setPdfViewer({ url: resultado.url, nome })
    } catch (e) {
      setPdfViewerErro(e?.message || 'Não foi possível abrir o PDF.')
    } finally {
      setPdfViewerLoading(false)
    }
  }
  async function enviarAnexo(arquivo) {
    const cliente = clienteSelecionado
    const id = cliente?.id_cliente || cliente?.id
    if (!id || !arquivo) return
    const permitidos = ['application/pdf', 'image/jpeg', 'image/png', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document']
    if (!permitidos.includes(arquivo.type)) {
      setAnexosErro('Formato não permitido. Use PDF, JPG, PNG ou DOCX.')
      return
    }
    if (arquivo.size > 10 * 1024 * 1024) {
      setAnexosErro('O arquivo deve ter no máximo 10 MB.')
      return
    }
    setEnviandoAnexo(true)
    setAnexosErro('')
    try {
      await anexarArquivoCliente(id, arquivo, categoriaAnexo)
      await carregarAnexos(cliente)
    } catch (e) {
      setAnexosErro(e?.message || 'Não foi possível enviar o arquivo.')
    } finally {
      setEnviandoAnexo(false)
    }
  }

  async function removerAnexo(anexo) {
    const id = clienteSelecionado?.id_cliente || clienteSelecionado?.id
    const anexoId = anexo?.id || anexo?.id_anexo
    if (!id || !anexoId) return
    if (!window.confirm('Excluir este arquivo?')) return
    try {
      await excluirAnexoCliente(id, anexoId)
      await carregarAnexos(clienteSelecionado)
    } catch (e) {
      setAnexosErro(e?.message || 'Não foi possível excluir o arquivo.')
    }
  }

  function adicionarAnexoPendente(arquivo) {
    if (!arquivo) return
    const permitidos = ['application/pdf', 'image/jpeg', 'image/png', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document']
    if (!permitidos.includes(arquivo.type)) {
      setAnexosErro('Formato não permitido. Use PDF, JPG, PNG ou DOCX.')
      return
    }
    if (arquivo.size > 10 * 1024 * 1024) {
      setAnexosErro('O arquivo deve ter no máximo 10 MB.')
      return
    }
    setAnexosErro('')
    setAnexosPendentes((atual) => [...atual, {
      idLocal: `${Date.now()}-${Math.random()}`,
      arquivo,
      categoria: categoriaAnexo
    }])
  }

  function removerAnexoPendente(idLocal) {
    setAnexosPendentes((atual) => atual.filter((item) => item.idLocal !== idLocal))
  }

  async function enviarAnexosPendentes(clienteId) {
    if (!clienteId || anexosPendentes.length === 0) return { enviados: 0, falhas: 0 }
    let enviados = 0
    let falhas = 0
    for (const item of anexosPendentes) {
      try {
        await anexarArquivoCliente(clienteId, item.arquivo, item.categoria)
        enviados += 1
      } catch (e) {
        falhas += 1
        if (e?.status === 401) {
          throw new Error('Sua sessão expirou ou não foi aceita pela rota de anexos. O cliente foi salvo, mas o arquivo não foi enviado. Entre novamente no sistema e tente anexar pela ficha do cliente.')
        }
      }
    }
    return { enviados, falhas }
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

      const clienteIdSalvo =
        (modoForm === 'editar' ? (clienteBaseEdicao?.id_cliente || clienteBaseEdicao?.id) : null) ||
        resposta?.cliente?.id_cliente ||
        resposta?.cliente?.id ||
        resposta?.id_cliente ||
        resposta?.id

      if (anexosPendentes.length > 0) {
        if (!clienteIdSalvo) {
          throw new Error('O cliente foi salvo, mas a API não retornou o identificador necessário para vincular os anexos. Abra a ficha do cliente e anexe os arquivos por lá.')
        }
        const resultadoAnexos = await enviarAnexosPendentes(clienteIdSalvo)
        if (resultadoAnexos.falhas > 0) {
          throw new Error(`Cliente salvo, mas ${resultadoAnexos.falhas} arquivo(s) não puderam ser enviado(s). Tente novamente pela ficha do cliente.`)
        }
      }

      setFormAberto(false)
      setClienteBaseEdicao(null)
      setForm({ ...FORM_VAZIO })
      setAnexosPendentes([])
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
              <CampoDetalhe label="Telefone" value={mascararTelefone(clienteSelecionado.telefone)} />
              <CampoDetalhe label="WhatsApp" value={mascararTelefone(clienteSelecionado.whatsapp)} />
              <CampoDetalhe label="E-mail" value={clienteSelecionado.email} />
              <CampoDetalhe label="CPF" value={mascararCpf(clienteSelecionado.cpf)} />
              <CampoDetalhe label="CNPJ" value={mascararCnpj(clienteSelecionado.cnpj)} />
              <CampoDetalhe label="Empresa" value={clienteSelecionado.empresa || clienteSelecionado.nome_fantasia} />
              <CampoDetalhe label="Cidade / UF" value={[clienteSelecionado.cidade, clienteSelecionado.estado].filter(Boolean).join(' / ')} />
              <CampoDetalhe label="Produto / Serviço" value={clienteSelecionado.produto_servico} />
              <CampoDetalhe label="Valor do contrato" value={formatarMoeda(clienteSelecionado.valor_contrato)} />
              <CampoDetalhe label="Início do contrato" value={clienteSelecionado.data_inicio_contrato ? String(clienteSelecionado.data_inicio_contrato).slice(0, 10).split('-').reverse().join('/') : ''} />
              <CampoDetalhe label="Fim do contrato" value={clienteSelecionado.data_fim_contrato ? String(clienteSelecionado.data_fim_contrato).slice(0, 10).split('-').reverse().join('/') : ''} />
              <CampoDetalhe label="Responsável" value={clienteSelecionado.mentor_consultor || clienteSelecionado.responsavel} />
              <CampoDetalhe label="Etapa da jornada" value={clienteSelecionado.etapa_jornada} />
            </div>

            <div className="client-files-section">
              <div className="client-files-head">
                <div>
                  <span>Documentos e arquivos</span>
                  <small>Contratos, diagnósticos e outros documentos do cliente.</small>
                </div>
                <div className="client-files-upload">
                  <select value={categoriaAnexo} onChange={(e) => setCategoriaAnexo(e.target.value)} disabled={enviandoAnexo}>
                    <option value="CONTRATO">Contrato</option>
                    <option value="DIAGNOSTICO">Diagnóstico</option>
                    <option value="OUTRO">Outro</option>
                  </select>
                  <label className="secondary-button client-file-picker">
                    {enviandoAnexo ? 'Enviando...' : '+ Anexar arquivo'}
                    <input
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png,.docx"
                      disabled={enviandoAnexo}
                      onChange={(e) => {
                        const arquivo = e.target.files?.[0]
                        if (arquivo) enviarAnexo(arquivo)
                        e.target.value = ''
                      }}
                    />
                  </label>
                </div>
              </div>
              {anexosErro && <div className="api-message error client-files-message">{anexosErro}</div>}
              {clicksignErro && <div className="api-message error client-files-message">{clicksignErro}</div>}
              {clicksignLoading && <div className="client-files-empty">Consultando assinaturas Clicksign...</div>}
              {anexosLoading ? (
                <div className="client-files-empty">Carregando arquivos...</div>
              ) : anexos.length === 0 ? (
                <div className="client-files-empty">Nenhum arquivo anexado.</div>
              ) : (
                <div className="client-files-list">
                  {anexos.map((anexo) => {
                    const anexoId = anexo?.id || anexo?.id_anexo
                    const nome = anexo?.nome_original || anexo?.nome_arquivo || anexo?.nome || 'Arquivo'
                    const categoria = anexo?.categoria || anexo?.tipo || 'OUTRO'
                    return (
                      <div className="client-file-row" key={anexoId || nome}>
                        <div>
                          <strong>{nome}</strong>
                          <span>{String(categoria).replaceAll('_', ' ')}</span>
                        </div>
                        <div className="client-file-actions">
                          {String(categoria).toUpperCase() === 'CONTRATO' && (() => {
                            const assinatura = integracaoDoAnexo(anexoId)
                            return assinatura ? (
                              <>
                                <span className={`clicksign-badge clicksign-${String(assinatura.status || '').toLowerCase()}`}>
                                  {String(assinatura.status || 'ENVIADO').replaceAll('_', ' ')}
                                </span>
                                <button type="button" className="link-button" onClick={() => sincronizarAssinatura(assinatura)}>Sincronizar</button>
                              </>
                            ) : (
                              <button
                                type="button"
                                className="link-button clicksign-send"
                                disabled={clicksignEnviandoId === anexoId}
                                onClick={() => enviarParaClicksign(anexo)}
                              >
                                {clicksignEnviandoId === anexoId ? 'Enviando...' : 'Enviar para Clicksign'}
                              </button>
                            )
                          })()}
                          {String(nome).toLowerCase().endsWith('.pdf') && (
                            <button
                              type="button"
                              className="link-button client-pdf-view-button"
                              onClick={() => visualizarPdf(anexo)}
                            >
                              Visualizar
                            </button>
                          )}
<button type="button" className="link-button" onClick={() => baixarAnexoCliente(clienteSelecionado.id_cliente || clienteSelecionado.id, anexoId, nome)}>Baixar</button>
                          <button type="button" className="link-button danger-link" onClick={() => removerAnexo(anexo)}>Excluir</button>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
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

      {(pdfViewer || pdfViewerLoading || pdfViewerErro) && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Visualizador de contrato em PDF"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 3000,
            background: 'rgba(0,0,0,.72)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 18
          }}
        >
          <div
            style={{
              width: 'min(1180px, 96vw)',
              height: '88vh',
              minHeight: 520,
              background: '#111216',
              borderRadius: 16,
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
              border: '1px solid rgba(255,255,255,.12)'
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 16,
                padding: '14px 16px',
                borderBottom: '1px solid rgba(255,255,255,.1)',
                color: '#fff'
              }}
            >
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 10, fontWeight: 800, letterSpacing: '.14em', color: '#ec5f9c' }}>
                  CONTRATO
                </div>
                <div style={{ fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {pdfViewer?.nome || 'Visualizando PDF'}
                </div>
              </div>

              <button
                type="button"
                onClick={fecharPdfViewer}
                aria-label="Fechar PDF"
                title="Fechar"
                style={{
                  width: 42,
                  height: 42,
                  borderRadius: 10,
                  border: '1px solid rgba(255,255,255,.15)',
                  background: 'rgba(255,255,255,.06)',
                  color: '#fff',
                  fontSize: 26,
                  cursor: 'pointer'
                }}
              >
                ×
              </button>
            </div>

            <div style={{ flex: 1, minHeight: 0, background: '#25272c' }}>
              {pdfViewerLoading && (
                <div style={{ color: '#fff', padding: 28, textAlign: 'center' }}>
                  Carregando contrato...
                </div>
              )}

              {pdfViewerErro && (
                <div style={{ color: '#fff', padding: 28, textAlign: 'center' }}>
                  {pdfViewerErro}
                </div>
              )}

              {pdfViewer?.url && (
                <iframe
                  src={`${pdfViewer.url}#toolbar=1&navpanes=0`}
                  title={`Contrato ${pdfViewer.nome || ''}`}
                  style={{
                    width: '100%',
                    height: '100%',
                    minHeight: 480,
                    border: 0,
                    background: '#fff'
                  }}
                />
              )}
            </div>
          </div>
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
                      inputMode={['cpf','cnpj','telefone','whatsapp','cep'].includes(chave) ? 'numeric' : undefined}
                      maxLength={chave === 'cpf' ? 14 : chave === 'cnpj' ? 18 : (chave === 'telefone' || chave === 'whatsapp') ? 15 : chave === 'cep' ? 9 : undefined}
                    />
                    {chave === 'cep' && consultandoCep && <small className="field-helper">Consultando CEP...</small>}
                    {chave === 'cep' && cepErro && <small className="field-helper error">{cepErro}</small>}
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

              <div className="client-files-section client-files-form-section">
                <div className="client-files-head">
                  <div>
                    <span>Documentos e arquivos</span>
                    <small>Adicione contratos, diagnósticos, PDFs, imagens ou DOCX. Máximo de 10 MB por arquivo.</small>
                  </div>
                  <div className="client-files-upload">
                    <select value={categoriaAnexo} onChange={(e) => setCategoriaAnexo(e.target.value)} disabled={salvando}>
                      <option value="CONTRATO">Contrato</option>
                      <option value="DIAGNOSTICO">Diagnóstico</option>
                      <option value="OUTRO">Outro</option>
                    </select>
                    <label className="secondary-button client-file-picker">
                      + Anexar arquivo
                      <input
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png,.docx,application/pdf,image/jpeg,image/png,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                        disabled={salvando}
                        onChange={(e) => {
                          const arquivo = e.target.files?.[0]
                          if (arquivo) adicionarAnexoPendente(arquivo)
                          e.target.value = ''
                        }}
                      />
                    </label>
                  </div>
                </div>
                {anexosErro && <div className="api-message error client-files-message">{anexosErro}</div>}
                {anexosPendentes.length === 0 ? (
                  <div className="client-files-empty">Nenhum arquivo selecionado para envio.</div>
                ) : (
                  <div className="client-files-list">
                    {anexosPendentes.map((item) => (
                      <div className="client-file-row" key={item.idLocal}>
                        <div>
                          <strong>{item.arquivo.name}</strong>
                          <span>{item.categoria} · {(item.arquivo.size / 1024 / 1024).toFixed(2)} MB</span>
                        </div>
                        <div className="client-file-actions">
                          <button type="button" className="link-button danger-link" onClick={() => removerAnexoPendente(item.idLocal)} disabled={salvando}>Remover</button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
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

