import { useEffect, useMemo, useState } from 'react'
import { AlertTriangle, ArrowUpRight, BellRing, Bot, CalendarClock, CheckCircle2, ContactRound, RefreshCw, Sparkles, Target, TrendingUp, WalletCards, Waypoints } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { listarClientes, listarContasReceber, dashboardCrm, carregarAgendaModulo, feedNotificacoesPlatform } from '../services/api'

const pick=(r,ks)=>{for(const k of ks)if(Array.isArray(r?.[k]))return r[k];return []}
const money=v=>Number(v||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})
const pct=v=>Math.max(0,Math.min(100,Math.round(Number(v)||0)))
const dataIso=v=>String(v||'').slice(0,10)

export default function AvanteIAPage(){
  const nav=useNavigate()
  const labMode=String(import.meta.env.VITE_AVANTE_LAB_MODE||'').toLowerCase()==='true'
  const [clientes,setClientes]=useState([])
  const [contas,setContas]=useState([])
  const [agenda,setAgenda]=useState([])
  const [notificacoes,setNotificacoes]=useState([])
  const [resumo,setResumo]=useState({})
  const [carregando,setCarregando]=useState(false)
  const [erro,setErro]=useState('')
  const [clienteAnalise,setClienteAnalise]=useState('')

  async function load(){
    try{
      setCarregando(true);setErro('')
      const [c,r,d,a,n]=await Promise.all([
        listarClientes(),
        listarContasReceber().catch(()=>({})),
        dashboardCrm().catch(()=>({})),
        carregarAgendaModulo(30).catch(()=>({})),
        feedNotificacoesPlatform().catch(()=>({}))
      ])
      setClientes(pick(c,['clientes','itens']))
      setContas(pick(r,['contas_receber','contasReceber','itens']))
      setResumo(d?.dashboard?.resumo||d?.resumo||{})
      setAgenda(pick(a,['compromissos','eventos','itens']))
      setNotificacoes(Array.isArray(n?.notifications)?n.notifications:[])
    }catch(e){setErro(e.message)}finally{setCarregando(false)}
  }
  useEffect(()=>{load()},[])

  const analise=useMemo(()=>{
    const hoje=new Date();hoje.setHours(0,0,0,0)
    const ativos=clientes.filter(c=>String(c.status_cliente||c.status||c.STATUS||'').toUpperCase()==='ATIVO')
    const inativos=clientes.filter(c=>String(c.status_cliente||c.status||c.STATUS||'').toUpperCase()==='INATIVO')
    const semContato=clientes.filter(c=>!c.telefone&&!c.TELEFONE&&!c.whatsapp&&!c.WHATSAPP&&!c.email&&!c.EMAIL)
    const semEtapa=clientes.filter(c=>!String(c.etapa_jornada||c.ETAPA_JORNADA||'').trim())
    const vencidas=contas.filter(x=>{
      const st=String(x.status||x.STATUS||'').toUpperCase()
      const raw=dataIso(x.vencimento||x.data_vencimento||x.DATA_VENCIMENTO)
      const d=raw?new Date(raw+'T00:00:00'):new Date(NaN)
      return !['PAGO','CANCELADO','RECEBIDO'].includes(st)&&!Number.isNaN(d.getTime())&&d<hoje
    })
    const valorVencido=vencidas.reduce((s,x)=>s+Number(x.saldo_aberto??x.saldo??x.valor_final??x.valor??0),0)
    const totalAberto=contas.reduce((s,x)=>{
      const st=String(x.status||'').toUpperCase()
      if(['PAGO','CANCELADO','RECEBIDO'].includes(st))return s
      return s+Number(x.saldo_aberto??x.saldo??x.valor_final??x.valor??0)
    },0)
    const alertasNaoLidos=notificacoes.filter(x=>!x.read_at).length
    const taxaCarteira=clientes.length?pct((ativos.length/clientes.length)*100):0
    const taxaDados=clientes.length?pct(((clientes.length-semContato.length-semEtapa.length/2)/clientes.length)*100):0
    const taxaFinanceiro=totalAberto?pct(100-(valorVencido/totalAberto)*100):100
    const taxaAgenda=agenda.length>=5?100:agenda.length>=3?85:agenda.length===2?70:agenda.length===1?55:35
    const indice=pct(taxaCarteira*.35+taxaFinanceiro*.30+taxaDados*.20+taxaAgenda*.15)
    const status=indice>=85?'Excelente':indice>=70?'Bom':indice>=50?'Atenção':'Crítico'

    const prioridades=[]
    if(vencidas.length) prioridades.push({nivel:'alta',titulo:'Cobranças vencidas',texto:`${vencidas.length} conta(s) somando ${money(valorVencido)}.`,acao:'Revisar financeiro',rota:'/financeiro',icon:WalletCards})
    if(inativos.length) prioridades.push({nivel:'media',titulo:'Carteira inativa',texto:`${inativos.length} cliente(s) podem exigir encerramento, reativação ou renovação.`,acao:'Abrir Workspace',rota:'/workspace-cliente',icon:ContactRound})
    if(semEtapa.length) prioridades.push({nivel:'media',titulo:'Jornadas sem etapa',texto:`${semEtapa.length} cliente(s) ainda não têm etapa de jornada definida.`,acao:'Organizar jornadas',rota:'/jornada',icon:Waypoints})
    if(semContato.length) prioridades.push({nivel:'leve',titulo:'Cadastros incompletos',texto:`${semContato.length} cliente(s) sem telefone, WhatsApp ou e-mail.`,acao:'Completar dados',rota:'/clientes',icon:ContactRound})
    if(!agenda.length) prioridades.push({nivel:'media',titulo:'Agenda vazia',texto:'Nenhum compromisso futuro foi localizado nos próximos 30 dias.',acao:'Organizar agenda',rota:'/agenda',icon:CalendarClock})
    if(!prioridades.length) prioridades.push({nivel:'ok',titulo:'Operação sem alertas críticos',texto:'Os principais sinais monitorados estão dentro do esperado.',acao:'Ver Centro de Decisão',rota:'/',icon:CheckCircle2})

    return {ativos,inativos,semContato,semEtapa,vencidas,valorVencido,totalAberto,alertasNaoLidos,taxaCarteira,taxaDados,taxaFinanceiro,taxaAgenda,indice,status,prioridades:prioridades.slice(0,6)}
  },[clientes,contas,agenda,notificacoes])

  const clienteSelecionado=clientes.find(c=>String(c.id??c.cliente_id??c.id_cliente??'')===String(clienteAnalise))||null
  const analiseCliente=useMemo(()=>{
    if(!clienteSelecionado)return null
    const id=clienteSelecionado.id??clienteSelecionado.cliente_id??clienteSelecionado.id_cliente
    const contasCliente=contas.filter(x=>String(x.cliente_id??x.id_cliente??x.clienteId??'')===String(id))
    const hoje=new Date();hoje.setHours(0,0,0,0)
    const vencidas=contasCliente.filter(x=>{
      const st=String(x.status||'').toUpperCase()
      const raw=dataIso(x.data_vencimento||x.vencimento)
      const d=raw?new Date(raw+'T00:00:00'):new Date(NaN)
      return !['PAGO','RECEBIDO','CANCELADO'].includes(st)&&!Number.isNaN(d.getTime())&&d<hoje
    })
    const semContato=!clienteSelecionado.telefone&&!clienteSelecionado.whatsapp&&!clienteSelecionado.email
    const semEtapa=!String(clienteSelecionado.etapa_jornada||clienteSelecionado.ETAPA_JORNADA||'').trim()
    const status=String(clienteSelecionado.status_cliente||clienteSelecionado.status||'').toUpperCase()
    const sinais=[]
    if(status==='INATIVO')sinais.push('Cliente inativo: revisar encerramento, renovação ou reativação.')
    if(vencidas.length)sinais.push(vencidas.length+' conta(s) vencida(s) vinculada(s) ao cliente.')
    if(semContato)sinais.push('Cadastro sem telefone, WhatsApp ou e-mail.')
    if(semEtapa)sinais.push('Jornada sem etapa definida.')
    if(!sinais.length)sinais.push('Nenhum alerta básico identificado para este cliente.')
    return{sinais,vencidas,status}
  },[clienteSelecionado,contas])

  return <div className={labMode?'v4-intelligence-page':''}>
    <section className={labMode?'v4-intelligence-hero':'v3-ai-hero'}>
      <div className={labMode?'v4-intelligence-icon':'v3-ai-icon'}><Bot size={28}/></div>
      <div><span className="eyebrow pink">{labMode?'AVANTE INTELLIGENCE · V4':'AVANTE IA'}</span><h1>{labMode?'Leitura executiva da operação':'O que precisa da sua atenção hoje?'}</h1><p>{labMode?'Sinais, riscos e oportunidades calculados a partir dos dados do ambiente isolado.':'Leitura automática dos dados já existentes no AVANTE CX.'}</p></div>
      <button className="btn-ghost-light" onClick={load}><RefreshCw size={15}/>{carregando?'Analisando...':'Analisar agora'}</button>
    </section>
    {erro&&<div className="error-box">{erro}</div>}

    {labMode ? <>
      <section className="v4-intelligence-score">
        <div className={`v4-intelligence-gauge ${analise.indice>=85?'excellent':analise.indice>=70?'good':analise.indice>=50?'attention':'critical'}`} style={{'--intelligence':analise.indice*3.6+'deg'}}>
          <div><strong>{analise.indice}%</strong><span>Índice de leitura</span></div>
        </div>
        <div className="v4-intelligence-score-copy">
          <span>STATUS OPERACIONAL</span><h2>{analise.status}</h2><p>O índice combina carteira ativa, situação financeira, qualidade dos cadastros e ritmo da agenda. É uma leitura orientativa da V4, não uma previsão.</p>
        </div>
        <div className="v4-intelligence-pillars">
          <span><small>Carteira</small><b>{analise.taxaCarteira}%</b></span>
          <span><small>Financeiro</small><b>{analise.taxaFinanceiro}%</b></span>
          <span><small>Dados</small><b>{analise.taxaDados}%</b></span>
          <span><small>Agenda</small><b>{analise.taxaAgenda}%</b></span>
        </div>
      </section>

      <section className="v4-intelligence-kpis">
        <article><ContactRound size={18}/><span>Clientes ativos</span><strong>{analise.ativos.length}</strong><small>{clientes.length} na base</small></article>
        <article><WalletCards size={18}/><span>Vencido</span><strong>{money(analise.valorVencido)}</strong><small>{analise.vencidas.length} conta(s)</small></article>
        <article><CalendarClock size={18}/><span>Agenda</span><strong>{agenda.length}</strong><small>próximos compromissos</small></article>
        <article><BellRing size={18}/><span>Notificações</span><strong>{analise.alertasNaoLidos}</strong><small>não lidas</small></article>
      </section>

      <section className="v4-intelligence-section">
        <div className="v4-section-head"><div><span className="eyebrow pink">PRIORIDADES SUGERIDAS</span><h2>Onde agir primeiro</h2></div><small>Regras explicáveis baseadas nos dados atuais</small></div>
        <div className="v4-intelligence-priorities">
          {analise.prioridades.map((p,i)=>{const Icon=p.icon;return <button key={i} className={`v4-intelligence-priority ${p.nivel}`} onClick={()=>nav(p.rota)}>
            <span><Icon size={18}/></span><div><strong>{p.titulo}</strong><p>{p.texto}</p><small>{p.acao}</small></div><ArrowUpRight size={15}/>
          </button>})}
        </div>
      </section>

      <section className="v4-intelligence-client">
        <div className="v4-section-head"><div><span className="eyebrow pink">ANÁLISE POR CLIENTE</span><h2>Leitura individual</h2></div><small>Selecione um cliente para revisar sinais básicos</small></div>
        <div className="v4-intelligence-client-box">
          <select value={clienteAnalise} onChange={e=>setClienteAnalise(e.target.value)}>
            <option value="">Selecione um cliente</option>
            {clientes.map(c=>{const id=c.id??c.cliente_id??c.id_cliente;return <option key={id} value={id}>{c.nome_completo||c.nome||c.empresa||'Cliente'}</option>})}
          </select>
          {analiseCliente?<div>
            <strong>{clienteSelecionado?.nome_completo||clienteSelecionado?.nome||clienteSelecionado?.empresa||'Cliente'}</strong>
            <small>Status: {analiseCliente.status||'—'}</small>
            <ul>{analiseCliente.sinais.map((x,i)=><li key={i}>{x}</li>)}</ul>
            <button onClick={()=>nav('/workspace-cliente')}>Abrir Workspace do Cliente <ArrowUpRight size={14}/></button>
          </div>:<p>Escolha um cliente para visualizar sinais de cadastro, jornada e financeiro.</p>}
        </div>
      </section>

      <section className="v4-intelligence-next">
        <div><Sparkles size={20}/><section><span>PRÓXIMA EVOLUÇÃO</span><strong>Copiloto AVANTE</strong><p>A base da Intelligence está preparada para receber, em etapa futura, geração assistida de resumos, mensagens, planos de ação e análises sem expor chaves no navegador.</p></section></div>
        <button onClick={()=>nav('/workspace-cliente')}>Abrir Workspace <ArrowUpRight size={14}/></button>
      </section>
    </> : <>
      <div className="v3-insights">
        {[
          {tipo:'atenção',icon:<AlertTriangle/>,titulo:`${analise.vencidas.length} conta(s) vencida(s)`,texto:`Há ${money(analise.valorVencido)} em cobranças vencidas que merecem prioridade.`},
          {tipo:'oportunidade',icon:<WalletCards/>,titulo:`${analise.ativos.length} cliente(s) ativo(s)`,texto:'Use a base ativa para trabalhar renovação, indicação e expansão de contrato.'},
          {tipo:'dados',icon:<CalendarClock/>,titulo:`${analise.semContato.length} cadastro(s) sem contato`,texto:'Complete telefone ou e-mail para melhorar relacionamento e cobrança.'},
          {tipo:'resultado',icon:<Sparkles/>,titulo:`Receita recebida: ${money(resumo.receitaRecebida||0)}`,texto:'Compare o realizado com sua meta mensal para decidir o ritmo comercial.'}
        ].map((i,idx)=><article className={`v3-insight ${i.tipo}`} key={idx}><span>{i.icon}</span><div><small>{i.tipo.toUpperCase()}</small><h3>{i.titulo}</h3><p>{i.texto}</p></div></article>)}
      </div>
      <article className="panel v3-ai-about"><span className="eyebrow pink">VERSÃO 3.0</span><h2>Assistente executivo</h2><p>Esta versão usa regras sobre os dados do próprio sistema.</p></article>
    </>}
  </div>
}
