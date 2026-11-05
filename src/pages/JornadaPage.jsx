import { normalizarBusca } from '../utils/normalizarBusca'
import { useEffect, useMemo, useState } from 'react'
import {
  listarClientes,
  apiFetch,
  resumoJornadaCliente,
  criarMetaJornada,
  atualizarMetaJornada,
  excluirMetaJornada,
  criarAtividadeJornada,
  atualizarAtividadeJornada,
  excluirAtividadeJornada,
  criarSessaoJornada,
  obterCliente,
  atualizarCliente,
  anexarArquivoCliente,
  listarMateriaisPortalCliente,
  criarMaterialPortalCliente,
  excluirMaterialPortalCliente
} from '../services/api'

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

function dataInput(v) {
  return v ? String(v).slice(0, 10) : ''
}

function horaInput(v) {
  return v ? String(v).slice(0, 5) : ''
}

function badge(status) {
  const s = String(status || '').toUpperCase()
  if (s.includes('CONCLU') || s.includes('REALIZ') || s === 'ATIVO') return 'journey-badge journey-ok'
  if (s.includes('ATRAS') || s.includes('CANCEL') || s.includes('INAT')) return 'journey-badge journey-danger'
  return 'journey-badge journey-neutral'
}

function Card({ label, value }) {
  return <div className="journey-kpi"><span>{label}</span><strong>{value}</strong></div>
}

function calcularHealthScore(metas = []) {
  const validas = metas.filter(meta => !String(meta.STATUS || '').toUpperCase().includes('CANCEL'))
  if (!validas.length) return { media: null, quantidade: 0 }
  const total = validas.reduce((soma, meta) => {
    const status = String(meta.STATUS || '').toUpperCase()
    if (status.includes('CONCLU')) return soma + 100
    const valor = Number(meta.PERCENTUAL_CONCLUSAO)
    return soma + (Number.isFinite(valor) ? Math.max(0, Math.min(100, valor)) : 0)
  }, 0)
  return { media: Math.round(total / validas.length), quantidade: validas.length }
}

function HealthScoreCard({ media, quantidade }) {
  const cor = media == null ? '#b8bdc8' : media >= 75 ? '#18a66d' : media >= 40 ? '#d62f78' : '#e5a52e'
  return <div className="journey-kpi journey-health-card">
    <div className="journey-health-head"><span>Health Score</span><small>Média geral do progresso</small></div>
    <div className="journey-health-result"><strong>{media == null ? '—' : media + '%'}</strong><small>{quantidade ? quantidade + (quantidade === 1 ? ' meta considerada' : ' metas consideradas') : 'Sem metas para calcular'}</small></div>
    <div className="journey-health-track" role="progressbar" aria-label="Média de progresso das metas" aria-valuemin={0} aria-valuemax={100} aria-valuenow={media == null ? undefined : media}>
      <div style={{width: (media ?? 0) + '%', background: cor}}/>
    </div>
    <small className="journey-health-note">Metas canceladas não entram na média.</small>
  </div>
}

function ProgressScore({ value }) {
  const progresso = Math.max(0, Math.min(100, Number(value) || 0))
  const size = 52
  const stroke = 6
  const radius = (size - stroke) / 2
  const circumference = 2 * Math.PI * radius
  const offset = circumference - (progresso / 100) * circumference

  let cor = '#ef4444'
  if (progresso >= 100) cor = '#22c55e'
  else if (progresso >= 75) cor = '#ec4899'
  else if (progresso >= 50) cor = '#eab308'
  else if (progresso >= 25) cor = '#f97316'

  return (
    <div
      title={`${progresso}% concluído`}
      aria-label={`Progresso: ${progresso}%`}
      style={{
        position: 'relative',
        width: size,
        height: size,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0
      }}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        aria-hidden="true"
        style={{ transform: 'rotate(-90deg)' }}
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#e9edf3"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={cor}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset .35s ease, stroke .35s ease' }}
        />
      </svg>

      <strong
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: progresso === 100 ? 10 : 11,
          lineHeight: 1,
          color: '#111827',
          fontWeight: 800
        }}
      >
        {progresso}%
      </strong>
    </div>
  )
}

const metaVazia = {
  TITULO: '', CATEGORIA: '', DESCRICAO: '', VALOR_INICIAL: 0,
  VALOR_ATUAL: 0, VALOR_META: 0, DATA_PREVISTA: '', STATUS: 'PENDENTE', OBSERVACOES: ''
}
const atividadeVazia = {
  TITULO: '', CATEGORIA: '', DESCRICAO: '', PRAZO: '', PRIORIDADE: 'MEDIA', STATUS: 'PENDENTE', RESPONSAVEL: ''
}
const sessaoVazia = {
  DATA: '', HORA_INICIO: '', HORA_FIM: '', TIPO_SESSAO: 'Mentoria', MENTOR_CONSULTOR: '',
  PAUTA: '', RESUMO: '', STATUS: 'AGENDADA', OBSERVACOES: ''
}

function formatarTamanho(v) {
  const n=Number(v||0)
  if(!n) return '—'
  if(n<1024) return `${n} B`
  if(n<1024*1024) return `${(n/1024).toFixed(1)} KB`
  return `${(n/1024/1024).toFixed(1)} MB`
}

