import { useEffect, useMemo, useState } from 'react'
import { AlertTriangle, Bot, CalendarClock, RefreshCw, Sparkles, WalletCards } from 'lucide-react'
import { listarClientes, listarContasReceber, dashboardCrm } from '../services/api'

const pick=(r,ks)=>{for(const k of ks)if(Array.isArray(r?.[k]))return r[k];return []}
const money=v=>Number(v||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})

export default function AvanteIAPage(){
  const [clientes,setClientes]=useState([])
  const [contas,setContas]=useState([])
  const [resumo,setResumo]=useState({})
  const [carregando,setCarregando]=useState(false)
  const [erro,setErro]=useState('')

  async function load(){
    try{
      setCarregando(true);setErro('')
      const [c,r,d]=await Promise.all([listarClientes(),listarContasReceber(),dashboardCrm().catch(()=>({}))])
      setClientes(pick(c,['clientes','itens']))
      setContas(pick(r,['contas_receber','contasReceber','itens']))
      setResumo(d?.dashboard?.resumo||d?.resumo||{})
    }catch(e){setErro(e.message)}finally{setCarregando(false)}
  }
  useEffect(()=>{load()},[])

  const insights=useMemo(()=>{
    const hoje=new Date();hoje.setHours(0,0,0,0)
    const vencidas=contas.filter(x=>{
      const st=String(x.status||x.STATUS||'').toUpperCase()
      const raw=String(x.vencimento||x.data_vencimento||x.DATA_VENCIMENTO||'').slice(0,10)
      const d=raw?new Date(raw+'T00:00:00'):new Date(NaN)
      return !['PAGO','CANCELADO'].includes(st)&&!Number.isNaN(d.getTime())&&d<hoje
    })
    const valorVencido=vencidas.reduce((s,x)=>s+Number(x.saldo_aberto??x.saldo??x.valor_final??x.valor??0),0)
    const semContato=clientes.filter(c=>!c.telefone&&!c.TELEFONE&&!c.email&&!c.EMAIL)
    const ativos=clientes.filter(c=>String(c.status||c.STATUS||'').toUpperCase()==='ATIVO')
    return [
      {tipo:'atenção',icon:<AlertTriangle/>,titulo:`${vencidas.length} conta(s) vencida(s)`,texto:`Há ${money(valorVencido)} em cobranças vencidas que merecem prioridade.`},
      {tipo:'oportunidade',icon:<WalletCards/>,titulo:`${ativos.length} cliente(s) ativo(s)`,texto:'Use a base ativa para trabalhar renovação, indicação e expansão de contrato.'},
      {tipo:'dados',icon:<CalendarClock/>,titulo:`${semContato.length} cadastro(s) sem contato`,texto:'Complete telefone ou e-mail para melhorar relacionamento e cobrança.'},
      {tipo:'resultado',icon:<Sparkles/>,titulo:`Receita recebida: ${money(resumo.receitaRecebida||0)}`,texto:'Compare o realizado com sua meta mensal para decidir o ritmo comercial.'}
    ]
  },[clientes,contas,resumo])

  return <>
    <section className="v3-ai-hero">
      <div className="v3-ai-icon"><Bot size={28}/></div>
      <div><span className="eyebrow pink">AVANTE IA</span><h1>O que precisa da sua atenção hoje?</h1><p>Leitura automática dos dados já existentes no AVANTE CX.</p></div>
      <button className="btn-ghost-light" onClick={load}><RefreshCw size={15}/>{carregando?'Analisando...':'Analisar agora'}</button>
    </section>
    {erro&&<div className="error-box">{erro}</div>}
    <div className="v3-insights">
      {insights.map((i,idx)=><article className={`v3-insight ${i.tipo}`} key={idx}><span>{i.icon}</span><div><small>{i.tipo.toUpperCase()}</small><h3>{i.titulo}</h3><p>{i.texto}</p></div></article>)}
    </div>
    <article className="panel v3-ai-about">
      <span className="eyebrow pink">VERSÃO 3.0</span>
      <h2>Assistente executivo</h2>
      <p>Esta primeira versão usa regras sobre os dados do próprio sistema. A integração com um modelo de IA pode ser adicionada depois no backend para gerar resumos, mensagens de cobrança, sugestões comerciais e análises mais profundas sem expor chaves no navegador.</p>
    </article>
  </>
}
