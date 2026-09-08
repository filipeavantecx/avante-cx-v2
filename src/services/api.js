const API_BASE =
  import.meta.env.VITE_AVANTE_API_BASE ||
  'https://avante-cx-api-production.up.railway.app'

export function getToken() {
  return (
    sessionStorage.getItem('avanteCxSession') ||
    localStorage.getItem('avanteCxSession') ||
    ''
  )
}

export function saveToken(token, remember = false) {
  sessionStorage.removeItem('avanteCxSession')
  localStorage.removeItem('avanteCxSession')
  localStorage.removeItem('avanteCxRemember')

  if (remember) {
    localStorage.setItem('avanteCxSession', token)
    localStorage.setItem('avanteCxRemember', '1')
  } else {
    sessionStorage.setItem('avanteCxSession', token)
  }
}

export function clearToken() {
  sessionStorage.removeItem('avanteCxSession')
  localStorage.removeItem('avanteCxSession')
  localStorage.removeItem('avanteCxRemember')
}

export async function apiFetch(path, options = {}) {
  const token = getToken()

  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  }

  if (token && !headers.Authorization) {
    headers.Authorization = `Bearer ${token}`
  }

  const response = await fetch(API_BASE + path, {
    ...options,
    headers
  })

  let data = {}
  try {
    data = await response.json()
  } catch {
    data = {}
  }

  if (!response.ok) {
    const error = new Error(
      data.erro ||
      data.mensagem ||
      'Falha de comunicação com a API AVANTE CX.'
    )
    error.status = response.status
    error.data = data
    throw error
  }

  return data
}

export async function loginCrm(identificador, senha) {
  return apiFetch('/auth/crm-login', {
    method: 'POST',
    body: JSON.stringify({ identificador, senha })
  })
}

export async function meCrm() {
  return apiFetch('/auth/crm-me')
}

export async function dashboardCrm() {
  return apiFetch('/auth/crm-dashboard')
}


export async function listarClientes() {
  return apiFetch('/clientes')
}

export async function obterCliente(id) {
  return apiFetch(`/clientes/${encodeURIComponent(id)}`)
}


export async function criarCliente(dados) {
  return apiFetch('/clientes', {
    method: 'POST',
    body: JSON.stringify(dados)
  })
}

export async function atualizarCliente(id, dados) {
  return apiFetch(`/clientes/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(dados)
  })
}

export async function resumoJornadaCliente(clienteId) {
  return apiFetch(`/crm-jornada/resumo/${encodeURIComponent(clienteId)}`)
}

export async function criarMetaJornada(dados) {
  return apiFetch('/crm-jornada/metas', { method: 'POST', body: JSON.stringify(dados) })
}

export async function atualizarMetaJornada(id, dados) {
  return apiFetch(`/crm-jornada/metas/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(dados) })
}

export async function criarAtividadeJornada(dados) {
  return apiFetch('/crm-jornada/atividades', { method: 'POST', body: JSON.stringify(dados) })
}

export async function atualizarAtividadeJornada(id, dados) {
  return apiFetch(`/crm-jornada/atividades/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(dados) })
}

export async function criarSessaoJornada(dados) {
  return apiFetch('/crm-jornada/sessoes', { method: 'POST', body: JSON.stringify(dados) })
}


export async function carregarAgendaModulo(periodoDias = 30) {
  return apiFetch(`/crm-agenda/modulo?periodoDias=${encodeURIComponent(periodoDias)}`)
}

export async function statusGoogleAgenda() {
  return apiFetch('/crm-agenda/google-status')
}

export async function criarCompromissoAgenda(dados) {
  return apiFetch('/crm-agenda', {
    method: 'POST',
    body: JSON.stringify(dados)
  })
}

export async function atualizarCompromissoAgenda(id, dados) {
  return apiFetch(`/crm-agenda/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(dados)
  })
}

export async function cancelarCompromissoAgenda(id) {
  return apiFetch(`/crm-agenda/${encodeURIComponent(id)}/cancelar`, {
    method: 'PATCH'
  })
}

// Financeiro v2.0
export async function listarContasReceber() { return apiFetch('/contas-receber') }
export async function criarContaReceber(dados) { return apiFetch('/contas-receber', { method:'POST', body:JSON.stringify(dados) }) }
export async function atualizarContaReceber(id,dados) { return apiFetch(`/contas-receber/${encodeURIComponent(id)}`, { method:'PUT', body:JSON.stringify(dados) }) }
export async function cancelarContaReceber(id) { return apiFetch(`/contas-receber/${encodeURIComponent(id)}/cancelar`, { method:'PATCH' }) }
export async function registrarRecebimento(id,dados) { return apiFetch(`/contas-receber/${encodeURIComponent(id)}/receber`, { method:'POST', body:JSON.stringify(dados) }) }
export async function listarContasPagar() { return apiFetch('/contas-pagar') }
export async function criarContaPagar(dados) { return apiFetch('/contas-pagar', { method:'POST', body:JSON.stringify(dados) }) }
export async function atualizarContaPagar(id,dados) { return apiFetch(`/contas-pagar/${encodeURIComponent(id)}`, { method:'PUT', body:JSON.stringify(dados) }) }
export async function cancelarContaPagar(id) { return apiFetch(`/contas-pagar/${encodeURIComponent(id)}/cancelar`, { method:'PATCH' }) }
export async function registrarPagamento(id,dados) { return apiFetch(`/contas-pagar/${encodeURIComponent(id)}/pagar`, { method:'POST', body:JSON.stringify(dados) }) }
export async function listarFluxoCaixa() { return apiFetch('/fluxo-caixa') }
export async function criarLancamentoFluxo(dados) { return apiFetch('/fluxo-caixa', { method:'POST', body:JSON.stringify(dados) }) }
export async function listarBancosFinanceiro() { return apiFetch('/bancos-financeiro') }
export async function gerarCobrancaInter(id,dados={}) { return apiFetch(`/financeiro/inter/contas-receber/${encodeURIComponent(id)}/gerar`, { method:'POST', body:JSON.stringify(dados) }) }
export async function sincronizarCobrancaInter(id) { return apiFetch(`/financeiro/inter/contas-receber/${encodeURIComponent(id)}/sincronizar`, { method:'POST', body:'{}' }) }
