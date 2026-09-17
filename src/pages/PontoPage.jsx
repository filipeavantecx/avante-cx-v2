import { useEffect, useMemo, useState } from 'react'
import { Clock3, Coffee, LogIn, LogOut, Settings2, Wrench, CalendarDays } from 'lucide-react'
import Avatar, { getPhotoSource } from '../components/Avatar'
import { listarFuncionariosPonto, carregarPontoHoje, baterPonto, carregarEspelhoPonto, salvarConfigPonto, ajustarPonto } from '../services/pontoApi'

const hoje=()=>new Date().toISOString().slice(0,10)
const mesAtual=()=>new Date().toISOString().slice(0,7)
const box={background:'#fff',border:'1px solid #ebe5e7',borderRadius:18,padding:20,boxShadow:'0 8px 24px rgba(25,15,18,.04)'}
const btn={border:0,borderRadius:12,padding:'12px 16px',fontWeight:800,cursor:'pointer',display:'inline-flex',alignItems:'center',gap:8}
const tipos={ENTRADA:'Entrada',INICIO_INTERVALO:'Início do intervalo',FIM_INTERVALO:'Fim do intervalo',SAIDA:'Saída'}

function minTxt(v){
 const n=Number(v||0),s=n<0?'-':'',a=Math.abs(n),h=Math.floor(a/60),m=a%60
 return `${s}${h}h ${String(m).padStart(2,'0')}min`
}
function hora(v){try{return new Date(v).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})}catch{return '—'}}
function dataBR(v){const s=String(v||'').slice(0,10);if(!/^\d{4}-\d{2}-\d{2}$/.test(s))return s||'—';const[a,m,d]=s.split('-');return `${d}/${m}/${a}`}

