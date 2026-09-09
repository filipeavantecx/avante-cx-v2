import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CalendarDays, RefreshCw, Sparkles, UsersRound, WalletCards } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import {
  dashboardCrm,
  carregarAgendaModulo,
  listarContasReceber,
  listarContasPagar,
  listarProdutos,
  listarFuncionarios,
  listarClientes
} from '../services/api'

const money = v => Number(v || 0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})

const FRASES = [
  'Crescer exige coragem para fazer diferente. @avante_cx',
  'Hoje é dia de avançar. @avante_cx',
  'Faça acontecer. @avante_cx',
  'Grandes resultados começam com pequenas decisões. @avante_cx',
  'Consistência transforma planos em resultados. @avante_cx',
  'O próximo nível começa com uma nova atitude. @avante_cx',
  'Disciplina é continuar mesmo quando a motivação muda. @avante_cx',
  'Seu negócio cresce quando você cresce com ele. @avante_cx',
  'Transforme intenção em ação. @avante_cx',
  'Resultados diferentes pedem movimentos diferentes. @avante_cx',
  'A excelência está nos detalhes que você decide não ignorar. @avante_cx',
  'Quem acompanha os números toma decisões melhores. @avante_cx',
  'Processos organizados liberam espaço para crescer. @avante_cx',
  'A melhor estratégia é aquela que sai do papel. @avante_cx',
  'Faça da excelência uma cultura, não uma exceção. @avante_cx'
]

function fraseAleatoria(){
  let ultima=''
  try{ultima=sessionStorage.getItem('avante_ultima_frase')||''}catch{}
  const opcoes=FRASES.filter(x=>x!==ultima)
  const frase=(opcoes.length?opcoes:FRASES)[Math.floor(Math.random()*(opcoes.length||FRASES.length))]||FRASES[0]
  try{sessionStorage.setItem('avante_ultima_frase',frase)}catch{}
  return frase
}
function saudacao(){const h=new Date().getHours();return h<12?'Bom dia':h<18?'Boa tarde':'Boa noite'}
function primeiroNome(nome=''){return String(nome).trim().split(/\s+/)[0]||'Usuário'}
function agendaDataHora(x){
  const data=x.DATA||x.data||x.data_evento||''
  const hora=x.HORA_INICIO||x.hora_inicio||x.horario||'00:00'
  const iso=String(data).slice(0,10)
  const d=new Date(`${iso}T${String(hora).slice(0,5)||'00:00'}:00`)
  return Number.isNaN(d.getTime())?new Date(8640000000000000):d
}
function formatDataCurta(x){
  const raw=x.DATA||x.data||x.data_evento||''
  if(!raw)return '—'
  const d=new Date(`${String(raw).slice(0,10)}T00:00:00`)
  return Number.isNaN(d.getTime())?'—':d.toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'})
}
function listaDe(r,chaves){for(const k of chaves){if(Array.isArray(r?.[k]))return r[k]}return []}

