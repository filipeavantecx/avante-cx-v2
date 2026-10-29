import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowUpRight, BellRing, BrainCircuit, CakeSlice, CalendarDays, CircleAlert,
  CircleCheckBig, Clock3, RefreshCw, Sparkles, Target, TrendingUp, UsersRound,
  WalletCards, Zap
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import {
  dashboardCrm, carregarAgendaModulo, listarContasReceber, listarContasPagar,
  listarFluxoCaixa, listarProdutos, listarFuncionarios, listarClientes
} from '../services/api'

const money=v=>Number(v||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})
const pct=v=>Math.max(0,Math.min(100,Math.round(Number(v)||0)))

const FRASES=[
  'Crescer exige coragem para fazer diferente. @avante_cx',
  'Hoje é dia de avançar. @avante_cx',
  'Grandes resultados começam com pequenas decisões. @avante_cx',
  'Quem acompanha os números toma decisões melhores. @avante_cx',
  'Processos organizados liberam espaço para crescer. @avante_cx',
  'A melhor estratégia é aquela que sai do papel. @avante_cx'
]

function fraseAleatoria(){
  let ultima='';try{ultima=localStorage.getItem('avante_ultima_frase')||''}catch{}
  const opcoes=FRASES.filter(x=>x!==ultima),frase=(opcoes.length?opcoes:FRASES)[Math.floor(Math.random()*(opcoes.length||FRASES.length))]||FRASES[0]
  try{localStorage.setItem('avante_ultima_frase',frase)}catch{}
  return frase
}
function fraseDoDia(){
  const hoje=new Date().toISOString().slice(0,10)
  try{
    const salvo=JSON.parse(localStorage.getItem('avante_frase_diaria')||'null')
    if(salvo?.data===hoje&&salvo?.frase)return salvo.frase
  }catch{}
  const frase=fraseAleatoria()
  try{localStorage.setItem('avante_frase_diaria',JSON.stringify({data:hoje,frase}))}catch{}
  return frase
}
function saudacao(){const h=new Date().getHours();return h<12?'Bom dia':h<18?'Boa tarde':'Boa noite'}
function primeiroNome(nome=''){return String(nome).trim().split(/\s+/)[0]||'Usuário'}
function listaDe(r,chaves){for(const k of chaves)if(Array.isArray(r?.[k]))return r[k];return[]}
function dataIso(v){return String(v||'').slice(0,10)}
function agendaDataHora(x){
  const data=x.DATA||x.data||x.data_evento||x.data_vencimento||''
  const hora=x.HORA_INICIO||x.hora_inicio||x.horario||'00:00'
  const dia=String(data).match(/^(\d{4}-\d{2}-\d{2})/)?.[1]
  if(!dia)return null
  const hhmm=String(hora).match(/^(\d{1,2}:\d{2})/)?.[1]||'00:00'
  const d=new Date(`${dia}T${hhmm}:00`)
  return Number.isNaN(d.getTime())?null:d
}
function proximosEventosDaAgenda(modulo, resumo, agora=new Date()){
  // /crm-agenda/modulo reúne PostgreSQL e Google Calendar; o resumo do
  // dashboard é usado apenas se a consulta completa não estiver disponível.
  const moduloEventos=modulo?.agenda?.eventos??modulo?.compromissos??modulo?.eventos
  const fonte=Array.isArray(moduloEventos)?moduloEventos:
    (resumo?.proximosCompromissos??resumo?.proximosEventos??resumo?.agenda?.eventos??[])
  const inicioDoDia=new Date(agora.getFullYear(),agora.getMonth(),agora.getDate())
  const vistos=new Set()
  return (Array.isArray(fonte)?fonte:[])
    .filter(x=>String(x.STATUS||x.status||'').trim().toUpperCase()!=='CANCELADO')
    .map(x=>({evento:x,quando:agendaDataHora(x)}))
    .filter(x=>x.quando && x.quando>=inicioDoDia)
    .sort((a,b)=>a.quando-b.quando)
    .filter(({evento})=>{
      const key=String(evento.GOOGLE_EVENT_ID||evento.google_event_id||evento.AGENDA_ID||evento.agenda_id||evento.id||'') 
      if(!key)return true
      if(vistos.has(key))return false
      vistos.add(key)
      return true
    })
    .slice(0,5)
    .map(x=>x.evento)
}
function formatDataCurta(x){
  const raw=x.DATA||x.data||x.data_evento||x.data_vencimento||''
  if(!raw)return'—'
  const d=new Date(`${String(raw).slice(0,10)}T00:00:00`)
  return Number.isNaN(d.getTime())?'—':d.toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'})
}
function diasAteAniversario(iso){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(iso))return 9999
  const [,m,d]=iso.split('-').map(Number),hoje=new Date();hoje.setHours(0,0,0,0)
  let alvo=new Date(hoje.getFullYear(),m-1,d);alvo.setHours(0,0,0,0)
  if(alvo<hoje)alvo=new Date(hoje.getFullYear()+1,m-1,d)
  return Math.round((alvo-hoje)/86400000)
}
function aberto(arr){
  return arr.reduce((s,x)=>{
    const st=String(x.status||'').toUpperCase()
    if(['PAGO','CANCELADO','RECEBIDO'].includes(st))return s
    return s+Number(x.saldo_aberto??x.saldo??Math.max(Number(x.valor_final??x.valor??0)-Number(x.valor_pago??0),0))
  },0)
}
function MiniGauge({value,label,status,detalhes=[]}){
  const v=pct(value)
  const tone=v>=85?'excellent':v>=70?'good':v>=50?'attention':'critical'
  return <div className="v4-index-box">
    <div className={`v4-gauge ${tone}`} style={{'--gauge':`${v*3.6}deg`}}>
      <div><strong>{v}%</strong><span>{label}</span></div>
    </div>
    <div className="v4-index-summary">
      <b className={tone}>{status}</b>
      <div>{detalhes.map(x=><span key={x.label}><small>{x.label}</small><strong>{x.valor}%</strong></span>)}</div>
    </div>
  </div>
}

