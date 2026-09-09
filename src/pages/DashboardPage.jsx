import { useEffect, useMemo, useState } from 'react'
import {
  dashboardCrm,
  carregarAgendaModulo,
  listarContasReceber,
  listarContasPagar,
  listarProdutos,
  listarFuncionarios
} from '../services/api'

const money = v => Number(v || 0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})

const FRASES = [
  'Hoje é dia de avançar. @avante_cx',
  'Faça acontecer. @avante_cx',
  'Grandes resultados começam com pequenas decisões. @avante_cx',
  'Consistência transforma planos em resultados. @avante_cx',
  'Você não precisa fazer tudo hoje, mas precisa continuar. @avante_cx',
  'O próximo nível começa com uma nova atitude. @avante_cx',
  'Quem tem propósito não desiste no primeiro obstáculo. @avante_cx',
  'Disciplina é continuar mesmo quando a motivação muda. @avante_cx',
  'Seu negócio cresce quando você cresce com ele. @avante_cx',
  'Transforme intenção em ação. @avante_cx',
  'Comece com o que você tem e avance. @avante_cx',
  'Resultados diferentes pedem movimentos diferentes. @avante_cx',
  'Não espere o momento perfeito. Construa o momento. @avante_cx',
  'A excelência está nos detalhes que você decide não ignorar. @avante_cx',
  'Sua constância de hoje prepara o resultado de amanhã. @avante_cx',
  'Decisão, direção e ação: continue avançando. @avante_cx',
  'Metas ganham força quando viram rotina. @avante_cx',
  'Planejar é importante. Executar é indispensável. @avante_cx',
  'Não diminua a meta. Aumente a estratégia. @avante_cx',
  'Organização também é uma forma de crescimento. @avante_cx',
  'Quem acompanha os números toma decisões melhores. @avante_cx',
  'Crescimento sustentável é feito de estratégia e constância. @avante_cx',
  'Excelência não é acaso. É padrão. @avante_cx',
  'Não confunda movimento com progresso. Tenha direção. @avante_cx',
  'Toda meta precisa de um plano e todo plano precisa de ação. @avante_cx',
  'Liderar também é ensinar pelo exemplo. @avante_cx',
  'Quem mede, entende. Quem entende, melhora. @avante_cx',
  'O extraordinário é construído na constância do comum. @avante_cx',
  'Cuidar da gestão é cuidar do futuro do negócio. @avante_cx',
  'Uma equipe alinhada transforma esforço em resultado. @avante_cx',
  'A confiança do cliente é construída em cada detalhe. @avante_cx',
  'Venda com propósito, entregue com excelência. @avante_cx',
  'Estratégia sem execução é apenas intenção. @avante_cx',
  'Processos organizados liberam espaço para crescer. @avante_cx',
  'Você não precisa correr. Precisa manter a direção. @avante_cx',
  'A constância vence aquilo que a pressa não sustenta. @avante_cx',
  'A melhor estratégia é aquela que sai do papel. @avante_cx',
  'Crescer é aprender, ajustar e continuar. @avante_cx',
  'A liderança começa pela responsabilidade. @avante_cx',
  'Faça da excelência uma cultura, não uma exceção. @avante_cx',
  'A meta mostra o destino. A disciplina constrói o caminho. @avante_cx',
  'Não busque apenas vender mais. Construa uma empresa melhor. @avante_cx',
  'A excelência começa quando o básico deixa de ser negociável. @avante_cx',
  'A força de uma empresa está nas pessoas e nos processos. @avante_cx',
  'Construa hoje o negócio que você quer liderar amanhã. @avante_cx',
  'Avançar é transformar decisão em movimento. @avante_cx'
]

function fraseAleatoria(){
  let ultima=''
  try{ultima=sessionStorage.getItem('avante_ultima_frase')||''}catch{}
  let opcoes=FRASES.filter(x=>x!==ultima)
  if(!opcoes.length) opcoes=[...FRASES]
  const frase=opcoes[Math.floor(Math.random()*opcoes.length)]||'Faça acontecer. @avante_cx'
  try{sessionStorage.setItem('avante_ultima_frase',frase)}catch{}
  return frase
}

function agendaDataHora(x){
  const data=x.DATA||x.data||x.data_evento||''
  const hora=x.HORA_INICIO||x.hora_inicio||x.horario||'00:00'
  const iso=String(data).slice(0,10)
  const d=new Date(`${iso}T${String(hora).slice(0,5)||'00:00'}:00`)
  return Number.isNaN(d.getTime())?new Date(8640000000000000):d
}

function formatData(x){
  const raw=x.DATA||x.data||x.data_evento||''
  if(!raw) return '—'
  const d=new Date(`${String(raw).slice(0,10)}T00:00:00`)
  return Number.isNaN(d.getTime())?String(raw):d.toLocaleDateString('pt-BR')
}

