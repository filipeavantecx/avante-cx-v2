import { useEffect, useMemo, useState } from 'react'
import { ArrowDownRight, ArrowUpRight, CircleAlert, RefreshCw, TrendingUp, WalletCards } from 'lucide-react'
import { listarContasReceber, listarContasPagar, listarFluxoCaixa } from '../services/api'

const pick=(r,ks)=>{for(const k of ks)if(Array.isArray(r?.[k]))return r[k];return[]}
const money=v=>Number(v||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})
const aberto=arr=>arr.reduce((s,x)=>{const st=String(x.status||'').toUpperCase();if(['PAGO','RECEBIDO','CANCELADO'].includes(st))return s;return s+Number(x.saldo_aberto??x.saldo??x.valor_final??x.valor??0)},0)

export default function FinanceiroV4Page(){
  const [receber,setReceber]=useState([]),[pagar,setPagar]=useState([]),[fluxo,setFluxo]=useState([]),[loading,setLoading]=useState(false),[erro,setErro]=useState('')
  async function load(){try{setLoading(true);setErro('');const [r,p,f]=await Promise.all([listarContasReceber(),listarContasPagar(),listarFluxoCaixa()]);setReceber(pick(r,['contas_receber','contasReceber','itens']));setPagar(pick(p,['contas_pagar','contasPagar','itens']));setFluxo(pick(f,['fluxo_caixa','fluxoCaixa','itens']))}catch(e){setErro(e.message)}finally{setLoading(false)}}
  useEffect(()=>{load()},[])
  const m=useMemo(()=>{
    const rec=aberto(receber),pag=aberto(pagar),saldo=rec-pag
    const hoje=new Date().toISOString().slice(0,10)
    const vencidas=receber.filter(x=>String(x.data_vencimento||'').slice(0,10)<hoje&&!['PAGO','RECEBIDO','CANCELADO'].includes(String(x.status||'').toUpperCase()))
    const vencido=aberto(vencidas)
    const entradas=fluxo.filter(x=>String(x.tipo||'').toUpperCase()==='ENTRADA').reduce((s,x)=>s+Number(x.valor||0),0)
    const saidas=fluxo.filter(x=>String(x.tipo||'').toUpperCase()==='SAIDA').reduce((s,x)=>s+Number(x.valor||0),0)
    return{rec,pag,saldo,vencidas,vencido,entradas,saidas}
  },[receber,pagar,fluxo])
  return <div className="v4-fin-page">
    <section className="v3-heading"><div><span className="eyebrow pink">GESTÃO & RESULTADOS · V4</span><h1>Financeiro Executivo</h1><p>Visão consolidada para decidir antes de entrar no operacional financeiro.</p></div><button className="btn-secondary" onClick={load}><RefreshCw size={15}/>{loading?'Atualizando...':'Atualizar'}</button></section>
    {erro&&<div className="error-box">{erro}</div>}
    <section className="v4-fin-kpis">
      <article><ArrowUpRight/><span>A receber</span><strong>{money(m.rec)}</strong><small>saldo em aberto</small></article>
      <article><ArrowDownRight/><span>A pagar</span><strong>{money(m.pag)}</strong><small>saldo em aberto</small></article>
      <article className={m.saldo<0?'danger':''}><WalletCards/><span>Saldo projetado</span><strong>{money(m.saldo)}</strong><small>receber menos pagar</small></article>
      <article className={m.vencido>0?'warning':''}><CircleAlert/><span>Inadimplência</span><strong>{money(m.vencido)}</strong><small>{m.vencidas.length} conta(s) vencida(s)</small></article>
    </section>
    <section className="v4-fin-grid">
      <article className="panel"><div className="panel-title-row"><div><span className="eyebrow pink">MOVIMENTO</span><h2>Entradas x saídas registradas</h2></div><TrendingUp size={20}/></div><div className="v4-fin-bars"><span><b>Entradas</b><i style={{width:(Math.max(m.entradas,m.saidas)?m.entradas/Math.max(m.entradas,m.saidas)*100:0)+'%'}}/><strong>{money(m.entradas)}</strong></span><span><b>Saídas</b><i style={{width:(Math.max(m.entradas,m.saidas)?m.saidas/Math.max(m.entradas,m.saidas)*100:0)+'%'}}/><strong>{money(m.saidas)}</strong></span></div></article>
      <article className="panel"><span className="eyebrow pink">PROTEÇÃO DO LAB</span><h2>Integrações bancárias desativadas</h2><p>No ambiente V4 LAB, geração e sincronização de cobranças reais permanecem bloqueadas. Use apenas registros financeiros fictícios durante a homologação.</p></article>
    </section>
  </div>
}
