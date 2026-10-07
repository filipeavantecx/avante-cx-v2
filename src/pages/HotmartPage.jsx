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

 const orange='#ff5a1f'
 const orangeDark='#e84d13'
 const pageBg='linear-gradient(135deg,#0d0d0f 0%,#151515 62%,#2a1308 100%)'
 const card={background:'#fff',border:'1px solid rgba(255,255,255,.08)',borderRadius:18,padding:18,boxShadow:'0 18px 40px rgba(0,0,0,.22)'}
 const labelStyle={color:'#6b7280',fontWeight:700,fontSize:12}
 const valueStyle={margin:'8px 0',color:'#111827'}
 const fieldStyle={background:'#fff',border:'1px solid #e5e7eb',borderRadius:10,padding:'10px 12px',width:'100%',color:'#111827'}
 const sectionEyebrow={color:orange,fontWeight:800,fontSize:12,letterSpacing:'.08em'}
 const primaryBtn={display:'inline-flex',alignItems:'center',justifyContent:'center',gap:8,background:`linear-gradient(135deg,${orange} 0%,${orangeDark} 100%)`,color:'#fff',border:'none',borderRadius:12,padding:'13px 18px',fontWeight:800,cursor:'pointer',boxShadow:'0 12px 26px rgba(255,90,31,.25)'}
 const secondaryBtn={display:'inline-flex',alignItems:'center',gap:8,background:'#fff',color:'#111827',border:'1px solid #e5e7eb',borderRadius:12,padding:'11px 16px',fontWeight:800,cursor:'pointer',boxShadow:'0 8px 20px rgba(0,0,0,.16)'}
 const statusDot=ok=>({width:9,height:9,borderRadius:'50%',display:'inline-block',background:ok?orange:'#9ca3af',boxShadow:ok?'0 0 0 4px rgba(255,90,31,.12)':'none'})
 const badge=s=>{
  const v=String(s||'').toUpperCase()
  if(v==='APPROVED')return {display:'inline-flex',alignItems:'center',padding:'6px 10px',borderRadius:999,fontSize:11,fontWeight:800,background:'#fff2eb',color:orangeDark}
  if(v.includes('REFUND')||v.includes('CHARGEBACK'))return {display:'inline-flex',alignItems:'center',padding:'6px 10px',borderRadius:999,fontSize:11,fontWeight:800,background:'#fff1f2',color:'#be123c'}
  return {display:'inline-flex',alignItems:'center',padding:'6px 10px',borderRadius:999,fontSize:11,fontWeight:800,background:'#f3f4f6',color:'#374151'}
 }

 return <div style={{display:'grid',gap:18,background:pageBg,minHeight:'100vh',padding:22,borderRadius:20}}>
  <div style={{display:'flex',justifyContent:'space-between',gap:16,alignItems:'center',flexWrap:'wrap'}}>
   <div>
    <span style={sectionEyebrow}>FINANCEIRO · HOTMART</span>
    <h1 style={{margin:'5px 0 6px',color:'#fff',fontSize:30}}>Hotmart</h1>
    <p style={{margin:0,color:'#cbd5e1'}}>Vendas, clientes, produtos e movimentações recebidas automaticamente pela integração.</p>
   </div>
   <button style={secondaryBtn} onClick={carregar} disabled={loading}><RefreshCw size={16}/>{loading?'Atualizando...':'Atualizar'}</button>
  </div>

  {erro&&<div className="error-box">{erro}</div>}

  <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(180px,1fr))',gap:12}}>
   <div style={card}><small style={labelStyle}>Faturamento aprovado</small><h2 style={valueStyle}>{moeda(resumo.faturamento_aprovado)}</h2><ArrowUpCircle size={20} color={orange}/></div>
   <div style={card}><small style={labelStyle}>Reembolsos / chargebacks</small><h2 style={valueStyle}>{moeda(resumo.total_estornado)}</h2><ArrowDownCircle size={20} color={orange}/></div>
   <div style={card}><small style={labelStyle}>Saldo líquido</small><h2 style={valueStyle}>{moeda(saldoLiquido)}</h2><BadgeDollarSign size={20} color={orange}/></div>
   <div style={card}><small style={labelStyle}>Compras aprovadas</small><h2 style={valueStyle}>{resumo.aprovadas||0}</h2><ShoppingBag size={20} color={orange}/></div>
   <div style={card}><small style={labelStyle}>Clientes no período</small><h2 style={valueStyle}>{clientesUnicos}</h2><UsersRound size={20} color={orange}/></div>
  </div>

  <div style={{...card,display:'grid',gap:14}}>
   <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(160px,1fr))',gap:12}}>
    <label style={{display:'grid',gap:6}}><span style={labelStyle}>Início</span><input style={fieldStyle} type="date" value={inicio} onChange={e=>setInicio(e.target.value)}/></label>
    <label style={{display:'grid',gap:6}}><span style={labelStyle}>Fim</span><input style={fieldStyle} type="date" value={fim} onChange={e=>setFim(e.target.value)}/></label>
    <label style={{display:'grid',gap:6}}><span style={labelStyle}>Status</span><select style={fieldStyle} value={filtroStatus} onChange={e=>setFiltroStatus(e.target.value)}><option>TODOS</option><option>APPROVED</option><option>REFUNDED</option><option>CHARGEBACK</option><option>CANCELED</option><option>DELAYED</option></select></label>
    <label style={{display:'grid',gap:6}}><span style={labelStyle}>Busca</span><div style={{display:'flex',alignItems:'center',gap:8,border:'1px solid #e5e7eb',borderRadius:10,padding:'0 11px',background:'#fff'}}><Search size={15} color="#6b7280"/><input style={{...fieldStyle,border:0,padding:'10px 0',outline:'none'}} value={busca} onChange={e=>setBusca(e.target.value)} placeholder="Cliente, produto ou transação"/></div></label>
   </div>
   <button style={primaryBtn} onClick={carregar} disabled={loading}>Aplicar filtros</button>
  </div>

  <div style={{display:'grid',gridTemplateColumns:'minmax(0,2fr) minmax(280px,1fr)',gap:14}}>
   <div style={{...card,overflowX:'auto'}}>
    <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:10,marginBottom:12}}>
     <div><span style={sectionEyebrow}>TRANSAÇÕES</span><h2 style={{margin:'3px 0',color:'#111827'}}>Vendas Hotmart</h2></div>
     <span style={{fontWeight:700,color:'#6b7280'}}>{vendas.length} registros</span>
    </div>
    <table style={{width:'100%',borderCollapse:'separate',borderSpacing:0,minWidth:900,overflow:'hidden',borderRadius:12}}>
     <thead><tr>{['Data','Cliente','Produto','Transação','Status','Valor','Assinatura'].map(x=><th key={x} style={{textAlign:'left',padding:'12px 9px',borderBottom:'1px solid #fed7c3',background:'#fff6f1',color:'#111827',fontSize:12}}>{x}</th>)}</tr></thead>
     <tbody>{vendas.map(v=><tr key={v.id}>
      <td style={{padding:'12px 9px',borderBottom:'1px solid #f1f1f1',color:'#374151'}}>{dataBR(v.approved_date||v.order_date||v.criado_em)}</td>
      <td style={{padding:'12px 9px',borderBottom:'1px solid #f1f1f1'}}><strong style={{color:'#111827'}}>{v.buyer_name||'—'}</strong><br/><small style={{color:'#6b7280'}}>{v.buyer_email||'—'}</small></td>
      <td style={{padding:'12px 9px',borderBottom:'1px solid #f1f1f1',color:'#374151'}}>{v.product_name||'—'}</td>
      <td style={{padding:'12px 9px',borderBottom:'1px solid #f1f1f1'}}><code style={{color:'#111827'}}>{v.transaction_id}</code></td>
      <td style={{padding:'12px 9px',borderBottom:'1px solid #f1f1f1'}}><span style={badge(v.status)}>{statusLabel(v.status)}</span></td>
      <td style={{padding:'12px 9px',borderBottom:'1px solid #f1f1f1',fontWeight:800,color:'#111827'}}>{moeda(v.valor)}</td>
      <td style={{padding:'12px 9px',borderBottom:'1px solid #f1f1f1',color:'#374151'}}>{v.subscription_status||v.plan_name||'—'}</td>
     </tr>)}
     {!vendas.length&&!loading&&<tr><td colSpan="7" style={{padding:24,textAlign:'center',color:'#6b7280'}}>Nenhuma venda encontrada para os filtros selecionados.</td></tr>}
     </tbody>
    </table>
   </div>

   <div style={{display:'grid',gap:14,alignContent:'start'}}>
    <div style={card}>
     <span style={sectionEyebrow}>INTEGRAÇÃO</span>
     <h3 style={{color:'#111827'}}>Status Hotmart</h3>
     <div style={{display:'grid',gap:11,color:'#111827'}}>
      <div style={{display:'flex',alignItems:'center',gap:9}}><span style={statusDot(status?.credenciais_api)}/><b>API:</b> {status?.credenciais_api?'Configurada':'Pendente'}</div>
      <div style={{display:'flex',alignItems:'center',gap:9}}><span style={statusDot(status?.webhook_configurado)}/><b>Webhook:</b> {status?.webhook_configurado?'Ativo':'Pendente'}</div>
      <div style={{display:'flex',alignItems:'center',gap:9}}><span style={statusDot(status?.auto_cliente)}/><b>Cliente automático:</b> {status?.auto_cliente?'Ativo':'Inativo'}</div>
      <div style={{display:'flex',alignItems:'center',gap:9}}><span style={statusDot(status?.auto_financeiro)}/><b>Financeiro automático:</b> {status?.auto_financeiro?'Ativo':'Inativo'}</div>
      <div style={{display:'flex',alignItems:'center',gap:9}}><span style={statusDot(Number(status?.eventos||0)>0)}/><b>Eventos recebidos:</b> {status?.eventos||0}</div>
     </div>
    </div>

    <div style={card}>
     <span style={sectionEyebrow}>PRODUTOS</span>
     <h3 style={{color:'#111827'}}>Desempenho no período</h3>
     <div style={{display:'grid',gap:10}}>
      {produtos.slice(0,10).map(p=><div key={p.produto} style={{display:'flex',justifyContent:'space-between',gap:10,borderBottom:'1px solid #f3f4f6',paddingBottom:9}}>
       <div><strong style={{color:'#111827'}}>{p.produto}</strong><br/><small style={{color:'#6b7280'}}>{p.vendas} transação(ões)</small></div><b style={{color:orangeDark}}>{moeda(p.valor)}</b>
      </div>)}
      {!produtos.length&&<span style={{color:'#6b7280'}}>Sem produtos no período.</span>}
     </div>
    </div>

    <div style={{...card,borderLeft:`4px solid ${orange}`}}>
     <span style={sectionEyebrow}>AUTOMAÇÃO</span>
     <div style={{display:'flex',gap:9,alignItems:'center',color:'#111827',marginTop:8}}><Activity size={18} color={orange}/><strong>Sincronização ativa</strong></div>
     <p style={{color:'#6b7280',marginBottom:0}}>Compras aprovadas entram no AVANTE e o financeiro é atualizado automaticamente pelo processamento da Hotmart.</p>
    </div>
   </div>
  </div>
 </div>
}
