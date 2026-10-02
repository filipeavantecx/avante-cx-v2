import { useEffect, useMemo, useState } from 'react'
import { ArrowUpRight, BriefcaseBusiness, CalendarDays, ContactRound, FileText, MessageCircle, MonitorSmartphone, RefreshCw, Search, Target, WalletCards, Waypoints } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { listarClientes, obterCliente, resumoJornadaCliente, listarContasReceber, listarAnexosCliente } from '../services/api'
import '../styles-v4-workspace.css'

const pick=(r,ks)=>{for(const k of ks)if(Array.isArray(r?.[k]))return r[k];return[]}
const money=v=>Number(v||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})
const idOf=c=>c?.id??c?.cliente_id??c?.id_cliente??''
const nameOf=c=>String(c?.nome_completo??c?.nome??c?.empresa??c?.nome_fantasia??'Cliente').trim()

export default function ClienteWorkspacePage(){
  const nav=useNavigate()
  const [clientes,setClientes]=useState([])
  const [selected,setSelected]=useState('')
  const [busca,setBusca]=useState('')
  const [cliente,setCliente]=useState(null)
  const [jornada,setJornada]=useState(null)
  const [receber,setReceber]=useState([])
  const [anexos,setAnexos]=useState([])
  const [loading,setLoading]=useState(false)
  const [erro,setErro]=useState('')
  const [aba,setAba]=useState('visao')

  useEffect(()=>{listarClientes().then(r=>{const l=pick(r,['clientes','itens']);setClientes(l);if(l[0])setSelected(idOf(l[0]))}).catch(e=>setErro(e.message))},[])

  async function load(id=selected){
    if(!id)return
    try{
      setLoading(true);setErro('')
      const [c,j,r,a]=await Promise.all([
        obterCliente(id),
        resumoJornadaCliente(id).catch(()=>({})),
        listarContasReceber().catch(()=>({})),
        listarAnexosCliente(id).catch(()=>({}))
      ])
      const cli=c?.cliente||c||null
      setCliente(cli);setJornada(j)
      const legado=cli?.id_cliente
      setReceber(pick(r,['contas_receber','contasReceber','itens']).filter(x=>{
        const cid=x.cliente_id??x.id_cliente??x.clienteId
        return String(cid||'')===String(id)||String(cid||'')===String(legado||'')
      }))
      setAnexos(pick(a,['anexos','itens']))
    }catch(e){setErro(e.message)}finally{setLoading(false)}
  }
  useEffect(()=>{if(selected)load(selected)},[selected])

  const filtered=useMemo(()=>{
    const q=busca.trim().toLowerCase()
    if(!q)return clientes
    return clientes.filter(c=>[nameOf(c),c.empresa,c.email,c.whatsapp,c.telefone].filter(Boolean).join(' ').toLowerCase().includes(q))
  },[clientes,busca])

  const metas=Array.isArray(jornada?.metas)?jornada.metas:[]
  const atividades=Array.isArray(jornada?.atividades)?jornada.atividades:[]
  const sessoes=Array.isArray(jornada?.sessoes)?jornada.sessoes:[]
  const aberto=receber.reduce((s,x)=>{
    const st=String(x.status||'').toUpperCase()
    if(['PAGO','RECEBIDO','CANCELADO'].includes(st))return s
    return s+Number(x.saldo_aberto??x.valor_final??x.valor??0)
  },0)
  const etapa=jornada?.jornada?.ETAPA_JORNADA||jornada?.jornada?.etapa||cliente?.etapa_jornada||'—'
  const status=String(cliente?.status_cliente||cliente?.status_comercial||'—').toUpperCase()
  const health=Number(jornada?.healthScoreDetalhes?.media??jornada?.cliente?.HEALTH_SCORE??0)
  const proximaSessao=jornada?.cliente?.PROXIMA_SESSAO||cliente?.proxima_sessao||''
  const objetivo=jornada?.cliente?.OBJETIVO_PRINCIPAL||cliente?.objetivo_principal||'Não definido'
  const metaPrincipal=jornada?.cliente?.META_PRINCIPAL||cliente?.meta_principal||'Não definida'
  const timeline=useMemo(()=>{
    const itens=[]
    metas.forEach(x=>itens.push({tipo:'Meta',titulo:x.TITULO||'Meta',data:x.DATA_ATUALIZACAO||x.DATA_PREVISTA||x.DATA_CRIACAO,status:x.STATUS||''}))
    atividades.forEach(x=>itens.push({tipo:'Atividade',titulo:x.TITULO||'Atividade',data:x.DATA_ATUALIZACAO||x.PRAZO||x.DATA_CRIACAO,status:x.STATUS||''}))
    sessoes.forEach(x=>itens.push({tipo:'Sessão',titulo:x.TIPO_SESSAO||'Sessão',data:x.DATA||x.DATA_CRIACAO,status:x.STATUS||''}))
    receber.forEach(x=>itens.push({tipo:'Financeiro',titulo:x.descricao||x.titulo||'Conta a receber',data:x.data_vencimento||x.criado_em,status:x.status||''}))
    anexos.forEach(x=>itens.push({tipo:'Documento',titulo:x.nome_arquivo||x.nome||'Anexo',data:x.criado_em||x.data_cadastro,status:'ARQUIVO'}))
    return itens.filter(x=>x.data).sort((a,b)=>String(b.data).localeCompare(String(a.data))).slice(0,20)
  },[metas,atividades,sessoes,receber,anexos])

  return <div className="v4-workspace-page">
    <section className="v3-heading">
      <div><span className="eyebrow pink">WORKSPACE DO CLIENTE · V4</span><h1>Um cliente, uma visão operacional</h1><p>Perfil, jornada, financeiro, documentos e atalhos reunidos antes de entrar nos módulos detalhados.</p></div>
      <button className="btn-secondary" onClick={()=>load()} disabled={!selected||loading}><RefreshCw size={15}/>{loading?'Atualizando...':'Atualizar'}</button>
    </section>
    {erro&&<div className="error-box">{erro}</div>}

    <div className="v4-workspace-layout">
      <aside className="panel v4-workspace-picker">
        <div className="search-box"><Search size={15}/><input placeholder="Buscar cliente..." value={busca} onChange={e=>setBusca(e.target.value)}/></div>
        <div className="v4-workspace-list">
          {filtered.map(c=><button key={idOf(c)} className={String(idOf(c))===String(selected)?'active':''} onClick={()=>setSelected(idOf(c))}><b>{nameOf(c)}</b><small>{String(c.status_cliente||c.status||'SEM STATUS').toUpperCase()}</small></button>)}
          {!filtered.length&&<div className="v4-workspace-empty">Nenhum cliente encontrado.</div>}
        </div>
      </aside>

      <main className="v4-workspace-main">
        {cliente ? <>
          <section className="v4-workspace-profile">
            <div className="v4-workspace-avatar">{nameOf(cliente).slice(0,2).toUpperCase()}</div>
            <div><span>CLIENTE SELECIONADO</span><h2>{nameOf(cliente)}</h2><p>{cliente.empresa||cliente.email||'Sem empresa/e-mail informado'}</p></div>
            <div className="v4-workspace-profile-meta"><b>{status}</b><small>Etapa: {etapa}</small></div>
          </section>

          <section className="v4-workspace-kpis">
            <article><Target size={18}/><span>Metas</span><strong>{metas.length}</strong></article>
            <article><Waypoints size={18}/><span>Atividades</span><strong>{atividades.length}</strong></article>
            <article><CalendarDays size={18}/><span>Sessões</span><strong>{sessoes.length}</strong></article>
            <article><WalletCards size={18}/><span>A receber</span><strong>{money(aberto)}</strong></article>
            <article><FileText size={18}/><span>Anexos</span><strong>{anexos.length}</strong></article>
          </section>

          <section className="v4-workspace-intelligence">
            <article className="v4-workspace-health">
              <span>HEALTH SCORE</span>
              <strong>{health?health+'%':'—'}</strong>
              <div><i style={{width:(health||0)+'%'}}/></div>
              <small>{health>=75?'Jornada saudável':health>=40?'Atenção ao progresso':health>0?'Prioridade de acompanhamento':'Sem metas suficientes para calcular'}</small>
            </article>
            <article><span>OBJETIVO PRINCIPAL</span><strong>{objetivo}</strong><small>Direção estratégica do acompanhamento</small></article>
            <article><span>META PRINCIPAL</span><strong>{metaPrincipal}</strong><small>Resultado que orienta a jornada</small></article>
            <article><span>PRÓXIMA SESSÃO</span><strong>{proximaSessao?new Date(proximaSessao).toLocaleDateString('pt-BR'):'—'}</strong><small>{proximaSessao?'Próximo ponto de contato planejado':'Nenhuma sessão futura registrada'}</small></article>
          </section>

          <section className="v4-workspace-tabs">
            {[
              ['visao','Visão Geral'],['timeline','Histórico'],['jornada','Jornada'],['financeiro','Financeiro'],['documentos','Documentos']
            ].map(([id,label])=><button key={id} className={aba===id?'active':''} onClick={()=>setAba(id)}>{label}</button>)}
          </section>

          {aba==='visao'&&<section className="v4-workspace-actions">
            <button onClick={()=>nav('/cliente-360?cliente='+encodeURIComponent(selected))}><ContactRound size={18}/><div><strong>Cliente 360°</strong><small>Cadastro, documentos e visão completa</small></div><ArrowUpRight size={15}/></button>
            <button onClick={()=>nav('/jornada?cliente='+encodeURIComponent(selected))}><Waypoints size={18}/><div><strong>Jornada</strong><small>Metas, atividades, sessões e materiais</small></div><ArrowUpRight size={15}/></button>
            <button onClick={()=>nav('/portal-clientes')}><MonitorSmartphone size={18}/><div><strong>Portal do Cliente</strong><small>Acesso externo e experiência do cliente</small></div><ArrowUpRight size={15}/></button>
            <button onClick={()=>nav('/financeiro')}><WalletCards size={18}/><div><strong>Financeiro</strong><small>Contas e relacionamento financeiro</small></div><ArrowUpRight size={15}/></button>
            <button onClick={()=>nav('/chat')}><MessageCircle size={18}/><div><strong>Comunicação</strong><small>Chat e histórico de relacionamento</small></div><ArrowUpRight size={15}/></button>
            <button onClick={()=>nav('/agenda')}><BriefcaseBusiness size={18}/><div><strong>Próximas ações</strong><small>Agenda, encontros e compromissos</small></div><ArrowUpRight size={15}/></button>
          </section>}

          {aba==='timeline'&&<section className="panel v4-workspace-timeline">
            <div className="panel-title-row"><div><span className="eyebrow pink">HISTÓRICO UNIFICADO</span><h2>Linha do tempo do cliente</h2></div><small>{timeline.length} evento(s)</small></div>
            <div>{timeline.map((x,i)=><article key={i}><span>{x.tipo}</span><div><strong>{x.titulo}</strong><small>{x.data?new Date(String(x.data).slice(0,10)+'T12:00:00').toLocaleDateString('pt-BR'):'—'} · {x.status||'sem status'}</small></div></article>)}</div>
          </section>}

          {aba==='jornada'&&<section className="panel v4-workspace-section-grid">
            <article><span>Metas</span><strong>{metas.length}</strong><small>{metas.filter(x=>String(x.STATUS||'').toUpperCase().includes('CONCLU')).length} concluída(s)</small></article>
            <article><span>Atividades</span><strong>{atividades.length}</strong><small>{atividades.filter(x=>String(x.STATUS||'').toUpperCase().includes('PEND')).length} pendente(s)</small></article>
            <article><span>Sessões</span><strong>{sessoes.length}</strong><small>{sessoes.filter(x=>String(x.STATUS||'').toUpperCase().includes('AGEND')).length} agendada(s)</small></article>
            <button onClick={()=>nav('/jornada?cliente='+encodeURIComponent(selected))}>Abrir Jornada detalhada <ArrowUpRight size={14}/></button>
          </section>}

          {aba==='financeiro'&&<section className="panel v4-workspace-fin">
            <div><span>Saldo em aberto</span><strong>{money(aberto)}</strong><small>{receber.length} lançamento(s) vinculados</small></div>
            <button onClick={()=>nav('/financeiro-v4')}>Abrir Financeiro Executivo <ArrowUpRight size={14}/></button>
          </section>}

          {aba==='documentos'&&<section className="panel v4-workspace-docs">
            <div className="panel-title-row"><div><span className="eyebrow pink">DOCUMENTOS</span><h2>Anexos do cliente</h2></div><small>{anexos.length} arquivo(s)</small></div>
            <div>{anexos.map((x,i)=><article key={x.id||i}><FileText size={16}/><div><strong>{x.nome_arquivo||x.nome||'Documento'}</strong><small>{x.categoria||'Arquivo do cliente'}</small></div></article>)}{!anexos.length&&<p>Nenhum anexo disponível.</p>}</div>
          </section>}
        </> : <section className="panel v4-workspace-empty-main"><ContactRound size={30}/><h2>Selecione um cliente</h2><p>O Workspace V4 consolida a leitura antes de você entrar nos módulos operacionais.</p></section>}
      </main>
    </div>
  </div>
}