export default function DashboardPage(){
  const {user}=useAuth()
  const nav=useNavigate()
  const perfil=String(user?.perfil||'').trim().toUpperCase()
  const podeFinanceiro=(perfil==='ADMINISTRADOR'||perfil==='GESTOR')&&user?.permissoes?.PODE_FINANCEIRO===true
  const [dash,setDash]=useState(null)
  const [extra,setExtra]=useState({agenda:[],receber:[],pagar:[],fluxo:[],produtos:[],funcionarios:[],clientes:[]})
  const [erro,setErro]=useState('')
  const [carregando,setCarregando]=useState(false)
  const [frase,setFrase]=useState(()=>fraseDoDia())

  async function load(){
    try{
      setCarregando(true);setErro('')
      const [raw,agenda,rec,pag,fluxo,prod,func,clientes]=await Promise.all([
        podeFinanceiro?dashboardCrm().catch(()=>({})):Promise.resolve({}),
        carregarAgendaModulo(365).catch(()=>({})),
        podeFinanceiro?listarContasReceber().catch(()=>({})):Promise.resolve({}),
        podeFinanceiro?listarContasPagar().catch(()=>({})):Promise.resolve({}),
        podeFinanceiro?listarFluxoCaixa().catch(()=>({})):Promise.resolve({}),
        listarProdutos().catch(()=>({})),
        listarFuncionarios().catch(()=>({})),
        listarClientes().catch(()=>({}))
      ])
      const d=raw?.dashboard||raw||{}
      const agendaFinal=proximosEventosDaAgenda(agenda,d)
      setDash(d)
      setExtra({
        agenda:agendaFinal,
        receber:listaDe(rec,['contas_receber','contasReceber','itens']),
        pagar:listaDe(pag,['contas_pagar','contasPagar','itens']),
        fluxo:listaDe(fluxo,['fluxo_caixa','fluxoCaixa','itens']),
        produtos:listaDe(prod,['produtos','itens']),
        funcionarios:listaDe(func,['funcionarios','itens']),
        clientes:listaDe(clientes,['clientes','itens'])
      })
      setFrase(fraseDoDia())
    }catch(e){setErro(e.message)}finally{setCarregando(false)}
  }
  useEffect(()=>{load()},[podeFinanceiro])

  const resumo=dash?.resumo||{}
  const totalClientes=Number(resumo.clientes??extra.clientes.length??0)
  const ativos=Number(resumo.clientesAtivos??extra.clientes.filter(x=>String(x.status_cliente||x.status||x.STATUS||'').toUpperCase()==='ATIVO').length)
  const inativos=Math.max(totalClientes-ativos,0)
  const taxaAtivos=totalClientes?pct((ativos/totalClientes)*100):0
  const totalReceber=aberto(extra.receber),totalPagar=aberto(extra.pagar)
  const saldoProjetado=totalReceber-totalPagar

  const notificacoes=useMemo(()=>{
    const hoje=dataIso(new Date().toISOString())
    const aniversarios=extra.clientes.map(c=>({nome:c.nome_completo||c.NOME_COMPLETO||c.nome||'Cliente',dias:diasAteAniversario(dataIso(c.data_nascimento||c.DATA_NASCIMENTO))}))
      .filter(x=>x.dias>=0&&x.dias<=7).sort((a,b)=>a.dias-b.dias)
    const atrasados=extra.receber.filter(c=>{
      const st=String(c.status||'').toUpperCase(),venc=dataIso(c.data_vencimento)
      return venc&&venc<hoje&&!['PAGO','CANCELADO','RECEBIDO'].includes(st)&&Number(c.saldo_aberto??c.valor_final??c.valor??0)>0
    }).sort((a,b)=>String(a.data_vencimento).localeCompare(String(b.data_vencimento)))
    const recebidos=extra.fluxo.filter(x=>String(x.tipo||'').toUpperCase()==='ENTRADA'&&String(x.origem||'').toUpperCase()==='CONTAS_RECEBER')
      .sort((a,b)=>String(b.data||b.criado_em||'').localeCompare(String(a.data||a.criado_em||''))).slice(0,5)
    return{aniversarios,atrasados,recebidos}
  },[extra])

  const atrasadoValor=notificacoes.atrasados.reduce((s,x)=>s+Number(x.saldo_aberto??x.valor_final??x.valor??0),0)

  // Índice Operacional v4: leitura ponderada e explicável da operação.
  const scoreCarteira=taxaAtivos
  const taxaInadimplencia=totalReceber>0?pct((atrasadoValor/totalReceber)*100):(notificacoes.atrasados.length?45:0)
  const scoreFinanceiro=pct(100-Math.min(100,taxaInadimplencia*1.15))
  const scoreAgenda=extra.agenda.length>=5?100:extra.agenda.length>=3?88:extra.agenda.length===2?76:extra.agenda.length===1?62:35
  const indiceOperacional=pct(
    podeFinanceiro
      ? (scoreCarteira*.45)+(scoreFinanceiro*.35)+(scoreAgenda*.20)
      : (scoreCarteira*.65)+(scoreAgenda*.35)
  )
  const statusIndice=indiceOperacional>=85?'Excelente':indiceOperacional>=70?'Bom':indiceOperacional>=50?'Atenção':'Crítico'
  const detalhesIndice=[
    {label:'Carteira',valor:scoreCarteira},
    ...(podeFinanceiro?[{label:'Financeiro',valor:scoreFinanceiro}]:[]),
    {label:'Agenda',valor:scoreAgenda}
  ]

  const prioridades=useMemo(()=>{
    const itens=[]
    if(podeFinanceiro&&notificacoes.atrasados.length)itens.push({nivel:'alta',titulo:`${notificacoes.atrasados.length} conta(s) vencida(s)`,texto:`${money(atrasadoValor)} aguardando recebimento`,rota:'/financeiro'})
    if(inativos>0)itens.push({nivel:'media',titulo:`${inativos} cliente(s) inativo(s)`,texto:'Revise carteira, renovação ou reativação',rota:'/clientes'})
    if(notificacoes.aniversarios.length)itens.push({nivel:'leve',titulo:`${notificacoes.aniversarios.length} aniversário(s) nos próximos 7 dias`,texto:'Oportunidade de relacionamento com a base',rota:'/aniversariantes'})
    if(!extra.agenda.length)itens.push({nivel:'media',titulo:'Agenda sem próximos compromissos',texto:'Organize os próximos pontos de contato',rota:'/agenda'})
    return itens.slice(0,4)
  },[podeFinanceiro,notificacoes,inativos,atrasadoValor,extra.agenda.length])

  const insights=useMemo(()=>{
    const itens=[]
    if(totalClientes)itens.push({icon:UsersRound,titulo:'Saúde da carteira',texto:`${taxaAtivos}% da base está ativa (${ativos} de ${totalClientes} clientes).`,rota:'/clientes'})
    if(podeFinanceiro)itens.push({icon:TrendingUp,titulo:'Pulso financeiro',texto:saldoProjetado>=0?`Projeção positiva de ${money(saldoProjetado)} entre valores a receber e a pagar.`:`Atenção: projeção negativa de ${money(Math.abs(saldoProjetado))}.`,rota:'/financeiro'})
    itens.push({icon:CalendarDays,titulo:'Ritmo da agenda',texto:extra.agenda.length?`${extra.agenda.length} compromisso(s) próximo(s) já estão no radar.`:'Nenhum compromisso futuro foi localizado.',rota:'/agenda'})
    return itens
  },[totalClientes,taxaAtivos,ativos,podeFinanceiro,saldoProjetado,extra.agenda.length])

  const vendasMes=podeFinanceiro?extra.fluxo.filter(x=>String(x.tipo||'').toUpperCase()==='ENTRADA').reduce((sum,x)=>sum+Number(x.valor||0),0):0
  const etapasClientes=[
    {nome:'Onboarding',cor:'#f52c86',chaves:['ONBOARDING']},
    {nome:'Diagnóstico',cor:'#a46cf0',chaves:['DIAGNOSTICO']},
    {nome:'Planejamento',cor:'#568fff',chaves:['PLANEJAMENTO']},
    {nome:'Execução',cor:'#20b9ba',chaves:['EXECUCAO']},
    {nome:'Acompanhamento',cor:'#ed9e44',chaves:['ACOMPANHAMENTO']},
    {nome:'Conclusão',cor:'#79cb84',chaves:['CONCLUSAO']}
  ]
  const normalizarEtapa=v=>String(v||'').trim().normalize('NFD').replace(/[\\u0300-\\u036f]/g,'').toUpperCase().replace(/[^A-Z]/g,'')
  const ativosNaLista=extra.clientes.filter(c=>String(c.status_cliente||c.status||c.STATUS||'').trim().toUpperCase()==='ATIVO')
  const distribuicaoEtapas=etapasClientes.map(e=>({...e,valor:ativosNaLista.filter(c=>e.chaves.includes(normalizarEtapa(c.etapa_jornada||c.ETAPA_JORNADA))).length}))
  const semEtapa=Math.max(0,ativosNaLista.length-distribuicaoEtapas.reduce((sum,e)=>sum+e.valor,0))
  if(semEtapa)distribuicaoEtapas.push({nome:'Sem etapa definida',cor:'#687386',valor:semEtapa})
  const totalAtivosGrafico=ativosNaLista.length
  const graficoClientes=distribuicaoEtapas.reduce((acc,e)=>{
    const inicio=acc.posicao,fim=inicio+(totalAtivosGrafico?e.valor/totalAtivosGrafico*100:0)
    acc.partes.push(`${e.cor} ${inicio}% ${fim}%`);acc.posicao=fim;return acc
  },{posicao:0,partes:[]}).partes.join(',')
  const avisosGerais=[
    ...notificacoes.aniversarios.slice(0,2).map(x=>({title:'Aniversário de cliente',detail:`${x.nome} · ${x.dias} dia(s)`})),
    ...prioridades.filter(x=>!x.rota.includes('financeiro')).slice(0,3).map(x=>({title:x.titulo,detail:x.texto}))
  ]

  const hoje=new Date().toLocaleDateString('pt-BR',{weekday:'long',day:'2-digit',month:'long'})
  return <>
    <section className="v4-command-hero">
      <div className="v4-command-copy">
        <span className="v4-version-pill">AVANTE CX · DASHBOARD EXECUTIVO</span>
        <h1>{saudacao()}, {primeiroNome(user?.nome||user?.login)} <span>👋</span></h1>
        <p>Seu centro de decisão: prioridades, carteira, agenda e desempenho em uma única leitura.</p>
        <div className="v4-hero-meta"><Clock3 size={14}/><span>{hoje}</span><i/> <span>Dados consolidados da operação</span></div>
      </div>
      <div className="v4-hero-side">
        <MiniGauge value={indiceOperacional} label="índice operacional" status={statusIndice} detalhes={detalhesIndice}/>
        <button className="btn-ghost-light" onClick={load} disabled={carregando}><RefreshCw size={15}/>{carregando?'Atualizando...':'Atualizar painel'}</button>
      </div>
    </section>

    <section className="v4-daily-quote">
      <div className="v4-daily-quote-icon"><Sparkles size={19}/></div>
      <div>
        <span>FRASE DO DIA</span>
        <strong>{frase}</strong>
        <small>Uma mensagem para inspirar o seu dia e lembrar que sempre é tempo de avançar.</small>
      </div>
      <button type="button" onClick={()=>setFrase(fraseAleatoria())}><RefreshCw size={14}/> Nova frase</button>
    </section>

    <section className="av-exec-kpis" aria-label="Indicadores executivos">
      <article className="av-exec-kpi"><UsersRound size={19}/><span>Clientes ativos</span><strong>{ativos}</strong><small>{taxaAtivos}% da carteira</small></article>
      <article className="av-exec-kpi"><CalendarDays size={19}/><span>Próximos agendamentos</span><strong>{extra.agenda.length}</strong><small>Compromissos disponíveis</small></article>
      <article className="av-exec-kpi"><Target size={19}/><span>Clientes cadastrados</span><strong>{totalClientes}</strong><small>Visão geral da carteira</small></article>
      {podeFinanceiro
        ? <><article className="av-exec-kpi"><WalletCards size={19}/><span>Contas a receber</span><strong>{money(totalReceber)}</strong><small>Saldo em aberto</small></article>
             <article className="av-exec-kpi"><TrendingUp size={19}/><span>Entradas registradas</span><strong>{money(vendasMes)}</strong><small>Fluxo de caixa disponível</small></article></>
        : <article className="av-exec-kpi"><CircleCheckBig size={19}/><span>Acompanhamento</span><strong>{indiceOperacional}%</strong><small>Índice operacional sem financeiro</small></article>}
    </section>
    <section className="av-exec-panels">
      <article className="panel av-exec-panel">
        <div className="panel-title-row"><h2>Etapas dos clientes ativos</h2><button className="link-action" onClick={()=>nav('/clientes')}>Ver clientes</button></div>
        <div className="av-exec-donut-wrap">
          <div className="av-exec-donut" style={{background:totalAtivosGrafico?`conic-gradient(${graficoClientes})`:'#263040'}}><div><strong>{totalAtivosGrafico}</strong><small>ativos</small></div></div>
          <div className="av-exec-legend">{distribuicaoEtapas.map(x=><div key={x.nome}><i style={{background:x.cor}}/>{x.nome}<strong>{x.valor}</strong></div>)}</div>
        </div>
      </article>
      <article className="panel av-exec-panel">
        <div className="panel-title-row av-agenda-header"><div><span className="eyebrow pink">PRÓXIMOS PASSOS</span><h2>Agenda inteligente</h2></div><button className="link-action" onClick={()=>nav('/agenda')}>Abrir agenda</button></div>
        <div className="av-agenda-dark-list">
          {extra.agenda.slice(0,5).map((x,i)=><div className="av-agenda-dark-item" key={x.GOOGLE_EVENT_ID||x.AGENDA_ID||x.agenda_id||x.id||i}>
            <span className="av-agenda-dark-date"><strong>{formatDataCurta(x)}</strong><small>{String(x.HORA_INICIO||x.hora_inicio||x.horario||'—').slice(0,5)}</small></span>
            <span className="av-agenda-dark-detail"><strong>{x.TITULO||x.titulo||x.nome||'Compromisso'}</strong><small>{x.LOCAL||x.local||x.descricao||x.DESCRICAO||x.responsavel||'Agenda AVANTE CX'}</small></span>
          </div>)}
          {!extra.agenda.length&&<p className="av-agenda-dark-empty">Nenhum compromisso futuro encontrado.</p>}
        </div>
      </article>
      <article className="panel av-exec-panel">
        <div className="panel-title-row"><h2>Alertas e prioridades</h2><BellRing size={18}/></div>
        {avisosGerais.slice(0,4).map((x,i)=><div className="av-exec-line" key={i}><CircleAlert size={17}/><span><strong>{x.title}</strong><small>{x.detail}</small></span></div>)}
        {!avisosGerais.length&&<p className="muted">Nenhum alerta no momento.</p>}
      </article>
    </section>
    <section className="v4-smart-strip">
      <div className="v4-smart-icon"><BrainCircuit size={19}/></div>
      <div><span>AVANTE INTELLIGENCE</span><strong>Decisões melhores começam com uma leitura clara da operação.</strong><small>Insights automáticos baseados nos dados disponíveis no sistema.</small></div>
      <button onClick={()=>nav('/avante-ia')}>Abrir AVANTE IA <ArrowUpRight size={14}/></button>
    </section>

    {erro&&<div className="error-box">{erro}</div>}

    <section className="v4-pulse-grid">
      <button className="v4-pulse-card" onClick={()=>nav('/clientes')}><span>Carteira ativa</span><strong>{ativos}<small>/ {totalClientes}</small></strong><div className="v4-mini-progress"><i style={{width:`${taxaAtivos}%`}}/></div><em>{taxaAtivos}% de clientes ativos</em></button>
      <button className="v4-pulse-card" onClick={()=>nav('/jornada')}><span>Jornadas em foco</span><strong>{ativos}</strong><em>Clientes ativos para acompanhamento</em><Target size={18}/></button>
      <button className="v4-pulse-card" onClick={()=>nav('/agenda')}><span>Próximos compromissos</span><strong>{extra.agenda.length}</strong><em>Agenda operacional</em><CalendarDays size={18}/></button>
      {podeFinanceiro
        ? <button className={`v4-pulse-card ${saldoProjetado<0?'alert':''}`} onClick={()=>nav('/financeiro')}><span>Saldo projetado</span><strong>{money(saldoProjetado)}</strong><em>{money(totalReceber)} a receber · {money(totalPagar)} a pagar</em><WalletCards size={18}/></button>
        : <button className="v4-pulse-card" onClick={()=>nav('/equipe')}><span>Equipe</span><strong>{extra.funcionarios.length}</strong><em>Pessoas cadastradas na operação</em><UsersRound size={18}/></button>}
    </section>

    <div className="v4-main-grid">
      <section className="panel v4-priority-panel">
        <div className="panel-title-row">
          <div><span className="eyebrow pink">PRIORIDADES AGORA</span><h2>O que merece sua atenção</h2></div>
          <Zap size={20}/>
        </div>
        <div className="v4-priority-list">
          {prioridades.map((x,i)=><button key={i} onClick={()=>nav(x.rota)} className={`v4-priority ${x.nivel}`}>
            <span className="v4-priority-dot"/><div><strong>{x.titulo}</strong><small>{x.texto}</small></div><ArrowUpRight size={15}/>
          </button>)}
          {!prioridades.length&&<div className="v4-all-good"><CircleCheckBig size={20}/><div><strong>Operação sem alertas críticos</strong><small>Os principais indicadores estão sob controle neste momento.</small></div></div>}
        </div>
      </section>

      <section className="panel v4-agenda-panel">
        <div className="panel-title-row"><div><span className="eyebrow pink">PRÓXIMOS PASSOS</span><h2>Agenda inteligente</h2></div><button className="link-action" onClick={()=>nav('/agenda')}>Abrir agenda</button></div>
        <div className="v4-agenda-list">
          {extra.agenda.slice(0,5).map((x,i)=><div key={x.AGENDA_ID||x.agenda_id||x.id||i}>
            <span className="v4-agenda-date"><b>{formatDataCurta(x)}</b><small>{String(x.HORA_INICIO||x.hora_inicio||x.horario||'—').slice(0,5)}</small></span>
            <div><strong>{x.TITULO||x.titulo||x.nome||'Compromisso'}</strong><small>{x.LOCAL||x.local||x.responsavel||'Agenda AVANTE CX'}</small></div>
          </div>)}
          {!extra.agenda.length&&<div className="v4-empty"><CalendarDays size={22}/><span>Nenhum compromisso futuro encontrado.</span></div>}
        </div>
      </section>
    </div>

    <section className="v4-insight-section">
      <div className="v4-section-head"><div><span className="eyebrow pink">LEITURA EXECUTIVA</span><h2>Insights automáticos</h2></div><small>Gerados a partir dos indicadores atuais</small></div>
      <div className="v4-insight-grid">
        {insights.map(({icon:Icon,titulo,texto,rota})=><button key={titulo} onClick={()=>nav(rota)} className="v4-insight-card"><span><Icon size={19}/></span><div><strong>{titulo}</strong><p>{texto}</p></div><ArrowUpRight size={15}/></button>)}
      </div>
    </section>

    <section className="panel v4-action-center">
      <div><span className="eyebrow pink">CENTRAL DE AÇÃO</span><h2>Atalhos para decidir e executar</h2></div>
      <div>
        <button onClick={()=>nav('/clientes')}><UsersRound size={17}/>Clientes</button>
        <button onClick={()=>nav('/jornada')}><Target size={17}/>Jornada</button>
        <button onClick={()=>nav('/agenda')}><CalendarDays size={17}/>Agenda</button>
        <button onClick={()=>nav('/portal-clientes')}><BellRing size={17}/>Portal do Cliente</button>
        {podeFinanceiro&&<button onClick={()=>nav('/financeiro')}><WalletCards size={17}/>Financeiro</button>}
        <button onClick={()=>nav('/avante-ia')}><BrainCircuit size={17}/>AVANTE IA</button>
      </div>
    </section>
  </>
}
