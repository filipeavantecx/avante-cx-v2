import { useEffect, useState } from 'react'
import { Download, RefreshCw, TrendingUp } from 'lucide-react'
import { carregarRelatorios } from '../services/api'
const money=v=>Number(v||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})
const pct=v=>`${Number(v||0).toLocaleString('pt-BR',{maximumFractionDigits:1})}%`
export default function RelatoriosPage(){
 const [periodo,setPeriodo]=useState('MES_ATUAL'),[d,setD]=useState(null),[erro,setErro]=useState(''),[loading,setLoading]=useState(false)
 async function load(){try{setLoading(true);setErro('');setD(await carregarRelatorios(periodo))}catch(e){setErro(e.message)}finally{setLoading(false)}}
 useEffect(()=>{load()},[periodo])
 const c=d?.comercial||{},f=d?.financeiro||{}
 const conv=Number(c.conversao??c.taxaConversao??0)
 const receitasRecebidas=Number(f.receitasRecebidas??f.receitaRecebida??0)
 const receitasPendentes=Number(f.receitasPendentes??f.receitaPendente??0)
 const despesasPagas=Number(f.despesasPagas??0)
 const despesasPendentes=Number(f.despesasPendentes??0)
 const saldoFluxo=Number(f.saldoFluxo??f.saldoRealizado??0)
 const valorVendido=Number(c.valorVendido??c.valorVendas??0)
 return <>
  <div className="page-heading row-between report-heading"><div><span className="eyebrow pink">INTELIGÊNCIA</span><h1>Relatórios</h1><p>Visão comercial e financeira consolidada do AVANTE CX.</p></div><div className="heading-actions"><select className="select-control" value={periodo} onChange={e=>setPeriodo(e.target.value)}><option value="MES_ATUAL">Mês atual</option><option value="ULTIMOS_30_DIAS">Últimos 30 dias</option><option value="ANO_ATUAL">Ano atual</option><option value="TUDO">Todo período</option></select><button className="btn-secondary" onClick={load}><RefreshCw size={15}/>{loading?'Atualizando':'Atualizar'}</button><button className="btn-primary" onClick={()=>window.print()}><Download size={15}/>Gerar PDF</button></div></div>
  {erro&&<div className="error-box">{erro}</div>}
  <div className="report-kpis">
   <article className="report-kpi dark"><span>Pipeline</span><strong>{money(c.valorPipeline)}</strong><small>Oportunidades abertas</small></article>
   <article className="report-kpi"><span>Vendas</span><strong>{c.vendas||0}</strong><small>{money(c.valorVendido)}</small></article>
   <article className="report-kpi pink"><span>Conversão</span><strong>{pct(conv)}</strong><small>Ganhos x finalizados</small></article>
   <article className="report-kpi"><span>A receber</span><strong>{money(receitasPendentes)}</strong><small>Em aberto no Financeiro</small></article>
   <article className="report-kpi dark"><span>Saldo do fluxo</span><strong>{money(saldoFluxo)}</strong><small>Contas bancárias + caixa físico</small></article>
  </div>
  <div className="report-grid">
   <article className="panel"><span className="eyebrow pink">COMERCIAL</span><h2>Visão comercial</h2><div className="metric-box-grid"><div><span>Clientes</span><b>{c.clientes||0}</b></div><div><span>Clientes ativos</span><b>{c.clientesAtivos||0}</b></div><div><span>Clientes inativos</span><b>{Math.max(Number(c.clientes||0)-Number(c.clientesAtivos||0),0)}</b></div><div><span>Leads no período</span><b>{c.leads||0}</b></div><div><span>Ganhos</span><b>{c.vendas||0}</b></div></div></article>
   <article className="panel"><span className="eyebrow pink">FUNIL</span><h2>Oportunidades</h2><div className="funnel-list"><div><span>Abertas</span><i><b style={{width:`${Math.min(100,Number(c.oportunidadesAbertas||0)*10)}%`}}/></i><strong>{c.oportunidadesAbertas||0}</strong></div><div><span>Ganhas</span><i><b style={{width:`${Math.min(100,Number(c.vendas||0)*10)}%`}}/></i><strong>{c.vendas||0}</strong></div><div><span>Perdidas</span><i><b style={{width:`${Math.min(100,Number(c.oportunidadesPerdidas||0)*10)}%`}}/></i><strong>{c.oportunidadesPerdidas||0}</strong></div></div></article>
   <article className="panel"><span className="eyebrow pink">FINANCEIRO</span><h2>Receitas e despesas</h2><div className="finance-bars"><div><span>Recebido</span><b>{money(receitasRecebidas)}</b><i><em style={{width:'100%'}}/></i></div><div><span>Pago</span><b>{money(despesasPagas)}</b><i><em style={{width:`${Math.min(100,(despesasPagas/Math.max(1,receitasRecebidas))*100)}%`}}/></i></div></div><div className="metric-box-grid two"><div><span>Receitas recebidas</span><b>{money(receitasRecebidas)}</b></div><div><span>Receitas pendentes</span><b>{money(receitasPendentes)}</b></div><div><span>Despesas pagas</span><b>{money(despesasPagas)}</b></div><div><span>Despesas pendentes</span><b>{money(despesasPendentes)}</b></div></div></article>
   <article className="panel executive-card"><TrendingUp size={22}/><span className="eyebrow">RESUMO EXECUTIVO</span><h2>Leitura rápida</h2><div className="simple-list"><div><span>Conversão comercial</span><b>{pct(conv)}</b></div><div><span>Valor vendido</span><b>{money(valorVendido)}</b></div><div><span>Saldo do fluxo</span><b>{money(saldoFluxo)}</b></div><div><span>Período</span><b>{d?.periodo?.label||'—'}</b></div></div></article>
  </div>
  <div className="report-footer-note">Atualizado em {d?.atualizadoEm?new Date(d.atualizadoEm).toLocaleString('pt-BR'):'—'}</div>
 </>
}