function Modal({ titulo, children, onClose, onSave, salvando, saveLabel = 'Salvar' }) {
  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="client-modal client-form-modal journey-modal">
        <div className="client-modal-header">
          <div><p className="eyebrow">JORNADA 3.0</p><h2>{titulo}</h2></div>
          <button className="modal-close" onClick={onClose} type="button">×</button>
        </div>
        {children}
        <div className="client-modal-footer">
          <button className="secondary-button" type="button" onClick={onClose} disabled={salvando}>Cancelar</button>
          <button className="primary-button" type="button" onClick={onSave} disabled={salvando}>{salvando ? 'Salvando...' : saveLabel}</button>
        </div>
      </div>
    </div>
  )
}

function Campo({ label, children, wide = false, full = false }) {
  return <label className={`client-form-field ${wide ? 'client-form-field-wide' : ''} ${full ? 'client-form-field-full' : ''}`}><span>{label}</span>{children}</label>
}

export default function JornadaPage() {
  const [clientes, setClientes] = useState([])
  const [clienteId, setClienteId] = useState('')
  const [busca, setBusca] = useState('')
  const [dados, setDados] = useState(null)
  const [loadingClientes, setLoadingClientes] = useState(true)
  const [loading, setLoading] = useState(false)
  const [erro, setErro] = useState('')
  const [sucesso, setSucesso] = useState('')
  const [aba, setAba] = useState('metas')
  const [fase, setFase] = useState(1)
  const [fasesRegistros, setFasesRegistros] = useState({})
  const [modal, setModal] = useState('')
  const [salvando, setSalvando] = useState(false)
  const [metaForm, setMetaForm] = useState(metaVazia)
  const [atividadeForm, setAtividadeForm] = useState(atividadeVazia)
  const [sessaoForm, setSessaoForm] = useState(sessaoVazia)
  const [materiais, setMateriais] = useState([])
  const [observacoes,setObservacoes]=useState([])
  const [chatMensagens,setChatMensagens]=useState([])
  const [chatTexto,setChatTexto]=useState('')
  const [observacaoForm,setObservacaoForm]=useState({id:null,conteudo:''})
  const [materialTitulo, setMaterialTitulo] = useState('')
  const [materialCategoria, setMaterialCategoria] = useState('Material')
  const [materialArquivo, setMaterialArquivo] = useState(null)
  const [resumoForm, setResumoForm] = useState({ etapa_jornada: '', objetivo_principal: '', meta_principal: '', mentor_consultor: '', proxima_sessao: '' })

  async function carregarClientes() {
      setLoadingClientes(true); setErro('')
      try {
        let r
        for (let tentativa = 0; tentativa < 3; tentativa++) {
          try { r = await listarClientes(); break }
          catch (e) {
            if (tentativa === 2 || !/failed to fetch|networkerror|network request failed/i.test(String(e?.message || ''))) throw e
            await new Promise(resolve => setTimeout(resolve, 700 * (tentativa + 1)))
          }
        }
        setClientes(Array.isArray(r?.clientes) ? r.clientes : [])
      } catch (e) { setErro(e?.message || 'Não foi possível carregar os clientes.') }
      finally { setLoadingClientes(false) }
  }
  useEffect(() => { carregarClientes() }, [])

  const clientesFiltrados = useMemo(() => {
    const q = normalizarBusca(busca)
    if (!q) return clientes
    return clientes.filter((c) => [c.nome_completo, c.empresa, c.id_cliente].map((v) => normalizarBusca(v)).join(' ').includes(q))
  }, [clientes, busca])

  async function carregarJornada(id = clienteId) {
    if (!id) return
    setLoading(true); setErro('')
    try {
      const [jornada,mats,obs,chat,fases]=await Promise.all([
        resumoJornadaCliente(id),
        listarMateriaisPortalCliente(id).catch(()=>({materiais:[]})),
        apiFetch(`/jornada-observacoes/${encodeURIComponent(id)}`),
        apiFetch(`/portal-admin/clientes/${encodeURIComponent(id)}/chat`).catch(()=>({mensagens:[]})),
        apiFetch(`/crm-jornada/fases/${encodeURIComponent(id)}`, {cache:"no-store"})
      ])
      if (!Array.isArray(fases?.registros)) throw new Error("Não foi possível validar as fases da Jornada. Atualize a página.");
      setFasesRegistros(Object.fromEntries((fases?.registros||[]).map(r=>[`${r.tipo}:${r.registro_id}`, Number(r.fase)])))
      setDados(jornada)
      setMateriais(Array.isArray(mats?.materiais)?mats.materiais:[])
      setObservacoes(Array.isArray(obs?.observacoes)?obs.observacoes:[])
      setChatMensagens(Array.isArray(chat?.mensagens)?chat.mensagens:[])
    }
    catch (e) { setErro(e?.message || 'Não foi possível carregar a jornada. Os registros permanecem salvos; tente atualizar.') }
    finally { setLoading(false) }
  }

  function escolherCliente(id) {
    setClienteId(id); setFase(1); setFasesRegistros({}); setDados(null); setMateriais([]); setObservacoes([]); setChatMensagens([]); setSucesso(''); carregarJornada(id)
  }

  const c = dados?.cliente || {}
  const j = dados?.jornada || {}
  const pertenceFase = (tipo, id) => (fasesRegistros[`${tipo}:${id}`] || 1) === fase
  const metas = (Array.isArray(dados?.metas) ? dados.metas : []).filter(m=>pertenceFase('meta',m.ID_META))
  const atividades = (Array.isArray(dados?.atividades) ? dados.atividades : []).filter(a=>pertenceFase('atividade',a.ID_ATIVIDADE))
  const sessoes = (Array.isArray(dados?.sessoes) ? dados.sessoes : []).filter(s=>pertenceFase('sessao',s.ID_SESSAO))
  const materiaisFase = materiais.filter(m=>pertenceFase('material',m.id))
  const observacoesFase = observacoes.filter(o=>pertenceFase('observacao',o.id))
  const chatFase = chatMensagens.filter(m=>pertenceFase('chat',m.id))
  async function registrarFase(tipo, id) {
    if (id == null || id === '') throw new Error('Registro criado sem identificação para vincular à fase.')
    await apiFetch(`/crm-jornada/fases/${encodeURIComponent(clienteId)}`,{
      method:'POST',body:JSON.stringify({tipo,registro_id:String(id),fase})
    })
    setFasesRegistros(prev=>({...prev,[`${tipo}:${id}`]:fase}))
  }
  const health = calcularHealthScore(metas)

  function abrirNovaMeta() { setMetaForm({ ...metaVazia }); setModal('meta-nova') }
  function abrirEditarMeta(m) { setMetaForm({ ...metaVazia, ...m, DATA_PREVISTA: dataInput(m.DATA_PREVISTA || m.DATA_LIMITE) }); setModal('meta-editar') }
  function abrirNovaAtividade() { setAtividadeForm({ ...atividadeVazia }); setModal('atividade-nova') }
  function abrirEditarAtividade(a) { setAtividadeForm({ ...atividadeVazia, ...a, PRAZO: dataInput(a.PRAZO) }); setModal('atividade-editar') }
  function abrirNovaSessao() { setSessaoForm({ ...sessaoVazia, DATA: dataInput(c.PROXIMA_SESSAO), MENTOR_CONSULTOR: c.MENTOR_CONSULTOR || '' }); setModal('sessao-nova') }
  function abrirNovaObservacao() {setObservacaoForm({id:null,conteudo:''});setModal('observacao')}
  function abrirEditarObservacao(o) {setObservacaoForm({id:o.id,conteudo:o.conteudo});setModal('observacao')}
  function formatarAtualizacao(data) {
    if (!data) return '—'
    return new Date(data).toLocaleString('pt-BR',{timeZone:'America/Bahia',day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'})
  }
  function salvarObservacao() {
    const conteudo=observacaoForm.conteudo.trim()
    if (!conteudo) {setErro('Preencha a observação.');return}
    const url=`/jornada-observacoes/${encodeURIComponent(clienteId)}`
    executarSalvamento(async ()=>{
      const r=await apiFetch(observacaoForm.id?`${url}/${observacaoForm.id}`:url,{
        method:observacaoForm.id?'PUT':'POST',body:JSON.stringify({conteudo})
      })
      if(!observacaoForm.id) await registrarFase('observacao',r?.observacao?.id)
    },observacaoForm.id?'Observação atualizada.':'Observação adicionada.')
  }
  async function excluirObservacao(o) {
    if (!window.confirm('Excluir esta observação?')) return
    setSalvando(true);setErro('');setSucesso('')
    try {
      await apiFetch(`/jornada-observacoes/${encodeURIComponent(clienteId)}/${o.id}`,{method:'DELETE'})
      setSucesso('Observação excluída.');await carregarJornada()
    } catch(e) {setErro(e?.data?.erro||e?.message||'Não foi possível excluir a observação.')}
    finally {setSalvando(false)}
  }
  function abrirNovoMaterial() {
    setMaterialTitulo('')
    setMaterialCategoria('Material')
    setMaterialArquivo(null)
    setModal('material-novo')
  }

  async function salvarMaterial() {
    if(!materialTitulo.trim()){setErro('Informe o título do material.');return}
    if(!materialArquivo){setErro('Selecione um arquivo.');return}
    setSalvando(true);setErro('');setSucesso('')
    try{
      const up=await anexarArquivoCliente(clienteId,materialArquivo,'OUTRO')
      const anexoId=up?.anexo?.id
      if(!anexoId) throw new Error('O arquivo foi enviado, mas não foi possível identificá-lo.')
      const novoMaterial=await criarMaterialPortalCliente(clienteId,{
        anexo_id:anexoId,
        titulo:materialTitulo.trim(),
        categoria:materialCategoria.trim()||'Material'
      })
      const materialId=novoMaterial?.material?.id ?? novoMaterial?.id
      if (materialId) await registrarFase('material',materialId)
      else if(fase!==1) throw new Error('Material criado, mas sem identificação para associar à fase. Atualize a tela antes de tentar novamente.')
      setModal('')
      setSucesso('Material disponibilizado no Portal do Cliente.')
      await carregarJornada()
    }catch(e){setErro(e?.data?.erro||e?.message||'Não foi possível disponibilizar o material.')}
    finally{setSalvando(false)}
  }

  async function excluirMaterial(m) {
    if(!window.confirm(`Remover "${m.titulo}" do Portal do Cliente?`)) return
    setSalvando(true);setErro('');setSucesso('')
    try{
      await excluirMaterialPortalCliente(clienteId,m.id)
      setSucesso('Material removido do Portal do Cliente.')
      await carregarJornada()
    }catch(e){setErro(e?.data?.erro||e?.message||'Não foi possível remover o material.')}
    finally{setSalvando(false)}
  }
  async function enviarChatEquipe() {
    const mensagem=chatTexto.trim()
    if(!mensagem){setErro('Digite uma mensagem.');return}
    setSalvando(true);setErro('');setSucesso('')
    try{
      const r=await apiFetch(`/portal-admin/clientes/${encodeURIComponent(clienteId)}/chat`,{method:'POST',body:JSON.stringify({mensagem})})
      if(r?.mensagem?.id) await registrarFase('chat',r.mensagem.id)
      if(r?.mensagem)setChatMensagens(prev=>[...prev,r.mensagem])
      setChatTexto('')
      setSucesso('Mensagem enviada ao Portal do Cliente.')
    }catch(e){setErro(e?.data?.erro||e?.message||'Não foi possível enviar a mensagem.')}
    finally{setSalvando(false)}
  }

  async function editarMensagemEquipe(m) {
    const novo=window.prompt('Editar mensagem:',m?.mensagem||'')
    if(novo===null)return
    const mensagem=String(novo).trim()
    if(!mensagem){setErro('A mensagem não pode ficar vazia.');return}
    try{
      const r=await apiFetch(`/portal-admin/clientes/${encodeURIComponent(clienteId)}/chat/${encodeURIComponent(m.id)}`,{method:'PATCH',body:JSON.stringify({mensagem})})
      if(r?.mensagem)setChatMensagens(prev=>prev.map(x=>String(x.id)===String(m.id)?r.mensagem:x))
      setSucesso('Mensagem editada.')
    }catch(e){setErro(e?.data?.erro||e?.message||'Não foi possível editar a mensagem.')}
  }

  async function excluirMensagemEquipe(m) {
    if(!window.confirm('Excluir esta mensagem? Essa ação removerá a mensagem também do Portal do Cliente.'))return
    try{
      await apiFetch(`/portal-admin/clientes/${encodeURIComponent(clienteId)}/chat/${encodeURIComponent(m.id)}`,{method:'DELETE'})
      setChatMensagens(prev=>prev.filter(x=>String(x.id)!==String(m.id)))
      setSucesso('Mensagem excluída.')
    }catch(e){setErro(e?.data?.erro||e?.message||'Não foi possível excluir a mensagem.')}
  }

  function abrirResumo() {
    setResumoForm({
      etapa_jornada: c.ETAPA_JORNADA || j.ETAPA_JORNADA || '',
      objetivo_principal: c.OBJETIVO_PRINCIPAL || j.OBJETIVO_PRINCIPAL || '',
      meta_principal: c.META_PRINCIPAL || j.META_PRINCIPAL || '',
      mentor_consultor: c.MENTOR_CONSULTOR || j.MENTOR_CONSULTOR || '',
      proxima_sessao: dataInput(c.PROXIMA_SESSAO)
    })
    setModal('resumo')
  }

  async function executarSalvamento(fn, mensagem) {
    setSalvando(true); setErro(''); setSucesso('')
    try {
      await fn(); setModal(''); setSucesso(mensagem); await carregarJornada()
    } catch (e) { setErro(e?.message || 'Não foi possível salvar.') }
    finally { setSalvando(false) }
  }

  function salvarMeta() {
    if (!metaForm.TITULO.trim()) { setErro('Informe o título da meta.'); return }
    const payload = { ...metaForm, ID_CLIENTE: clienteId }
    executarSalvamento(
      async () => {
        const novo=modal === 'meta-editar' ? await atualizarMetaJornada(metaForm.ID_META,payload) : await criarMetaJornada(payload)
        if(modal!=='meta-editar') await registrarFase('meta',novo?.meta?.ID_META)
      },
      modal === 'meta-editar' ? 'Meta atualizada com sucesso.' : 'Meta criada com sucesso.'
    )
  }

  async function excluirMeta(m) {
    const id = m?.ID_META
    if (!id) return
    const titulo = String(m?.TITULO || 'esta meta').trim()
    if (!window.confirm(`Excluir definitivamente a meta "${titulo}"?`)) return

    setSalvando(true); setErro(''); setSucesso('')
    try {
      await excluirMetaJornada(id)
      setSucesso('Meta excluída com sucesso.')
      await carregarJornada()
    } catch (e) {
      setErro(e?.data?.erro || e?.message || 'Não foi possível excluir a meta.')
    } finally {
      setSalvando(false)
    }
  }

  function salvarAtividade() {
    if (!atividadeForm.TITULO.trim()) { setErro('Informe o título da atividade.'); return }
    const payload = { ...atividadeForm, ID_CLIENTE: clienteId }
    executarSalvamento(
      async () => {
        const novo=modal==='atividade-editar' ? await atualizarAtividadeJornada(atividadeForm.ID_ATIVIDADE,payload) : await criarAtividadeJornada(payload)
        if(modal!=='atividade-editar') await registrarFase('atividade',novo?.atividade?.ID_ATIVIDADE)
      },
      modal === 'atividade-editar' ? 'Atividade atualizada com sucesso.' : 'Atividade criada com sucesso.'
    )
  }

  async function excluirAtividade(a) {
    const id=a?.ID_ATIVIDADE
    if(!id || salvando) return
    const titulo=String(a?.TITULO || 'esta atividade').trim()
    if(!window.confirm(`Excluir definitivamente a atividade "${titulo}"? Ela também deixará de aparecer no Portal do Cliente.`))return
    setSalvando(true);setErro('');setSucesso('')
    try {
      await excluirAtividadeJornada(id,clienteId)
      setSucesso('Atividade excluída com sucesso.')
      await carregarJornada()
    } catch(e) {
      setErro(e?.data?.erro || e?.message || 'Não foi possível excluir a atividade.')
    } finally {setSalvando(false)}
  }

  function salvarSessao() {
    if (!sessaoForm.DATA) { setErro('Informe a data da sessão.'); return }
    executarSalvamento(async () => {
      const novo=await criarSessaoJornada({...sessaoForm,ID_CLIENTE:clienteId})
      await registrarFase('sessao',novo?.sessao?.ID_SESSAO)
    }, 'Sessão registrada com sucesso.')
  }

  function salvarResumo() {
    executarSalvamento(async () => {
      const r = await obterCliente(clienteId)
      const atual = r?.cliente || r || {}
      await atualizarCliente(clienteId, { ...atual, ...resumoForm, nome_completo: atual.nome_completo || c.NOME_COMPLETO })
    }, 'Dados principais da jornada atualizados.')
  }

  return (
    <div className="journey-page">
      <div className="page-heading-row">
        <div><p className="eyebrow">GESTÃO DA JORNADA</p><h1>Jornada</h1><p className="page-description">Metas, atividades, sessões, materiais e observações da jornada do cliente.</p></div>
        {dados && <button className="secondary-button" onClick={() => carregarJornada()}>Atualizar</button>}
      </div>

      {erro && <div className="api-message error" role="alert" style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:12,flexWrap:'wrap'}}><span>{erro === 'Failed to fetch' ? 'Falha de conexão com a API. Os dados continuam salvos; verifique a rede e tente novamente.' : erro}</span><button type="button" className="secondary-button" onClick={() => clienteId ? carregarJornada() : carregarClientes()}>Tentar novamente</button></div>}
      {sucesso && <div className="api-message success">{sucesso}</div>}

      <div className="journey-layout">
        <aside className="journey-client-panel">
          <div className="journey-panel-title">Clientes</div>
          <input className="journey-search" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar cliente..." />
          <div className="journey-client-list">
            {loadingClientes && <div className="journey-empty">Carregando clientes...</div>}
            {!loadingClientes && clientesFiltrados.map((cliente) => {
              const id = cliente.id_cliente || cliente.id
              return <button type="button" key={id} className={`journey-client-item ${clienteId === id ? 'active' : ''}`} onClick={() => escolherCliente(id)}><strong>{texto(cliente.nome_completo, 'Cliente')}</strong><span>{texto(cliente.empresa, id)}</span></button>
            })}
            {!loadingClientes && !clientesFiltrados.length && <div className="journey-empty">Nenhum cliente encontrado.</div>}
          </div>
        </aside>

        <section className="journey-content">
          {!clienteId && <div className="journey-welcome"><h2>Selecione um cliente</h2><p>Escolha um cliente ao lado para gerenciar sua jornada.</p></div>}
          {clienteId && loading && <div className="journey-welcome"><h2>Carregando jornada...</h2></div>}
          {clienteId && !loading && dados && <>
            <div className="journey-hero">
              <div><p className="eyebrow">CLIENTE</p><h2>{texto(c.NOME_COMPLETO, 'Cliente')}</h2><p>{texto(c.EMPRESA, 'Sem empresa informada')}</p></div>
              <div className="journey-hero-actions"><span className="journey-stage">{texto(c.ETAPA_JORNADA || j.ETAPA_JORNADA, 'Etapa não definida')}</span><button className="secondary-button" onClick={abrirResumo}>Editar jornada</button></div>
            </div>

            <div className="journey-kpis"><HealthScoreCard media={health.media} quantidade={health.quantidade} /><Card label="Metas" value={metas.length} /><Card label="Atividades" value={atividades.length} /><Card label="Sessões" value={sessoes.length} /></div>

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
              <button className={aba === 'materiais' ? 'active' : ''} onClick={() => setAba('materiais')}>Materiais ({materiaisFase.length})</button>
              <button className={aba === 'observacoes' ? 'active' : ''} onClick={() => setAba('observacoes')}>Observações ({observacoesFase.length})</button>
              <button className={aba === 'chat' ? 'active' : ''} onClick={() => setAba('chat')}>Chat ({chatFase.length})</button>
              <div className="journey-tab-spacer" />
              <label style={{display:'inline-flex',alignItems:'center',gap:8,marginLeft:'auto',whiteSpace:'nowrap'}}>
                <span style={{fontSize:12,fontWeight:600}}>Fase</span>
                <select aria-label="Fase da mentoria" value={fase} onChange={e=>setFase(Number(e.target.value))}
                  style={{padding:'8px 10px',border:'1px solid #d8d8e1',borderRadius:8,background:'#fff'}}>
                  <option value={1}>Fase 1</option><option value={2}>Fase 2</option><option value={3}>Fase 3</option>
                </select>
              </label>
              {aba === 'metas' && <button className="journey-add" onClick={abrirNovaMeta}>+ Nova meta</button>}
              {aba === 'atividades' && <button className="journey-add" onClick={abrirNovaAtividade}>+ Nova atividade</button>}
              {aba === 'sessoes' && <button className="journey-add" onClick={abrirNovaSessao}>+ Registrar sessão</button>}
              {aba === 'materiais' && <button className="journey-add" onClick={abrirNovoMaterial}>+ Novo material</button>}
              {aba === 'observacoes' && <button className="journey-add" onClick={abrirNovaObservacao}>+ Nova observação</button>}
            </div>

            <div className="journey-table-wrap">
              {aba === 'metas' && (metas.length ? <table className="journey-table"><thead><tr><th>Meta</th><th>Prazo</th><th>Progresso</th><th>Status</th><th></th></tr></thead><tbody>{metas.map((m, i) => <tr key={m.ID_META || i}><td><strong>{texto(m.TITULO)}</strong><small>{texto(m.CATEGORIA, '')}</small></td><td>{dataBR(m.DATA_PREVISTA || m.DATA_LIMITE)}</td><td><ProgressScore value={m.PERCENTUAL_CONCLUSAO || 0} /></td><td><span className={badge(m.STATUS)}>{texto(m.STATUS)}</span></td><td><div style={{display:'flex',gap:8,justifyContent:'flex-end'}}><button className="journey-action" onClick={() => abrirEditarMeta(m)}>Editar</button><button className="journey-action" style={{color:'#b42318',borderColor:'#f0b8b8'}} onClick={() => excluirMeta(m)}>Excluir</button></div></td></tr>)}</tbody></table> : <div className="journey-empty-large">Nenhuma meta cadastrada para este cliente.</div>)}
              {aba === 'atividades' && (atividades.length ? <table className="journey-table"><thead><tr><th>Atividade</th><th>Prazo</th><th>Prioridade</th><th>Status</th><th></th></tr></thead><tbody>{atividades.map((a, i) => <tr key={a.ID_ATIVIDADE || i}><td><strong>{texto(a.TITULO)}</strong><small>{texto(a.CATEGORIA, '')}</small></td><td>{dataBR(a.PRAZO)}</td><td>{texto(a.PRIORIDADE)}</td><td><span className={badge(a.STATUS)}>{texto(a.STATUS)}</span></td><td><div style={{display:'flex',gap:8,justifyContent:'flex-end'}}><button className="journey-action" disabled={salvando} onClick={() => abrirEditarAtividade(a)}>Editar</button><button className="journey-action" disabled={salvando} style={{color:'#b42318',borderColor:'#f0b8b8'}} onClick={() => excluirAtividade(a)}>Excluir</button></div></td></tr>)}</tbody></table> : <div className="journey-empty-large">Nenhuma atividade cadastrada para este cliente.</div>)}
              {aba === 'sessoes' && (sessoes.length ? <table className="journey-table"><thead><tr><th>Data</th><th>Tipo</th><th>Pauta</th><th>Status</th></tr></thead><tbody>{sessoes.map((s, i) => <tr key={s.ID_SESSAO || i}><td><strong>{dataBR(s.DATA)}</strong><small>{texto(s.HORA_INICIO, '')}</small></td><td>{texto(s.TIPO_SESSAO)}</td><td>{texto(s.PAUTA)}</td><td><span className={badge(s.STATUS)}>{texto(s.STATUS)}</span></td></tr>)}</tbody></table> : <div className="journey-empty-large">Nenhuma sessão cadastrada para este cliente.</div>)}
              {aba === 'observacoes' && (observacoesFase.length ? <div style={{display:'grid',gap:12,padding:12}}>{observacoesFase.map(o=><article key={o.id} style={{background:'#fff',border:'1px solid #e9e3e7',borderRadius:12,padding:16}}><p style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere',margin:'0 0 12px',lineHeight:1.6}}>{o.conteudo}</p><div style={{display:'flex',gap:12,flexWrap:'wrap',alignItems:'center',justifyContent:'space-between'}}><small style={{color:'#6b6470'}}>Última atualização: {formatarAtualizacao(o.atualizado_em)} · {o.atualizado_por}</small><div style={{display:'flex',gap:8}}><button className="journey-action" disabled={salvando} onClick={()=>abrirEditarObservacao(o)}>Editar</button><button className="journey-action" disabled={salvando} style={{color:'#b42318',borderColor:'#f0b8b8'}} onClick={()=>excluirObservacao(o)}>Excluir</button></div></div></article>)}</div> : <div className="journey-empty-large">Nenhuma observação cadastrada para este cliente.</div>)}
              {aba === 'materiais' && (materiaisFase.length ? <table className="journey-table"><thead><tr><th>Material</th><th>Categoria</th><th>Arquivo</th><th>Tamanho</th><th>Portal</th><th></th></tr></thead><tbody>{materiaisFase.map((m)=><tr key={m.id}><td><strong>{texto(m.titulo)}</strong><small>{dataBR(m.criado_em)}</small></td><td>{texto(m.categoria,'Material')}</td><td>{texto(m.nome_original)}</td><td>{formatarTamanho(m.tamanho_bytes)}</td><td><span className={m.visivel?'journey-badge journey-ok':'journey-badge journey-neutral'}>{m.visivel?'Disponível':'Oculto'}</span></td><td><button className="journey-action" style={{color:'#b42318',borderColor:'#f0b8b8'}} onClick={()=>excluirMaterial(m)}>Remover</button></td></tr>)}</tbody></table> : <div className="journey-empty-large">Nenhum material disponibilizado para este cliente.</div>)}
              {aba === 'chat' && <div style={{display:'grid',gridTemplateRows:'minmax(300px,52vh) auto',background:'#fff'}}>
                <div style={{overflowY:'auto',padding:16,display:'flex',flexDirection:'column',gap:10,background:'#faf7f8'}}>
                  {chatFase.length?chatFase.map(m=>{const equipe=String(m.autor_tipo||'').toUpperCase()==='EQUIPE';return <div key={m.id} style={{display:'flex',justifyContent:equipe?'flex-end':'flex-start'}}><div style={{maxWidth:'72%',padding:'11px 13px',borderRadius:14,background:equipe?'#2b1d22':'#fff',color:equipe?'#fff':'#2a2225',border:equipe?'0':'1px solid #eadfe3'}}><small style={{display:'block',opacity:.7,marginBottom:5,fontWeight:700}}>{equipe?'Equipe AVANTE':'Cliente'}</small><div style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere',lineHeight:1.5}}>{m.mensagem}</div><small style={{display:'block',opacity:.55,textAlign:'right',marginTop:6}}>{formatarAtualizacao(m.criado_em)}{m.editado_em?' · editada':''}</small>{equipe&&<div style={{display:'flex',justifyContent:'flex-end',gap:10,marginTop:7}}><button type="button" onClick={()=>editarMensagemEquipe(m)} style={{border:0,background:'transparent',color:'inherit',opacity:.8,fontSize:10,fontWeight:800,cursor:'pointer',padding:0}}>Editar</button><button type="button" onClick={()=>excluirMensagemEquipe(m)} style={{border:0,background:'transparent',color:'#ffb3c7',opacity:.9,fontSize:10,fontWeight:800,cursor:'pointer',padding:0}}>Excluir</button></div>}</div></div>}) : <div className="journey-empty-large">Nenhuma mensagem ainda.</div>}
                </div>
                <div style={{display:'grid',gridTemplateColumns:'1fr auto',gap:10,padding:12,borderTop:'1px solid #eee'}}>
                  <textarea rows={2} maxLength={4000} value={chatTexto} onChange={e=>setChatTexto(e.target.value)} placeholder="Responder ao cliente..." style={{width:'100%',resize:'vertical',border:'1px solid #ddd',borderRadius:10,padding:10}} />
                  <button className="journey-add" disabled={salvando||!chatTexto.trim()} onClick={enviarChatEquipe}>Enviar</button>
                </div>
              </div>}

            </div>
          </>}
        </section>
      </div>

      {(modal === 'meta-nova' || modal === 'meta-editar') && <Modal titulo={modal === 'meta-editar' ? 'Editar meta' : 'Nova meta'} onClose={() => setModal('')} onSave={salvarMeta} salvando={salvando}>
        <div className="client-form-grid">
          <Campo label="Título" wide><input value={metaForm.TITULO} onChange={(e) => setMetaForm({ ...metaForm, TITULO: e.target.value })} /></Campo>
          <Campo label="Categoria"><input value={metaForm.CATEGORIA} onChange={(e) => setMetaForm({ ...metaForm, CATEGORIA: e.target.value })} /></Campo>
          <Campo label="Prazo"><input type="date" value={metaForm.DATA_PREVISTA} onChange={(e) => setMetaForm({ ...metaForm, DATA_PREVISTA: e.target.value })} /></Campo>
          <Campo label="Valor inicial"><input type="number" step="any" value={metaForm.VALOR_INICIAL} onChange={(e) => setMetaForm({ ...metaForm, VALOR_INICIAL: e.target.value })} /></Campo>
          <Campo label="Valor atual"><input type="number" step="any" value={metaForm.VALOR_ATUAL} onChange={(e) => setMetaForm({ ...metaForm, VALOR_ATUAL: e.target.value })} /></Campo>
          <Campo label="Valor da meta"><input type="number" step="any" value={metaForm.VALOR_META} onChange={(e) => setMetaForm({ ...metaForm, VALOR_META: e.target.value })} /></Campo>
          <Campo label="Status"><select value={metaForm.STATUS} onChange={(e) => setMetaForm({ ...metaForm, STATUS: e.target.value })}><option>PENDENTE</option><option>EM ANDAMENTO</option><option>CONCLUIDA</option><option>CANCELADA</option></select></Campo>
          <Campo label="Descrição" full><textarea value={metaForm.DESCRICAO} onChange={(e) => setMetaForm({ ...metaForm, DESCRICAO: e.target.value })} /></Campo>
          <Campo label="Observações" full><textarea value={metaForm.OBSERVACOES} onChange={(e) => setMetaForm({ ...metaForm, OBSERVACOES: e.target.value })} /></Campo>
        </div>
      </Modal>}

      {(modal === 'atividade-nova' || modal === 'atividade-editar') && <Modal titulo={modal === 'atividade-editar' ? 'Editar atividade' : 'Nova atividade'} onClose={() => setModal('')} onSave={salvarAtividade} salvando={salvando}>
        <div className="client-form-grid">
          <Campo label="Título" wide><input value={atividadeForm.TITULO} onChange={(e) => setAtividadeForm({ ...atividadeForm, TITULO: e.target.value })} /></Campo>
          <Campo label="Categoria"><input value={atividadeForm.CATEGORIA} onChange={(e) => setAtividadeForm({ ...atividadeForm, CATEGORIA: e.target.value })} /></Campo>
          <Campo label="Prazo"><input type="date" value={atividadeForm.PRAZO} onChange={(e) => setAtividadeForm({ ...atividadeForm, PRAZO: e.target.value })} /></Campo>
          <Campo label="Prioridade"><select value={atividadeForm.PRIORIDADE} onChange={(e) => setAtividadeForm({ ...atividadeForm, PRIORIDADE: e.target.value })}><option>BAIXA</option><option>MEDIA</option><option>ALTA</option><option>URGENTE</option></select></Campo>
          <Campo label="Status"><select value={atividadeForm.STATUS} onChange={(e) => setAtividadeForm({ ...atividadeForm, STATUS: e.target.value })}><option>PENDENTE</option><option>EM ANDAMENTO</option><option>CONCLUIDA</option><option>CANCELADA</option></select></Campo>
          <Campo label="Responsável" wide><input value={atividadeForm.RESPONSAVEL} onChange={(e) => setAtividadeForm({ ...atividadeForm, RESPONSAVEL: e.target.value })} /></Campo>
          <Campo label="Descrição / Observações" full><textarea value={atividadeForm.DESCRICAO} onChange={(e) => setAtividadeForm({ ...atividadeForm, DESCRICAO: e.target.value })} /></Campo>
        </div>
      </Modal>}

      {modal === 'observacao' && <Modal titulo={observacaoForm.id?'Editar observação':'Nova observação'} onClose={()=>setModal('')} onSave={salvarObservacao} salvando={salvando}>
        <div className="client-form-grid"><Campo label="Observação" full><textarea rows={7} maxLength={10000} value={observacaoForm.conteudo} onChange={e=>setObservacaoForm({...observacaoForm,conteudo:e.target.value})} placeholder="Registre informações importantes sobre a jornada deste cliente..." /></Campo><small>A data e o horário da última atualização serão registrados automaticamente ao salvar.</small></div>
      </Modal>}

      {modal === 'material-novo' && <Modal titulo="Novo material para o Portal" onClose={() => setModal('')} onSave={salvarMaterial} salvando={salvando} saveLabel="Disponibilizar">
        <div className="client-form-grid">
          <Campo label="Título" full><input value={materialTitulo} onChange={(e)=>setMaterialTitulo(e.target.value)} placeholder="Ex.: Planejamento Financeiro - Setembro" /></Campo>
          <Campo label="Categoria"><select value={materialCategoria} onChange={(e)=>setMaterialCategoria(e.target.value)}><option>Material</option><option>PDF</option><option>Planilha</option><option>Apresentação</option><option>Vídeo</option><option>Áudio</option><option>Imagem</option><option>Documento</option><option>Outro</option></select></Campo>
          <Campo label="Arquivo" wide><input type="file" onChange={(e)=>setMaterialArquivo(e.target.files?.[0]||null)} /></Campo>
          <div className="client-form-field-full"><small>Formatos aceitos: PDF, Word, Excel, CSV, PowerPoint, imagens, MP4/MOV/WEBM, áudio, TXT e ZIP. Limite: 80 MB.</small></div>
        </div>
      </Modal>}

      {modal === 'sessao-nova' && <Modal titulo="Registrar sessão" onClose={() => setModal('')} onSave={salvarSessao} salvando={salvando}>
        <div className="client-form-grid">
          <Campo label="Data"><input type="date" value={sessaoForm.DATA} onChange={(e) => setSessaoForm({ ...sessaoForm, DATA: e.target.value })} /></Campo>
          <Campo label="Tipo"><select value={sessaoForm.TIPO_SESSAO} onChange={(e) => setSessaoForm({ ...sessaoForm, TIPO_SESSAO: e.target.value })}><option>Mentoria</option><option>Consultoria</option><option>Reunião</option><option>Acompanhamento</option></select></Campo>
          <Campo label="Hora início"><input type="time" value={horaInput(sessaoForm.HORA_INICIO)} onChange={(e) => setSessaoForm({ ...sessaoForm, HORA_INICIO: e.target.value })} /></Campo>
          <Campo label="Hora fim"><input type="time" value={horaInput(sessaoForm.HORA_FIM)} onChange={(e) => setSessaoForm({ ...sessaoForm, HORA_FIM: e.target.value })} /></Campo>
          <Campo label="Mentor / Consultor" wide><input value={sessaoForm.MENTOR_CONSULTOR} onChange={(e) => setSessaoForm({ ...sessaoForm, MENTOR_CONSULTOR: e.target.value })} /></Campo>
          <Campo label="Status"><select value={sessaoForm.STATUS} onChange={(e) => setSessaoForm({ ...sessaoForm, STATUS: e.target.value })}><option>AGENDADA</option><option>REALIZADA</option><option>CANCELADA</option></select></Campo>
          <Campo label="Pauta" full><textarea value={sessaoForm.PAUTA} onChange={(e) => setSessaoForm({ ...sessaoForm, PAUTA: e.target.value })} /></Campo>
          <Campo label="Resumo / Objetivo" full><textarea value={sessaoForm.RESUMO} onChange={(e) => setSessaoForm({ ...sessaoForm, RESUMO: e.target.value })} /></Campo>
          <Campo label="Observações" full><textarea value={sessaoForm.OBSERVACOES} onChange={(e) => setSessaoForm({ ...sessaoForm, OBSERVACOES: e.target.value })} /></Campo>
        </div>
      </Modal>}

      {modal === 'resumo' && <Modal titulo="Editar dados da jornada" onClose={() => setModal('')} onSave={salvarResumo} salvando={salvando}>
        <div className="client-form-grid">
          <Campo label="Etapa da jornada"><select value={resumoForm.etapa_jornada} onChange={(e) => setResumoForm({ ...resumoForm, etapa_jornada: e.target.value })}><option value="">Selecione uma etapa</option><option value="ONBOARDING">Onboarding</option><option value="DIAGNOSTICO">Diagnóstico</option><option value="PLANEJAMENTO">Planejamento</option><option value="EXECUCAO">Execução</option><option value="ACOMPANHAMENTO">Acompanhamento</option><option value="CONCLUSAO">Conclusão</option></select></Campo>
          <Campo label="Mentor / Consultor"><input value={resumoForm.mentor_consultor} onChange={(e) => setResumoForm({ ...resumoForm, mentor_consultor: e.target.value })} /></Campo>
          <Campo label="Próxima sessão"><input type="date" value={resumoForm.proxima_sessao} onChange={(e) => setResumoForm({ ...resumoForm, proxima_sessao: e.target.value })} /></Campo>
          <Campo label="Objetivo principal" full><textarea value={resumoForm.objetivo_principal} onChange={(e) => setResumoForm({ ...resumoForm, objetivo_principal: e.target.value })} /></Campo>
          <Campo label="Meta principal" full><textarea value={resumoForm.meta_principal} onChange={(e) => setResumoForm({ ...resumoForm, meta_principal: e.target.value })} /></Campo>
        </div>
      </Modal>}
    </div>
  )
}
