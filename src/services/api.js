const API_BASE =
  import.meta.env.VITE_AVANTE_API_BASE ||
  'https://api-v3.avantecx.com.br'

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

  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData
  const headers = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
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
    const isLogin = path === '/auth/crm-login'
    const isUnauthorized = response.status === 401

    if (isUnauthorized && token && !isLogin) {
      clearToken()
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('avante:session-expired'))
      }
    }

    const error = new Error(
      isUnauthorized && !isLogin
        ? 'Sua sessão expirou ou não foi aceita. Entre novamente no AVANTE CX.'
        : (data.erro || data.mensagem || 'Falha de comunicação com a API AVANTE CX.')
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

export async function verificarMfaCrm(challengeId, code) {
  return apiFetch('/auth/crm-login/mfa', {
    method: 'POST',
    body: JSON.stringify({ challengeId, code })
  })
}

export async function meCrm() {
  return apiFetch('/auth/crm-me')
}

export async function statusMfaCrm() {
  return apiFetch('/auth/crm-mfa-status')
}

export async function alterarMfaCrm(ativo) {
  return apiFetch('/auth/crm-mfa', {
    method: 'PATCH',
    body: JSON.stringify({ ativo: Boolean(ativo) })
  })
}

export async function definirSenhaPrimeiroAcesso(senha) {
  return apiFetch('/auth/crm-primeiro-acesso/senha', {
    method: 'POST',
    body: JSON.stringify({ senha })
  })
}

export async function dashboardCrm() {
  return apiFetch('/auth/crm-dashboard')
}


export async function listarClientes() {
  return apiFetch('/clientes')
}

export async function atualizarEtapaFunil(clienteId, etapa) {
  return apiFetch(`/crm-funil/${encodeURIComponent(clienteId)}/etapa`, {
    method: 'PATCH',
    body: JSON.stringify({ etapa })
  })
}

export async function obterCliente(id) {
  return apiFetch(`/clientes/${encodeURIComponent(id)}`)
}




// Anexos de clientes
export async function listarAnexosCliente(id) {
  return apiFetch(`/clientes/${encodeURIComponent(id)}/anexos`)
}

export async function anexarArquivoCliente(id, arquivo, categoria = 'OUTRO') {
  const formData = new FormData()
  formData.append('arquivo', arquivo)
  formData.append('categoria', categoria)
  return apiFetch(`/clientes/${encodeURIComponent(id)}/anexos`, {
    method: 'POST',
    body: formData
  })
}

// O limite de 150 MB é exclusivo do Funil Comercial.
// A API continua validando o tamanho e o formato no servidor.
export async function anexarArquivoFunil(clienteId, arquivo) {
  if (!arquivo || arquivo.size > 150 * 1024 * 1024) {
    throw new Error('O arquivo deve ter no máximo 150 MB.')
  }
  const formData = new FormData()
  formData.append('categoria', 'OUTRO')
  formData.append('arquivo', arquivo)
  return apiFetch(`/clientes/${encodeURIComponent(clienteId)}/funil-anexos`, {
    method: 'POST',
    body: formData
  })
}

export async function excluirAnexoCliente(clienteId, anexoId) {
  return apiFetch(`/clientes/${encodeURIComponent(clienteId)}/anexos/${encodeURIComponent(anexoId)}`, {
    method: 'DELETE'
  })
}

export async function baixarAnexoCliente(clienteId, anexoId, nomeArquivo = 'arquivo') {
  const token = getToken()
  const headers = token ? { Authorization: `Bearer ${token}` } : {}
  const response = await fetch(`${API_BASE}/clientes/${encodeURIComponent(clienteId)}/anexos/${encodeURIComponent(anexoId)}/download`, { headers })
  if (!response.ok) throw new Error('Não foi possível baixar o arquivo.')
  const blob = await response.blob()
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = nomeArquivo || 'arquivo'
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

export async function listarMateriaisPortalCliente(clienteId) {
  return apiFetch(`/portal-admin/clientes/${encodeURIComponent(clienteId)}/materiais`)
}

export async function criarMaterialPortalCliente(clienteId, dados) {
  return apiFetch(`/portal-admin/clientes/${encodeURIComponent(clienteId)}/materiais`, {
    method: 'POST',
    body: JSON.stringify(dados)
  })
}

export async function atualizarMaterialPortalCliente(clienteId, materialId, dados) {
  return apiFetch(`/portal-admin/clientes/${encodeURIComponent(clienteId)}/materiais/${encodeURIComponent(materialId)}`, {
    method: 'PATCH',
    body: JSON.stringify(dados)
  })
}

export async function excluirMaterialPortalCliente(clienteId, materialId) {
  return apiFetch(`/portal-admin/clientes/${encodeURIComponent(clienteId)}/materiais/${encodeURIComponent(materialId)}`, {
    method: 'DELETE'
  })
}

export async function visualizarAnexoCliente(clienteId, anexoId) {
  const token = getToken()
  const headers = token ? { Authorization: `Bearer ${token}` } : {}
  const response = await fetch(`${API_BASE}/clientes/${encodeURIComponent(clienteId)}/anexos/${encodeURIComponent(anexoId)}/download`, { headers })

  if (!response.ok) {
    throw new Error('Não foi possível abrir o arquivo.')
  }

  const blob = await response.blob()
  const contentType = String(response.headers.get('content-type') || blob.type || '').toLowerCase()
  const arrayBuffer = await blob.arrayBuffer()

  // PDF.js trabalha melhor recebendo os bytes diretamente.
  // Isso evita bloqueios de blob: URL / worker no navegador.
  return {
    data: new Uint8Array(arrayBuffer),
    contentType
  }
}


// Clicksign — assinatura eletrônica de contratos
export async function statusClicksign() {
  return apiFetch('/clicksign/status')
}

export async function listarClicksignCliente(clienteId) {
  return apiFetch(`/clicksign/clientes/${encodeURIComponent(clienteId)}`)
}

export async function enviarContratoClicksign(clienteId, dados) {
  return apiFetch(`/clicksign/clientes/${encodeURIComponent(clienteId)}/enviar`, {
    method: 'POST',
    body: JSON.stringify(dados)
  })
}

export async function sincronizarClicksign(clienteId, integracaoId) {
  return apiFetch(`/clicksign/clientes/${encodeURIComponent(clienteId)}/${encodeURIComponent(integracaoId)}/sincronizar`, {
    method: 'POST'
  })
}

// Consentimentos de comunicação: canal a canal, auditáveis e sem opt-in presumido.
export async function verificarCadastroConsentimentos() {
  return apiFetch('/clientes/consentimentos-comunicacao/status')
}

export async function obterConsentimentosCliente(id) {
  return apiFetch(`/clientes/${encodeURIComponent(id)}/consentimentos-comunicacao`)
}

export async function registrarConsentimentosCliente(id, dados) {
  return apiFetch(`/clientes/${encodeURIComponent(id)}/consentimentos-comunicacao`, {
    method: 'PUT',
    body: JSON.stringify(dados)
  })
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

export async function excluirMetaJornada(id) {
  return apiFetch(`/crm-jornada/metas/${encodeURIComponent(id)}`, { method: 'DELETE' })
}

export async function criarAtividadeJornada(dados) {
  return apiFetch('/crm-jornada/atividades', { method: 'POST', body: JSON.stringify(dados) })
}

export async function atualizarAtividadeJornada(id, dados) {
  return apiFetch(`/crm-jornada/atividades/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(dados) })
}

export async function excluirAtividadeJornada(id, clienteId) {
  return apiFetch(`/crm-jornada/atividades/${encodeURIComponent(id)}?cliente_id=${encodeURIComponent(clienteId)}`, { method: 'DELETE' })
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

export async function atualizarEventoGoogleAgenda(id, dados) {
  return apiFetch(`/crm-agenda/google/${encodeURIComponent(id)}`, {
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
export async function criarContasReceberLote(parcelas) { return apiFetch('/contas-receber/lote', { method:'POST', body:JSON.stringify({ parcelas }) }) }
export async function atualizarContaReceber(id,dados) { return apiFetch(`/contas-receber/${encodeURIComponent(id)}`, { method:'PUT', body:JSON.stringify(dados) }) }
export async function cancelarContaReceber(id) { return apiFetch(`/contas-receber/${encodeURIComponent(id)}/cancelar`, { method:'PATCH' }) }
export async function excluirContaReceber(id) { return apiFetch(`/contas-receber/${encodeURIComponent(id)}`, { method:'DELETE' }) }
export async function registrarRecebimento(id,dados) { return apiFetch(`/contas-receber/${encodeURIComponent(id)}/receber`, { method:'POST', body:JSON.stringify(dados) }) }
export async function listarContasPagar() { return apiFetch('/contas-pagar') }
export async function criarContaPagar(dados) { return apiFetch('/contas-pagar', { method:'POST', body:JSON.stringify(dados) }) }
export async function criarContasPagarLote(contas) { return apiFetch('/contas-pagar/lote', { method:'POST', body:JSON.stringify({ contas }) }) }
export async function atualizarContaPagar(id,dados) { return apiFetch(`/contas-pagar/${encodeURIComponent(id)}`, { method:'PUT', body:JSON.stringify(dados) }) }
export async function cancelarContaPagar(id) { return apiFetch(`/contas-pagar/${encodeURIComponent(id)}/cancelar`, { method:'PATCH' }) }
export async function excluirContaPagar(id) { return apiFetch(`/contas-pagar/${encodeURIComponent(id)}`, { method:'DELETE' }) }
export async function registrarPagamento(id,dados) { return apiFetch(`/contas-pagar/${encodeURIComponent(id)}/pagar`, { method:'POST', body:JSON.stringify(dados) }) }
export async function listarFluxoCaixa() { return apiFetch('/fluxo-caixa') }
export async function criarLancamentoFluxo(dados) { return apiFetch('/fluxo-caixa', { method:'POST', body:JSON.stringify(dados) }) }
export async function atualizarLancamentoFluxo(id,dados) { return apiFetch(`/fluxo-caixa/${encodeURIComponent(id)}`, { method:'PUT', body:JSON.stringify(dados) }) }
export async function listarBancosFinanceiro() { return apiFetch('/bancos-financeiro') }
export async function criarBancoFinanceiro(dados) { return apiFetch('/bancos-financeiro', { method:'POST', body:JSON.stringify(dados) }) }
export async function atualizarBancoFinanceiro(id,dados) { return apiFetch(`/bancos-financeiro/${encodeURIComponent(id)}`, { method:'PUT', body:JSON.stringify(dados) }) }
export async function inativarBancoFinanceiro(id) { return apiFetch(`/bancos-financeiro/${encodeURIComponent(id)}/inativar`, { method:'PATCH' }) }
export async function ativarBancoFinanceiro(id) { return apiFetch(`/bancos-financeiro/${encodeURIComponent(id)}/ativar`, { method:'PATCH' }) }
export async function transferirEntreContas(dados) { return apiFetch('/transferencias-bancarias', { method:'POST', body:JSON.stringify(dados) }) }
export async function gerarCobrancaInter(id,dados={}) { return apiFetch(`/financeiro/inter/contas-receber/${encodeURIComponent(id)}/gerar`, { method:'POST', body:JSON.stringify(dados) }) }
export async function consultarAvisoEmissaoInter(id) { return apiFetch(`/financeiro/whatsapp-inter/aviso-emissao/${encodeURIComponent(id)}`) }
export async function solicitarAvisoEmissaoInter(id) { return apiFetch(`/financeiro/whatsapp-inter/aviso-emissao/${encodeURIComponent(id)}`, {method:'POST',body:JSON.stringify({confirmar:true})}) }
export async function sincronizarCobrancaInter(id) { return apiFetch(`/financeiro/inter/contas-receber/${encodeURIComponent(id)}/sincronizar`, { method:'POST', body:'{}' }) }


// Comissões - Representantes Comerciais
export async function listarRepresentantesComerciais(){ return apiFetch('/comissoes/representantes') }
export async function criarRepresentanteComercial(dados){ return apiFetch('/comissoes/representantes',{method:'POST',body:JSON.stringify(dados)}) }
export async function atualizarRepresentanteComercial(id,dados){ return apiFetch('/comissoes/representantes/'+encodeURIComponent(id),{method:'PUT',body:JSON.stringify(dados)}) }
export async function alterarStatusRepresentanteComercial(id,ativo){ return apiFetch('/comissoes/representantes/'+encodeURIComponent(id)+'/status',{method:'PATCH',body:JSON.stringify({ativo})}) }
export async function listarComissoesRepresentantes(){ return apiFetch('/comissoes') }
export async function buscarComissaoRepresentante(id){ return apiFetch('/comissoes/item/'+encodeURIComponent(id)) }
export async function criarComissaoRepresentante(dados){ return apiFetch('/comissoes',{method:'POST',body:JSON.stringify(dados)}) }
export async function atualizarComissaoRepresentante(id,dados){ return apiFetch('/comissoes/'+encodeURIComponent(id),{method:'PUT',body:JSON.stringify(dados)}) }
export async function cancelarComissaoRepresentante(id){ return apiFetch('/comissoes/'+encodeURIComponent(id)+'/cancelar',{method:'PATCH',body:'{}'}) }
export async function excluirComissaoRepresentante(id){ return apiFetch('/comissoes/item/'+encodeURIComponent(id),{method:'DELETE'}) }

// Catálogo v2.0
export async function listarProdutos(){ return apiFetch('/produtos') }
export async function criarProduto(dados){ return apiFetch('/produtos',{method:'POST',body:JSON.stringify(dados)}) }
export async function atualizarProduto(id,dados){ return apiFetch(`/produtos/${encodeURIComponent(id)}`,{method:'PUT',body:JSON.stringify(dados)}) }
export async function alternarProduto(id,ativar){ return apiFetch(`/produtos/${encodeURIComponent(id)}/${ativar?'ativar':'inativar'}`,{method:'PATCH'}) }
export async function listarPlanos(){ return apiFetch('/planos') }
export async function criarPlano(dados){ return apiFetch('/planos',{method:'POST',body:JSON.stringify(dados)}) }
export async function atualizarPlano(id,dados){ return apiFetch(`/planos/${encodeURIComponent(id)}`,{method:'PUT',body:JSON.stringify(dados)}) }
export async function alternarPlano(id,ativar){ return apiFetch(`/planos/${encodeURIComponent(id)}/${ativar?'ativar':'inativar'}`,{method:'PATCH'}) }
export async function listarMentores(){ return apiFetch('/mentores') }
export async function criarMentor(dados){ return apiFetch('/mentores',{method:'POST',body:JSON.stringify(dados)}) }
export async function atualizarMentor(id,dados){ return apiFetch(`/mentores/${encodeURIComponent(id)}`,{method:'PUT',body:JSON.stringify(dados)}) }
export async function alternarMentor(id,ativar){ return apiFetch(`/mentores/${encodeURIComponent(id)}/${ativar?'ativar':'inativar'}`,{method:'PATCH'}) }

// Funcionários
export async function listarFuncionarios(){ return apiFetch('/funcionarios') }
export async function criarFuncionario(dados){ return apiFetch('/funcionarios',{method:'POST',body:JSON.stringify(dados)}) }
export async function atualizarFuncionario(id,dados){ return apiFetch(`/funcionarios/${encodeURIComponent(id)}`,{method:'PUT',body:JSON.stringify(dados)}) }
export async function alternarFuncionario(id,ativar){ return apiFetch(`/funcionarios/${encodeURIComponent(id)}/${ativar?'reativar':'inativar'}`,{method:'PATCH'}) }

// Relatórios
export async function carregarRelatorios(periodo='MES_ATUAL'){ return apiFetch(`/auth/crm-relatorios?periodo=${encodeURIComponent(periodo)}`) }

// Usuários e acessos
export async function listarUsuariosCrm(){ return apiFetch('/auth/crm-usuarios') }
export async function criarUsuarioCrm(dados){ return apiFetch('/auth/crm-usuarios',{method:'POST',body:JSON.stringify(dados)}) }
export async function atualizarUsuarioCrm(id,dados){ return apiFetch(`/auth/crm-usuarios/${encodeURIComponent(id)}`,{method:'PATCH',body:JSON.stringify(dados)}) }
export async function redefinirSenhaUsuarioCrm(id){ return apiFetch(`/auth/crm-usuarios/${encodeURIComponent(id)}/senha-temporaria`,{method:'POST',body:'{}'}) }


// Preferência visual por usuário
export async function carregarTemaUsuario(){ return apiFetch('/auth/crm-theme') }
export async function salvarTemaUsuario(tema){ return apiFetch('/auth/crm-theme',{method:'PATCH',body:JSON.stringify({tema})}) }

// Configurações
export async function statusConfiguracaoCrm(){ return apiFetch('/auth/crm-config-status') }
export async function listarConfiguracoes(){ return apiFetch('/config-sistema') }
export async function listarListasSistema(){ return apiFetch('/listas-sistema') }

export async function listarBackupStatus() { return apiFetch('/backup/status') }
export async function listarBackupHistorico(limit=5) { return apiFetch(`/backup/historico?limit=${encodeURIComponent(limit)}`) }
export async function executarBackupAgora() { return apiFetch('/backup/executar', { method:'POST', body:JSON.stringify({}) }) }


// WhatsApp Business Platform
export async function statusWhatsApp() {
  return apiFetch('/whatsapp/status')
}

export async function listarWhatsAppConversas(busca = '') {
  const q = String(busca || '').trim()
  return apiFetch('/whatsapp/conversations' + (q ? '?q=' + encodeURIComponent(q) : ''))
}

export async function listarWhatsAppMensagens(waId) {
  return apiFetch('/whatsapp/conversations/' + encodeURIComponent(waId) + '/messages')
}

export async function enviarWhatsAppMensagem(dados) {
  return apiFetch('/whatsapp/send', {
    method: 'POST',
    body: JSON.stringify(dados)
  })
}


// AVANTE Platform 2027
export async function statusPlatform2027(){ return apiFetch('/platform/status') }
export async function sincronizarIdentidadesPlatform(){ return apiFetch('/platform/sync-identities',{method:'POST',body:'{}'}) }
export async function listarIdentidadesPlatform(q=''){ return apiFetch('/platform/identities'+(q?'?q='+encodeURIComponent(q):'')) }
export async function listarAuditoriaPlatform(source=''){ return apiFetch('/platform/audit'+(source?'?source='+encodeURIComponent(source):'')) }
export async function listarNotificacoesPlatform(){ return apiFetch('/platform/notifications') }
export async function criarNotificacaoPlatform(dados){ return apiFetch('/platform/notifications',{method:'POST',body:JSON.stringify(dados)}) }
export async function marcarNotificacaoPlatformLida(id){ return apiFetch('/platform/notifications/'+encodeURIComponent(id)+'/read',{method:'PATCH',body:'{}'}) }

export async function criarTicketSsoPlatform(target='avante-eventos'){ return apiFetch('/platform/sso/ticket',{method:'POST',body:JSON.stringify({target})}) }

export async function feedNotificacoesPlatform(){ return apiFetch('/platform/notifications/feed') }


// Auditoria administrativa e presença
export async function registrarHeartbeatCrm(){ return apiFetch('/auditoria/heartbeat',{method:'POST',body:'{}'}) }
export async function desconectarSessaoCrm(){ return apiFetch('/auditoria/desconectar',{method:'POST',body:'{}'}) }
export async function carregarResumoAuditoria(){ return apiFetch('/auditoria/resumo') }
export async function listarUsuariosConectados(){ return apiFetch('/auditoria/usuarios-conectados') }
export async function listarLogsAuditoria(query=''){ return apiFetch('/auditoria/logs'+(query?'?'+query:'')) }

export async function verificarIntegridadeBackup() { return apiFetch('/backup/verificar', { method:'POST', body:JSON.stringify({}) }) }

// Painel Central: somente indicadores agregados.
export function obterResumoCentral(hours='24') { return apiFetch('/monitoramento-central/resumo?hours='+encodeURIComponent(hours)) }
export function obterHistoricoCentral() { return apiFetch('/monitoramento-central/historico') }

export function listarAcompanhamentoAlertasCentral(){
 return apiFetch('/monitoramento-central/alertas/acompanhamento')
}
export function registrarAcaoAlertaCentral(key,action){
 return apiFetch('/monitoramento-central/alertas/'+encodeURIComponent(key)+'/acoes',{
  method:'POST',body:JSON.stringify({action})
 })
}

export async function baixarAnexoConnect(waId,messageId){
 const token=getToken();
 if(!token)throw new Error('Sessão necessária.');
 const r=await fetch(API_BASE+'/whatsapp/conversations/'+encodeURIComponent(waId)+'/media/'+encodeURIComponent(messageId),{headers:{Authorization:'Bearer '+token},cache:'no-store',redirect:'error',signal:AbortSignal.timeout(40000)});
 const ext={'application/pdf':'pdf','image/jpeg':'jpg','image/png':'png','image/webp':'webp','video/mp4':'mp4','audio/ogg':'ogg','audio/mpeg':'mp3','audio/mp4':'m4a','audio/aac':'aac'}[r.headers.get('content-type')];
 if(!r.ok||!ext)throw new Error('Arquivo original indisponível ou expirado.');
 const blob=await r.blob();
 if(!blob.size||blob.size>8*1024*1024)throw new Error('Arquivo indisponível.');
 return {blob,name:'anexo-whatsapp.'+ext};
}