export default function DashboardPage(){
  const [dash,setDash]=useState(null)
  const [extra,setExtra]=useState({agenda:[],receber:[],pagar:[],produtos:[],funcionarios:[]})
  const [erro,setErro]=useState('')
  const [frase,setFrase]=useState(()=>fraseAleatoria())

  async function load(){
    try{
      setErro('')
      const [raw,agenda,rec,pag,prod,func]=await Promise.all([
        dashboardCrm(),
        carregarAgendaModulo(30).catch(()=>({})),
        listarContasReceber().catch(()=>({})),
        listarContasPagar().catch(()=>({})),
        listarProdutos().catch(()=>({})),
        listarFuncionarios().catch(()=>({}))
      ])
      const d=raw?.dashboard||raw||{}
      setDash(d)
      const apiAgenda=d.proximosCompromissos||d.proximosEventos||d.agenda?.eventos||[]
      const agendaModulo=agenda.compromissos||agenda.eventos||agenda.agenda?.eventos||[]
      const agendaFinal=(apiAgenda.length?apiAgenda:agendaModulo)
        .slice()
        .sort((a,b)=>agendaDataHora(a)-agendaDataHora(b))
        .slice(0,5)
      setExtra({
        agenda:agendaFinal,
        receber:rec.contas_receber||rec.contasReceber||rec.itens||[],
        pagar:pag.contas_pagar||pag.contasPagar||pag.itens||[],
        produtos:prod.produtos||[],
        funcionarios:func.funcionarios||[]
      })
      setFrase(fraseAleatoria())
    }catch(e){setErro(e.message)}
  }

  useEffect(()=>{load()},[])

  const resumo=dash?.resumo||{}
  const status=dash?.clientesPorStatus||{}
  const aberto=arr=>arr.reduce((s,x)=>{
    const st=String(x.status||'').toUpperCase()
    if(['PAGO','CANCELADO'].includes(st))return s
    return s+Number(x.saldo_aberto??x.saldo??Math.max(Number(x.valor_final??x.valor??0)-Number(x.valor_pago??0),0))
  },0)
  const statusEntries=useMemo(()=>Object.entries(status),[status])

  return <>
    <div className="page-heading row-between">
      <div>
        <span className="eyebrow">VISÃO GERAL V2.0</span>
        <h1>Dashboard</h1>
        <p>{frase}</p>
      </div>
      <button className="btn-secondary" onClick={load}>Atualizar</button>
    </div>

    {erro&&<div className="error-box">{erro}</div>}

    <div className="kpi-grid">
      <article className="kpi-card"><span>Clientes</span><strong>{resumo.clientes??0}</strong></article>
      <article className="kpi-card"><span>Clientes ativos</span><strong>{resumo.clientesAtivos??0}</strong></article>
      <article className="kpi-card"><span>Leads</span><strong>{resumo.leads??0}</strong></article>
      <article className="kpi-card"><span>Vendas</span><strong>{resumo.vendas??0}</strong></article>
      <article className="kpi-card"><span>Receita recebida</span><strong>{money(resumo.receitaRecebida)}</strong></article>
      <article className="kpi-card"><span>A receber</span><strong>{money(aberto(extra.receber))}</strong></article>
      <article className="kpi-card"><span>A pagar</span><strong>{money(aberto(extra.pagar))}</strong></article>
      <article className="kpi-card"><span>Próximos compromissos</span><strong>{extra.agenda.length}</strong></article>
    </div>

    <div className="dashboard-grid">
      <article className="panel">
        <h2>Próximos 5 compromissos</h2>
        <div className="simple-list">
          {extra.agenda.map((x,i)=><div key={x.AGENDA_ID||x.agenda_id||x.id||i}>
            <b>{x.TITULO||x.titulo||x.nome||'Compromisso'}</b>
            <span>{formatData(x)} · {x.HORA_INICIO||x.hora_inicio||x.horario||'—'}</span>
          </div>)}
          {!extra.agenda.length&&<p className="muted">Nenhum compromisso futuro encontrado.</p>}
        </div>
      </article>

      <article className="panel">
        <h2>Clientes por status</h2>
        <div className="simple-list">
          {statusEntries.map(([k,v])=><div key={k}><b>{k}</b><span>{v}</span></div>)}
          {!statusEntries.length&&<p className="muted">Sem distribuição disponível.</p>}
        </div>
      </article>
    </div>

    <article className="panel">
      <h2>Operação</h2>
      <div className="simple-list">
        <div><b>Produtos / Serviços</b><span>{extra.produtos.length}</span></div>
        <div><b>Funcionários</b><span>{extra.funcionarios.length}</span></div>
        <div><b>Agenda exibida</b><span>{extra.agenda.length}</span></div>
      </div>
    </article>
  </>
}