export default function PontoPage(){
 const [funcionarios,setFuncionarios]=useState([]),[funcionarioId,setFuncionarioId]=useState(''),[hojeData,setHojeData]=useState(null),[espelho,setEspelho]=useState(null)
 const [mes,setMes]=useState(mesAtual()),[erro,setErro]=useState(''),[sucesso,setSucesso]=useState(''),[loading,setLoading]=useState(false)
 const [config,setConfig]=useState({minutos_jornada_dia:480,minutos_intervalo:60,tolerancia_minutos:10,hora_entrada:'08:00',hora_saida:'18:00',ativo:true})
 const [ajuste,setAjuste]=useState({tipo:'ENTRADA',data:hoje(),hora:'08:00',observacao:''})
 const funcionario=useMemo(()=>funcionarios.find(f=>String(f.funcionario_id||f.id)===String(funcionarioId)),[funcionarios,funcionarioId])

 useEffect(()=>{listarFuncionariosPonto().then(r=>{const a=r.funcionarios||[];setFuncionarios(a);if(a[0])setFuncionarioId(a[0].funcionario_id||a[0].id)}).catch(e=>setErro(e.message))},[])
 useEffect(()=>{if(funcionarioId)carregarTudo()},[funcionarioId,mes])

 async function carregarTudo(){
  setLoading(true);setErro('')
  try{
   const [h,e]=await Promise.all([carregarPontoHoje(funcionarioId),carregarEspelhoPonto(funcionarioId,mes)])
   setHojeData(h);setEspelho(e);setConfig({
    minutos_jornada_dia:Number(h.config?.minutos_jornada_dia||480),minutos_intervalo:Number(h.config?.minutos_intervalo||60),tolerancia_minutos:Number(h.config?.tolerancia_minutos||10),
    hora_entrada:String(h.config?.hora_entrada||'08:00').slice(0,5),hora_saida:String(h.config?.hora_saida||'18:00').slice(0,5),ativo:h.config?.ativo!==false
   })
  }catch(e){setErro(e.message)}finally{setLoading(false)}
 }

 async function marcar(tipo){
  setLoading(true);setErro('');setSucesso('')
  try{const r=await baterPonto(funcionarioId,tipo);setSucesso(r.mensagem||'Ponto registrado.');await carregarTudo()}catch(e){setErro(e?.data?.erro||e.message)}finally{setLoading(false)}
 }

 async function salvarConfig(){
  setLoading(true);setErro('');setSucesso('')
  try{await salvarConfigPonto(funcionarioId,config);setSucesso('Jornada do funcionário atualizada.');await carregarTudo()}catch(e){setErro(e.message)}finally{setLoading(false)}
 }

 async function salvarAjuste(){
  setLoading(true);setErro('');setSucesso('')
  try{await ajustarPonto({...ajuste,funcionario_id:funcionarioId});setSucesso('Ajuste registrado com justificativa.');setAjuste(v=>({...v,observacao:''}));await carregarTudo()}catch(e){setErro(e?.data?.erro||e.message)}finally{setLoading(false)}
 }

 const prox=hojeData?.proximo_tipo
 const icone={ENTRADA:LogIn,INICIO_INTERVALO:Coffee,FIM_INTERVALO:Coffee,SAIDA:LogOut}[prox]||Clock3
 const Icone=icone

 return <div style={{display:'grid',gap:22}}>
  <div className="page-heading row-between"><div><span className="eyebrow">EQUIPE • PONTO</span><h1>Ponto AVANTE</h1><p>Controle de jornada, marcações, ajustes e banco de horas da equipe.</p></div><div style={{minWidth:300}}><select className="search-input" value={funcionarioId} onChange={e=>setFuncionarioId(e.target.value)}>{funcionarios.map(f=><option key={f.funcionario_id||f.id} value={f.funcionario_id||f.id}>{f.nome_completo}</option>)}</select></div></div>
  {erro&&<div className="error-box">{erro}</div>}{sucesso&&<div style={{...box,borderColor:'#b9dfc8',color:'#18794e'}}>{sucesso}</div>}

  {funcionario&&<div style={{...box,display:'flex',alignItems:'center',gap:16}}><Avatar name={funcionario.nome_completo} src={getPhotoSource(funcionario)} size="lg"/><div><strong style={{fontSize:20}}>{funcionario.nome_completo}</strong><div style={{color:'#786b70',marginTop:4}}>{funcionario.cargo||'Sem cargo'} {funcionario.setor?`• ${funcionario.setor}`:''}</div></div></div>}

  <div style={{display:'grid',gridTemplateColumns:'repeat(3,minmax(0,1fr))',gap:16}}>
   <article style={box}><span style={{color:'#85747b',fontSize:13}}>TRABALHADO HOJE</span><strong style={{display:'block',fontSize:30,marginTop:8}}>{minTxt(hojeData?.minutos_trabalhados)}</strong></article>
   <article style={box}><span style={{color:'#85747b',fontSize:13}}>JORNADA PREVISTA</span><strong style={{display:'block',fontSize:30,marginTop:8}}>{minTxt(config.minutos_jornada_dia)}</strong></article>
   <article style={box}><span style={{color:'#85747b',fontSize:13}}>SALDO DE HOJE</span><strong style={{display:'block',fontSize:30,marginTop:8}}>{minTxt(hojeData?.saldo_minutos)}</strong></article>
  </div>

  <div style={{display:'grid',gridTemplateColumns:'1.2fr .8fr',gap:20,alignItems:'start'}}>
   <section style={box}>
    <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:12}}><div><span className="eyebrow">HOJE</span><h2 style={{margin:'7px 0 0'}}>Registrar ponto</h2></div>{prox?<button disabled={loading} onClick={()=>marcar(prox)} style={{...btn,background:'#191315',color:'#fff'}}><Icone size={18}/>{tipos[prox]}</button>:<span className="status-pill">Jornada encerrada</span>}</div>
    <div style={{display:'grid',gap:10,marginTop:18}}>{(hojeData?.registros||[]).length?(hojeData.registros||[]).map(r=><div key={r.id} style={{display:'flex',justifyContent:'space-between',padding:'12px 14px',border:'1px solid #eee7e9',borderRadius:12}}><span><b>{tipos[r.tipo]||r.tipo}</b>{r.ajustado&&<small style={{marginLeft:8,color:'#9b6f7d'}}>• ajustado</small>}</span><strong>{hora(r.registrado_em)}</strong></div>):<div style={{color:'#85747b',padding:'16px 0'}}>Nenhuma marcação realizada hoje.</div>}</div>
   </section>

   <section style={box}>
    <div style={{display:'flex',gap:8,alignItems:'center'}}><Settings2 size={18}/><h2 style={{margin:0}}>Jornada</h2></div>
    <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12,marginTop:16}}>
     <label>Entrada<input type="time" value={config.hora_entrada||''} onChange={e=>setConfig({...config,hora_entrada:e.target.value})}/></label>
     <label>Saída<input type="time" value={config.hora_saida||''} onChange={e=>setConfig({...config,hora_saida:e.target.value})}/></label>
     <label>Horas/dia<input type="number" min="1" max="16" step="0.5" value={(config.minutos_jornada_dia/60)||8} onChange={e=>setConfig({...config,minutos_jornada_dia:Math.round(Number(e.target.value||0)*60)})}/></label>
     <label>Intervalo (min)<input type="number" min="0" max="240" value={config.minutos_intervalo||0} onChange={e=>setConfig({...config,minutos_intervalo:Number(e.target.value)})}/></label>
     <label style={{gridColumn:'1/-1'}}>Tolerância (min)<input type="number" min="0" max="120" value={config.tolerancia_minutos||0} onChange={e=>setConfig({...config,tolerancia_minutos:Number(e.target.value)})}/></label>
    </div>
    <button disabled={loading} onClick={salvarConfig} style={{...btn,background:'#f3edef',marginTop:14}}>Salvar jornada</button>
   </section>
  </div>

  <section style={box}>
   <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:16,flexWrap:'wrap'}}><div style={{display:'flex',gap:8,alignItems:'center'}}><CalendarDays size={18}/><div><span className="eyebrow">ESPELHO DE PONTO</span><h2 style={{margin:'6px 0 0'}}>Resumo mensal</h2></div></div><input type="month" value={mes} onChange={e=>setMes(e.target.value)}/></div>
   <div style={{display:'grid',gridTemplateColumns:'repeat(2,minmax(0,1fr))',gap:12,margin:'16px 0'}}><div style={{padding:14,borderRadius:12,background:'#f8f5f6'}}>Total trabalhado <strong style={{display:'block',fontSize:22}}>{minTxt(espelho?.totais?.minutos_trabalhados)}</strong></div><div style={{padding:14,borderRadius:12,background:'#f8f5f6'}}>Banco de horas <strong style={{display:'block',fontSize:22}}>{minTxt(espelho?.totais?.saldo_minutos)}</strong></div></div>
   <div className="data-table"><div className="table-row table-head"><span>Data</span><span>Marcações</span><span>Trabalhado</span><span>Saldo</span><span>Status</span></div>{(espelho?.dias||[]).map(d=><div className="table-row" key={d.data}><span><b>{dataBR(d.data)}</b></span><span>{d.registros.map(r=>`${tipos[r.tipo]||r.tipo} ${hora(r.registrado_em)}`).join(' • ')}</span><span>{minTxt(d.minutos_trabalhados)}</span><span>{minTxt(d.saldo_minutos)}</span><span><em className="status-pill">{d.saldo_minutos>=0?'OK':'DÉBITO'}</em></span></div>)}</div>
  </section>

  <section style={box}>
   <div style={{display:'flex',gap:8,alignItems:'center'}}><Wrench size={18}/><div><span className="eyebrow">AJUSTE MANUAL</span><h2 style={{margin:'6px 0 0'}}>Corrigir marcação</h2></div></div>
   <div className="form-grid" style={{marginTop:16}}><label>Tipo<select value={ajuste.tipo} onChange={e=>setAjuste({...ajuste,tipo:e.target.value})}>{Object.entries(tipos).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label><label>Data<input type="date" value={ajuste.data} onChange={e=>setAjuste({...ajuste,data:e.target.value})}/></label><label>Hora<input type="time" value={ajuste.hora} onChange={e=>setAjuste({...ajuste,hora:e.target.value})}/></label><label className="form-span-2">Justificativa<textarea rows="2" placeholder="Ex.: Funcionário esqueceu de registrar a saída" value={ajuste.observacao} onChange={e=>setAjuste({...ajuste,observacao:e.target.value})}/></label></div>
   <button disabled={loading||!ajuste.observacao.trim()} onClick={salvarAjuste} style={{...btn,background:'#191315',color:'#fff',marginTop:12}}>Registrar ajuste</button>
  </section>
 </div>
}