export default function DashboardPage(){
  const {user}=useAuth()
  const nav=useNavigate()
  const [dash,setDash]=useState(null)
  const [extra,setExtra]=useState({agenda:[],receber:[],pagar:[],produtos:[],funcionarios:[],clientes:[]})
  const [erro,setErro]=useState('')
  const [carregando,setCarregando]=useState(false)
  const [frase,setFrase]=useState(()=>fraseAleatoria())

  async function load(){
    try{
      setCarregando(true);setErro('')
      const [raw,agenda,rec,pag,prod,func,clientes]=await Promise.all([
        dashboardCrm().catch(()=>({})),
        carregarAgendaModulo(30).catch(()=>({})),
        listarContasReceber().catch(()=>({})),
        listarContasPagar().catch(()=>({})),
        listarProdutos().catch(()=>({})),
        listarFuncionarios().catch(()=>({})),
        listarClientes().catch(()=>({}))
      ])
      const d=raw?.dashboard||raw||{}
      setDash(d)
      const apiAgenda=d.proximosCompromissos||d.proximosEventos||d.agenda?.eventos||[]
      const agendaModulo=agenda.compromissos||agenda.eventos||agenda.agenda?.eventos||[]
      const agora=new Date()
      const agendaFinal=(apiAgenda.length?apiAgenda:agendaModulo).slice().filter(x=>agendaDataHora(x)>=new Date(agora.getTime()-24*60*60*1000)).sort((a,b)=>agendaDataHora(a)-agendaDataHora(b)).slice(0,5)
      setExtra({
        agenda:agendaFinal,
        receber:listaDe(rec,['contas_receber','contasReceber','itens']),
        pagar:listaDe(pag,['contas_pagar','contasPagar','itens']),
        produtos:listaDe(prod,['produtos','itens']),
        funcionarios:listaDe(func,['funcionarios','itens']),
        clientes:listaDe(clientes,['clientes','itens'])
      })
      setFrase(fraseAleatoria())
    }catch(e){setErro(e.message)}finally{setCarregando(false)}
  }
  useEffect(()=>{load()},[])

  const resumo=dash?.resumo||{}
  const totalClientes=Number(resumo.clientes??extra.clientes.length??0)
  const ativos=Number(resumo.clientesAtivos??extra.clientes.filter(x=>String(x.status||x.STATUS||'').toUpperCase()==='ATIVO').length)
  const inativos=Math.max(totalClientes-ativos,0)
  const status=dash?.clientesPorStatus||{ATIVO:ativos,INATIVO:inativos}
  const aberto=arr=>arr.reduce((s,x)=>{
    const st=String(x.status||'').toUpperCase();if(['PAGO','CANCELADO'].includes(st))return s
    return s+Number(x.saldo_aberto??x.saldo??Math.max(Number(x.valor_final??x.valor??0)-Number(x.valor_pago??0),0))
  },0)
  const statusEntries=useMemo(()=>Object.entries(status).filter(([,v])=>Number(v)>0),[status])
  const maiorStatus=Math.max(1,...statusEntries.map(([,v])=>Number(v)||0))

  return <>
    <section className="dashboard-hero">
      <div>
        <span className="eyebrow pink">VISÃO GERAL</span>
        <h1>{saudacao()}, {primeiroNome(user?.nome||user?.login)} <span>👋</span></h1>
        <p>Acompanhe as principais informações da operação em um só lugar.</p>
      </div>
      <button className="btn-ghost-light" onClick={load} disabled={carregando}><RefreshCw size={15}/>{carregando?'Atualizando...':'Atualizar'}</button>
    </section>

    <section className="quote-banner">
      <div className="quote-icon"><Sparkles size={18}/></div>
      <div><span>LEMBRETE</span><strong>{frase}</strong><small>Uma mensagem para acompanhar o seu dia.</small></div>
    </section>
    {erro&&<div className="error-box">{erro}</div>}

    <div className="kpi-grid dashboard-kpis">
      <article className="kpi-card"><span>Clientes</span><strong>{totalClientes}</strong><small>Base consolidada</small></article>
      <article className="kpi-card"><span>Clientes ativos</span><strong>{ativos}</strong><small>{inativos} inativo(s)</small></article>
      <article className="kpi-card"><span>Leads</span><strong>{resumo.leads??0}</strong><small>Oportunidades em entrada</small></article>
      <article className="kpi-card"><span>Vendas</span><strong>{resumo.vendas??0}</strong><small>Conversões registradas</small></article>
      <article className="kpi-card kpi-dark"><span>Receita recebida</span><strong>{money(resumo.receitaRecebida)}</strong><small>Financeiro realizado</small></article>
    </div>

    <div className="dashboard-grid enhanced">
      <article className="panel operational-panel">
        <div className="panel-title-row"><div><span className="eyebrow pink">OPERAÇÃO</span><h2>Resumo operacional</h2></div><UsersRound size={20}/></div>
        <p className="muted">Distribuição atual da base de clientes.</p>
        <div className="status-bars">
          {statusEntries.map(([k,v])=><div className="status-bar-row" key={k}><span>{k}</span><div><i style={{width:`${Math.max(8,(Number(v)/maiorStatus)*100)}%`}}/></div><b>{v}</b></div>)}
          {!statusEntries.length&&<p className="muted">Sem distribuição disponível.</p>}
        </div>
        <div className="operational-mini-grid">
          <button onClick={()=>nav('/financeiro')}><WalletCards size={17}/><span>A receber</span><b>{money(aberto(extra.receber))}</b></button>
          <button onClick={()=>nav('/financeiro')}><WalletCards size={17}/><span>A pagar</span><b>{money(aberto(extra.pagar))}</b></button>
          <button onClick={()=>nav('/catalogo')}><span className="mini-icon">P</span><span>Produtos / Serviços</span><b>{extra.produtos.length}</b></button>
          <button onClick={()=>nav('/funcionarios')}><UsersRound size={17}/><span>Funcionários</span><b>{extra.funcionarios.length}</b></button>
        </div>
      </article>

      <article className="panel agenda-preview">
        <div className="panel-title-row"><div><span className="eyebrow pink">AGENDA</span><h2>Próximos compromissos</h2></div><button className="link-action" onClick={()=>nav('/agenda')}>Ver agenda</button></div>
        <p className="muted">Os próximos 5 eventos sincronizados com a Agenda.</p>
        <div className="agenda-compact-list">
          {extra.agenda.map((x,i)=><div key={x.AGENDA_ID||x.agenda_id||x.id||i}>
            <span className="agenda-date"><b>{formatDataCurta(x)}</b><small>{String(x.HORA_INICIO||x.hora_inicio||x.horario||'—').slice(0,5)}</small></span>
            <span className="agenda-info"><b>{x.TITULO||x.titulo||x.nome||'Compromisso'}</b><small>{x.LOCAL||x.local||x.responsavel||'Agenda AVANTE CX'}</small></span>
          </div>)}
          {!extra.agenda.length&&<div className="empty-state"><CalendarDays size={24}/><span>Nenhum compromisso futuro encontrado.</span></div>}
        </div>
      </article>
    </div>
  </>
}
