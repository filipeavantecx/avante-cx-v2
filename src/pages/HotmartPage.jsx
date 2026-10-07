import { useEffect, useMemo, useState } from 'react'
import { Activity, ArrowDownCircle, ArrowUpCircle, BadgeDollarSign, RefreshCw, Search, ShoppingBag, UsersRound } from 'lucide-react'
import { apiFetch } from '../services/api'

const hoje=()=>new Date().toISOString().slice(0,10)
const inicioMes=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-01`}
const moeda=v=>Number(v||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})
const dataBR=v=>{if(!v)return '—';const d=new Date(v);return Number.isNaN(d.getTime())?'—':d.toLocaleString('pt-BR')}
const statusLabel=s=>String(s||'—').toUpperCase()

export default function HotmartPage(){
 const [vendas,setVendas]=useState([])
 const [resumo,setResumo]=useState({})
 const [status,setStatus]=useState(null)
 const [loading,setLoading]=useState(true)
 const [erro,setErro]=useState('')
 const [inicio,setInicio]=useState(inicioMes())
 const [fim,setFim]=useState(hoje())
 const [filtroStatus,setFiltroStatus]=useState('TODOS')
 const [busca,setBusca]=useState('')

 async function carregar(){
  setLoading(true);setErro('')
  try{
   const params=new URLSearchParams()
   if(inicio)params.set('inicio',inicio)
   if(fim)params.set('fim',fim)
   if(filtroStatus!=='TODOS')params.set('status',filtroStatus)
   if(busca.trim())params.set('q',busca.trim())
   const [rv,rs]=await Promise.all([
    apiFetch('/integracoes/hotmart/vendas?'+params.toString()),
    apiFetch('/integracoes/hotmart/status')
   ])
   setVendas(Array.isArray(rv?.vendas)?rv.vendas:[])
   setResumo(rv?.resumo||{})
   setStatus(rs||null)
  }catch(e){setErro(e?.message||'Não foi possível carregar os dados da Hotmart.')}
  finally{setLoading(false)}
 }
 useEffect(()=>{carregar()},[])

 const produtos=useMemo(()=>{
  const m=new Map()
  vendas.forEach(v=>{
   const k=v.product_name||'Produto sem nome'
   const atual=m.get(k)||{produto:k,vendas:0,valor:0}
   atual.vendas+=1
   if(String(v.status||'').toUpperCase()==='APPROVED')atual.valor+=Number(v.valor||0)
   m.set(k,atual)
  })
  return Array.from(m.values()).sort((a,b)=>b.valor-a.valor)
 },[vendas])

 const clientesUnicos=useMemo(()=>new Set(vendas.map(v=>String(v.buyer_email||'').toLowerCase()).filter(Boolean)).size,[vendas])
 const saldoLiquido=Number(resumo.faturamento_aprovado||0)-Number(resumo.total_estornado||0)

 const card={background:'#fff',border:'1px solid #ece5ea',borderRadius:18,padding:18,boxShadow:'0 8px 24px rgba(34,24,30,.06)'}
 const badge=s=>({
  display:'inline-flex',alignItems:'center',padding:'5px 9px',borderRadius:999,fontSize:11,fontWeight:800,
  background:String(s).toUpperCase()==='APPROVED'?'#e8f7ee':String(s).toUpperCase().includes('REFUND')||String(s).toUpperCase().includes('CHARGEBACK')?'#fff0f0':'#f4f1f3',
  color:String(s).toUpperCase()==='APPROVED'?'#157a43':String(s).toUpperCase().includes('REFUND')||String(s).toUpperCase().includes('CHARGEBACK')?'#b42318':'#5d5158'
 })

 return <div style={{display:'grid',gap:18}}>
  <div style={{display:'flex',justifyContent:'space-between',gap:16,alignItems:'center',flexWrap:'wrap'}}>
   <div>
    <span className="eyebrow pink">FINANCEIRO · HOTMART</span>
    <h1 style={{margin:'4px 0 6px'}}>Hotmart</h1>
    <p className="muted" style={{margin:0}}>Vendas, clientes, produtos e movimentações recebidas automaticamente pela integração.</p>
   </div>
   <button className="btn-secondary" onClick={carregar} disabled={loading}><RefreshCw size={16}/>{loading?'Atualizando...':'Atualizar'}</button>
  </div>

  {erro&&<div className="error-box">{erro}</div>}

  <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(180px,1fr))',gap:12}}>
   <div style={card}><small>Faturamento aprovado</small><h2 style={{margin:'8px 0'}}>{moeda(resumo.faturamento_aprovado)}</h2><ArrowUpCircle size={19}/></div>
   <div style={card}><small>Reembolsos / chargebacks</small><h2 style={{margin:'8px 0'}}>{moeda(resumo.total_estornado)}</h2><ArrowDownCircle size={19}/></div>
   <div style={card}><small>Saldo líquido</small><h2 style={{margin:'8px 0'}}>{moeda(saldoLiquido)}</h2><BadgeDollarSign size={19}/></div>
   <div style={card}><small>Compras aprovadas</small><h2 style={{margin:'8px 0'}}>{resumo.aprovadas||0}</h2><ShoppingBag size={19}/></div>
   <div style={card}><small>Clientes no período</small><h2 style={{margin:'8px 0'}}>{clientesUnicos}</h2><UsersRound size={19}/></div>
  </div>

  <div style={{...card,display:'grid',gap:12}}>
   <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(150px,1fr))',gap:10}}>
    <label><span>Início</span><input type="date" value={inicio} onChange={e=>setInicio(e.target.value)}/></label>
    <label><span>Fim</span><input type="date" value={fim} onChange={e=>setFim(e.target.value)}/></label>
    <label><span>Status</span><select value={filtroStatus} onChange={e=>setFiltroStatus(e.target.value)}><option>TODOS</option><option>APPROVED</option><option>REFUNDED</option><option>CHARGEBACK</option><option>CANCELED</option><option>DELAYED</option></select></label>
    <label><span>Busca</span><div style={{display:'flex',alignItems:'center',gap:6}}><Search size={15}/><input value={busca} onChange={e=>setBusca(e.target.value)} placeholder="Cliente, produto ou transação"/></div></label>
   </div>
   <button className="btn-primary" onClick={carregar} disabled={loading}>Aplicar filtros</button>
  </div>

  <div style={{display:'grid',gridTemplateColumns:'minmax(0,2fr) minmax(280px,1fr)',gap:14}}>
   <div style={{...card,overflowX:'auto'}}>
    <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:10,marginBottom:12}}>
     <div><span className="eyebrow pink">TRANSAÇÕES</span><h2 style={{margin:'3px 0'}}>Vendas Hotmart</h2></div>
     <span>{vendas.length} registros</span>
    </div>
    <table style={{width:'100%',borderCollapse:'collapse',minWidth:900}}>
     <thead><tr>{['Data','Cliente','Produto','Transação','Status','Valor','Assinatura'].map(x=><th key={x} style={{textAlign:'left',padding:'10px 8px',borderBottom:'1px solid #eee'}}>{x}</th>)}</tr></thead>
     <tbody>{vendas.map(v=><tr key={v.id}>
      <td style={{padding:'10px 8px',borderBottom:'1px solid #f2edf0'}}>{dataBR(v.approved_date||v.order_date||v.criado_em)}</td>
      <td style={{padding:'10px 8px',borderBottom:'1px solid #f2edf0'}}><strong>{v.buyer_name||'—'}</strong><br/><small>{v.buyer_email||'—'}</small></td>
      <td style={{padding:'10px 8px',borderBottom:'1px solid #f2edf0'}}>{v.product_name||'—'}</td>
      <td style={{padding:'10px 8px',borderBottom:'1px solid #f2edf0'}}><code>{v.transaction_id}</code></td>
      <td style={{padding:'10px 8px',borderBottom:'1px solid #f2edf0'}}><span style={badge(v.status)}>{statusLabel(v.status)}</span></td>
      <td style={{padding:'10px 8px',borderBottom:'1px solid #f2edf0',fontWeight:800}}>{moeda(v.valor)}</td>
      <td style={{padding:'10px 8px',borderBottom:'1px solid #f2edf0'}}>{v.subscription_status||v.plan_name||'—'}</td>
     </tr>)}
     {!vendas.length&&!loading&&<tr><td colSpan="7" style={{padding:24,textAlign:'center'}} className="muted">Nenhuma venda encontrada para os filtros selecionados.</td></tr>}
     </tbody>
    </table>
   </div>

   <div style={{display:'grid',gap:14,alignContent:'start'}}>
    <div style={card}>
     <span className="eyebrow pink">INTEGRAÇÃO</span>
     <h3>Status Hotmart</h3>
     <div style={{display:'grid',gap:8}}>
      <div><b>API:</b> {status?.credenciais_api?'Configurada':'Pendente'}</div>
      <div><b>Webhook:</b> {status?.webhook_configurado?'Ativo':'Pendente'}</div>
      <div><b>Cliente automático:</b> {status?.auto_cliente?'Ativo':'Inativo'}</div>
      <div><b>Financeiro automático:</b> {status?.auto_financeiro?'Ativo':'Inativo'}</div>
      <div><b>Eventos recebidos:</b> {status?.eventos||0}</div>
     </div>
    </div>
    <div style={card}>
     <span className="eyebrow pink">PRODUTOS</span>
     <h3>Desempenho no período</h3>
     <div style={{display:'grid',gap:10}}>
      {produtos.slice(0,10).map(p=><div key={p.produto} style={{display:'flex',justifyContent:'space-between',gap:10,borderBottom:'1px solid #f2edf0',paddingBottom:8}}>
       <div><strong>{p.produto}</strong><br/><small>{p.vendas} transação(ões)</small></div><b>{moeda(p.valor)}</b>
      </div>)}
      {!produtos.length&&<span className="muted">Sem produtos no período.</span>}
     </div>
    </div>
    <div style={card}>
     <span className="eyebrow pink">AUTOMAÇÃO</span>
     <div style={{display:'flex',gap:9,alignItems:'center'}}><Activity size={18}/><strong>Sincronização ativa</strong></div>
     <p className="muted">Compras aprovadas entram no AVANTE e o financeiro é atualizado automaticamente pelo processamento da Hotmart.</p>
    </div>
   </div>
  </div>
 </div>
}
