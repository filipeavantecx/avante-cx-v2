import { useEffect, useMemo, useRef, useState } from 'react'
import { Clock3, Coffee, LogIn, LogOut, Settings2, Wrench, CalendarDays, CalendarClock, Save, Printer, FileDown } from 'lucide-react'
import Avatar, { getPhotoSource } from '../components/Avatar'
import { imprimirRelatorioPonto, gerarPdfRelatorioPonto } from '../utils/pontoRelatorio'
import { useAuth } from '../context/AuthContext'
import { listarFuncionariosPonto, carregarPontoHoje, baterPonto, carregarEspelhoPonto, salvarConfigPonto, ajustarPonto, carregarEscalaPonto, salvarEscalaPonto } from '../services/pontoApi'

const hoje=()=>new Date().toISOString().slice(0,10)
const mesAtual=()=>new Date().toISOString().slice(0,7)
function limitesMes(mes){
 const [ano,numero]=mes.split('-').map(Number)
 const ultimo=new Date(Date.UTC(ano,numero,0)).getUTCDate()
 return {inicio:mes+'-01',fim:mes+'-'+String(ultimo).padStart(2,'0')}
}
function mesesDoPeriodo(inicio,fim){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(inicio)||!/^\d{4}-\d{2}-\d{2}$/.test(fim)||inicio>fim)return []
 const primeiro=inicio.slice(0,7),ultimo=fim.slice(0,7),meses=[]
 let [ano,mes]=primeiro.split('-').map(Number)
 while(ano+'-'+String(mes).padStart(2,'0')<=ultimo&&meses.length<=12){
  meses.push(ano+'-'+String(mes).padStart(2,'0'))
  if(++mes>12){ano++;mes=1}
 }
 return meses.length<=12?meses:[]
}
function resumirPeriodo(espelhos,inicio,fim){
 const dias=espelhos.flatMap(e=>e.dias||[]).filter(d=>d.data>=inicio&&d.data<=fim).sort((a,b)=>a.data.localeCompare(b.data))
 const validos=dias.filter(d=>d.data<=hoje())
 const totais=validos.reduce((a,d)=>({
  minutos_previstos:a.minutos_previstos+Number(d.minutos_previstos||0),
  minutos_trabalhados:a.minutos_trabalhados+Number(d.minutos_trabalhados||0),
  saldo_minutos:a.saldo_minutos+Number(d.saldo_minutos||0),
  faltas:a.faltas+(d.status==='FALTA'?1:0)
 }),{minutos_previstos:0,minutos_trabalhados:0,saldo_minutos:0,faltas:0})
 return {dias,totais}
}
const box={background:'#fff',border:'1px solid #ebe5e7',borderRadius:18,padding:20,boxShadow:'0 8px 24px rgba(25,15,18,.04)'}
const btn={border:0,borderRadius:12,padding:'12px 16px',fontWeight:800,cursor:'pointer',display:'inline-flex',alignItems:'center',gap:8}
const tipos={ENTRADA:'Entrada',INICIO_INTERVALO:'Início do intervalo',FIM_INTERVALO:'Fim do intervalo',SAIDA:'Saída'}
const diasNomes=['Domingo','Segunda-feira','Terça-feira','Quarta-feira','Quinta-feira','Sexta-feira','Sábado']

function minTxt(v){const n=Number(v||0),s=n<0?'-':'',a=Math.abs(n),h=Math.floor(a/60),m=a%60;return `${s}${h}h ${String(m).padStart(2,'0')}min`}
function hora(v){try{return new Date(v).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})}catch{return '—'}}
function dataBR(v){const s=String(v||'').slice(0,10);if(!/^\d{4}-\d{2}-\d{2}$/.test(s))return s||'—';const[a,m,d]=s.split('-');return `${d}/${m}/${a}`}
function h5(v){return String(v||'').slice(0,5)}

export default function PontoPage(){
 const { user } = useAuth()
 const consultaAtual=useRef(0)
 const isAdmin = ['ADMINISTRADOR','GESTOR'].includes(String(user?.perfil || '').trim().toUpperCase())
 const [funcionarios,setFuncionarios]=useState([]),[funcionarioId,setFuncionarioId]=useState(''),[hojeData,setHojeData]=useState(null),[espelho,setEspelho]=useState(null),[escala,setEscala]=useState([])
 const [mes,setMes]=useState(mesAtual())
 const [dataInicio,setDataInicio]=useState(()=>limitesMes(mesAtual()).inicio)
 const [dataFim,setDataFim]=useState(()=>limitesMes(mesAtual()).fim)
 const periodoValido=mesesDoPeriodo(dataInicio,dataFim).length>0
 const periodoChave=String(funcionarioId)+'|'+dataInicio+'|'+dataFim
 const [relatorioChave,setRelatorioChave]=useState(''),[exportando,setExportando]=useState(false),[erro,setErro]=useState(''),[sucesso,setSucesso]=useState(''),[loading,setLoading]=useState(false)
 const [config,setConfig]=useState({minutos_jornada_dia:480,minutos_intervalo:60,tolerancia_minutos:10,hora_entrada:'08:00',hora_saida:'18:00',ativo:true})
 const [ajuste,setAjuste]=useState({tipo:'ENTRADA',data:hoje(),hora:'08:00',observacao:''})
 const funcionario=useMemo(()=>funcionarios.find(f=>String(f.funcionario_id||f.id)===String(funcionarioId)),[funcionarios,funcionarioId])

 useEffect(()=>{listarFuncionariosPonto().then(r=>{const a=r.funcionarios||[];setFuncionarios(a);if(a[0])setFuncionarioId(a[0].funcionario_id||a[0].id)}).catch(e=>setErro(e.message))},[])
 useEffect(()=>{
  const versao=++consultaAtual.current
  if(funcionarioId&&periodoValido)carregarTudo(versao)
  else {setEspelho(null);setRelatorioChave('');setLoading(false)}
 },[funcionarioId,dataInicio,dataFim])
 function mudarMes(mesEscolhido){
  if(!mesEscolhido)return
  const datas=limitesMes(mesEscolhido)
  setMes(mesEscolhido);setDataInicio(datas.inicio);setDataFim(datas.fim)
 }

 async function carregarTudo(versao=consultaAtual.current){
  setLoading(true);setErro('');setRelatorioChave('')
  try{
   const meses=mesesDoPeriodo(dataInicio,dataFim)
   if(!meses.length)throw new Error('Informe datas válidas em ordem cronológica (máximo de 12 meses).')
   const [h,espelhos,s]=await Promise.all([carregarPontoHoje(funcionarioId),Promise.all(meses.map(m=>carregarEspelhoPonto(funcionarioId,m))),carregarEscalaPonto(funcionarioId)])
   if(versao!==consultaAtual.current)return
   const e=resumirPeriodo(espelhos,dataInicio,dataFim)
   setHojeData(h);setEspelho(e);setRelatorioChave(periodoChave);setEscala((s.escala||[]).map(x=>({...x,tipo_jornada:x.tipo_jornada||((x.inicio_intervalo&&x.fim_intervalo)?'DOIS_TURNOS':'UM_TURNO'),hora_entrada:h5(x.hora_entrada),inicio_intervalo:h5(x.inicio_intervalo),fim_intervalo:h5(x.fim_intervalo),hora_saida:h5(x.hora_saida)})))
   setConfig({minutos_jornada_dia:Number(h.config?.minutos_jornada_dia||480),minutos_intervalo:Number(h.config?.minutos_intervalo||60),tolerancia_minutos:Number(h.config?.tolerancia_minutos||10),hora_entrada:h5(h.config?.hora_entrada||'08:00'),hora_saida:h5(h.config?.hora_saida||'18:00'),ativo:h.config?.ativo!==false})
  }catch(e){if(versao===consultaAtual.current)setErro(e.message)}finally{if(versao===consultaAtual.current)setLoading(false)}
 }

 async function marcar(tipo){setLoading(true);setErro('');setSucesso('');try{const r=await baterPonto(funcionarioId,tipo);setSucesso(r.mensagem||'Ponto registrado.');await carregarTudo()}catch(e){setErro(e?.data?.erro||e.message)}finally{setLoading(false)}}
 async function salvarConfig(){setLoading(true);setErro('');setSucesso('');try{await salvarConfigPonto(funcionarioId,config);setSucesso('Configuração geral atualizada.');await carregarTudo()}catch(e){setErro(e.message)}finally{setLoading(false)}}
 async function salvarAjuste(){setLoading(true);setErro('');setSucesso('');try{await ajustarPonto({...ajuste,funcionario_id:funcionarioId});setSucesso('Ajuste registrado com justificativa.');setAjuste(v=>({...v,observacao:''}));await carregarTudo()}catch(e){setErro(e?.data?.erro||e.message)}finally{setLoading(false)}}
 async function salvarEscala(){setLoading(true);setErro('');setSucesso('');try{await salvarEscalaPonto(funcionarioId,escala);setSucesso('Escala semanal atualizada.');await carregarTudo()}catch(e){setErro(e?.data?.erro||e.message)}finally{setLoading(false)}}
 async function exportarPonto(formato){
  setErro('')
  if(!funcionario || !espelho || !periodoValido || relatorioChave !== periodoChave || loading || exportando){
   setErro('Aguarde o relatório do colaborador e mês selecionados carregar por completo.')
   return
  }
  setExportando(true)
  try{
   const periodo=dataBR(dataInicio)+' a '+dataBR(dataFim)
   if(formato==='pdf') await gerarPdfRelatorioPonto(funcionario,dataInicio.slice(0,7),espelho,periodo,dataInicio+'_'+dataFim)
   else imprimirRelatorioPonto(funcionario,dataInicio.slice(0,7),espelho,periodo)
  }catch(e){setErro(e.message || 'Não foi possível gerar o relatório.')}
  finally{setExportando(false)}
 }
 function mudarEscala(i,campo,valor){setEscala(prev=>prev.map((d,idx)=>{if(idx!==i)return d;const novo={...d,[campo]:valor};if(campo==='tipo_jornada'&&valor==='UM_TURNO'){novo.inicio_intervalo='';novo.fim_intervalo=''}return novo}))}
 function copiarSegunda(){const base=escala.find(d=>Number(d.dia_semana)===1);if(!base)return;setEscala(prev=>prev.map(d=>Number(d.dia_semana)>=1&&Number(d.dia_semana)<=5?{...d,trabalha:base.trabalha,tipo_jornada:base.tipo_jornada,hora_entrada:base.hora_entrada,inicio_intervalo:base.inicio_intervalo,fim_intervalo:base.fim_intervalo,hora_saida:base.hora_saida}:d))}

 const prox=hojeData?.proximo_tipo
 const Icone={ENTRADA:LogIn,INICIO_INTERVALO:Coffee,FIM_INTERVALO:Coffee,SAIDA:LogOut}[prox]||Clock3
 const previstoHoje=hojeData?.escala_hoje?.minutos_previstos??config.minutos_jornada_dia

 return <div style={{display:'grid',gap:22}}>
  <div className="page-heading row-between"><div><span className="eyebrow">{isAdmin?'EQUIPE • PONTO':'MEU PONTO'}</span><h1>Ponto AVANTE • Histórico</h1><p>{isAdmin?'Controle de jornada, escala semanal, marcações, ajustes e banco de horas.':'Registre seu ponto e acompanhe suas marcações e seu resumo mensal.'}</p></div>{isAdmin&&<div style={{minWidth:300}}><select className="search-input" value={funcionarioId} onChange={e=>setFuncionarioId(e.target.value)}>{funcionarios.map(f=><option key={f.funcionario_id||f.id} value={f.funcionario_id||f.id}>{f.nome_completo}</option>)}</select></div>}</div>
  {erro&&<div className="error-box">{erro}</div>}{sucesso&&<div style={{...box,borderColor:'#b9dfc8',color:'#18794e'}}>{sucesso}</div>}
  {funcionario&&<div style={{...box,display:'flex',alignItems:'center',gap:16}}><Avatar name={funcionario.nome_completo} src={getPhotoSource(funcionario)} size="lg"/><div><strong style={{fontSize:20}}>{funcionario.nome_completo}</strong><div style={{color:'#786b70',marginTop:4}}>{funcionario.cargo||'Sem cargo'} {funcionario.setor?`• ${funcionario.setor}`:''}</div></div></div>}

  <div style={{display:'grid',gridTemplateColumns:'repeat(3,minmax(0,1fr))',gap:16}}>
   <article style={box}><span style={{color:'#85747b',fontSize:13}}>TRABALHADO HOJE</span><strong style={{display:'block',fontSize:30,marginTop:8}}>{minTxt(hojeData?.minutos_trabalhados)}</strong></article>
   <article style={box}><span style={{color:'#85747b',fontSize:13}}>PREVISTO HOJE</span><strong style={{display:'block',fontSize:30,marginTop:8}}>{minTxt(previstoHoje)}</strong><small>{hojeData?.escala_hoje?.trabalha===false?'Folga programada':'Conforme escala'}</small></article>
   <article style={box}><span style={{color:'#85747b',fontSize:13}}>SALDO DE HOJE</span><strong style={{display:'block',fontSize:30,marginTop:8}}>{minTxt(hojeData?.saldo_minutos)}</strong></article>
  </div>

  <div style={{display:'grid',gridTemplateColumns:isAdmin?'1.2fr .8fr':'1fr',gap:20,alignItems:'start'}}>
   <section style={box}><div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:12}}><div><span className="eyebrow">HOJE</span><h2 style={{margin:'7px 0 0'}}>Registrar ponto</h2></div>{!isAdmin&&prox?<button disabled={loading} onClick={()=>marcar(prox)} style={{...btn,background:'#191315',color:'#fff'}}><Icone size={18}/>{tipos[prox]}</button>:<span className="status-pill">{isAdmin?'Consulta e ajustes pela gestão':'Jornada encerrada'}</span>}</div><div style={{display:'grid',gap:10,marginTop:18}}>{(hojeData?.registros||[]).length?(hojeData.registros||[]).map(r=><div key={r.id} style={{display:'flex',justifyContent:'space-between',padding:'12px 14px',border:'1px solid #eee7e9',borderRadius:12}}><span><b>{tipos[r.tipo]||r.tipo}</b>{r.ajustado&&<small style={{marginLeft:8,color:'#9b6f7d'}}>• ajustado</small>}</span><strong>{hora(r.registrado_em)}</strong></div>):<div style={{color:'#85747b',padding:'16px 0'}}>Nenhuma marcação realizada hoje.</div>}</div></section>
   {isAdmin&&<section style={box}><div style={{display:'flex',gap:8,alignItems:'center'}}><Settings2 size={18}/><h2 style={{margin:0}}>Regras gerais</h2></div><div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12,marginTop:16}}><label>Carga padrão (h)<input type="number" min="1" max="16" step="0.5" value={(config.minutos_jornada_dia/60)||8} onChange={e=>setConfig({...config,minutos_jornada_dia:Math.round(Number(e.target.value||0)*60)})}/></label><label>Intervalo padrão<input type="number" min="0" max="240" value={config.minutos_intervalo||0} onChange={e=>setConfig({...config,minutos_intervalo:Number(e.target.value)})}/></label><label style={{gridColumn:'1/-1'}}>Tolerância (min)<input type="number" min="0" max="120" value={config.tolerancia_minutos||0} onChange={e=>setConfig({...config,tolerancia_minutos:Number(e.target.value)})}/></label></div><button disabled={loading} onClick={salvarConfig} style={{...btn,background:'#f3edef',marginTop:14}}>Salvar regras</button></section>}
  </div>

  {isAdmin&&<section style={box}>
   <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:12,flexWrap:'wrap'}}><div style={{display:'flex',gap:9,alignItems:'center'}}><CalendarClock size={19}/><div><span className="eyebrow">ESCALA DE TRABALHO</span><h2 style={{margin:'6px 0 0'}}>Dias e horários</h2></div></div><div style={{display:'flex',gap:8}}><button type="button" onClick={copiarSegunda} style={{...btn,background:'#f5f1f2'}}>Copiar segunda para Seg–Sex</button><button disabled={loading} onClick={salvarEscala} style={{...btn,background:'#191315',color:'#fff'}}><Save size={17}/>Salvar escala</button></div></div>
   <p style={{color:'#7d7075',margin:'10px 0 18px'}}>Defina individualmente os dias de trabalho, folgas e horários. O banco de horas e as faltas serão calculados com base nesta escala.</p>
   <div style={{display:'grid',gap:9}}>{escala.map((d,i)=>{
    const doisTurnos=(d.tipo_jornada||'DOIS_TURNOS')==='DOIS_TURNOS'
    return <div key={d.dia_semana} style={{display:'grid',gridTemplateColumns:'180px 110px 210px minmax(0,1fr)',gap:10,alignItems:'end',padding:'12px 14px',border:'1px solid #eee7e9',borderRadius:12,background:d.trabalha===false?'#faf8f8':'#fff'}}>
     <div><strong>{diasNomes[Number(d.dia_semana)]}</strong><small style={{display:'block',color:'#8b7b81',marginTop:4}}>{d.trabalha===false?'Folga':doisTurnos?'2 turnos':'1 turno sem intervalo'}</small></div>
     <label style={{fontSize:12,color:'#75676c'}}>Trabalha?<select value={d.trabalha===false?'NAO':'SIM'} onChange={e=>mudarEscala(i,'trabalha',e.target.value==='SIM')}><option value="SIM">Sim</option><option value="NAO">Folga</option></select></label>
     <label style={{fontSize:12,color:'#75676c'}}>Tipo de jornada<select disabled={d.trabalha===false} value={d.tipo_jornada||'DOIS_TURNOS'} onChange={e=>mudarEscala(i,'tipo_jornada',e.target.value)}><option value="DOIS_TURNOS">2 turnos</option><option value="UM_TURNO">1 turno sem intervalo</option></select></label>
     <div style={{display:'grid',gridTemplateColumns:doisTurnos?'repeat(4,minmax(110px,1fr))':'repeat(2,minmax(140px,1fr))',gap:10}}>
      <label style={{fontSize:12,color:'#75676c'}}>{doisTurnos?'Entrada 1':'Entrada'}<input type="time" disabled={d.trabalha===false} value={d.hora_entrada||''} onChange={e=>mudarEscala(i,'hora_entrada',e.target.value)}/></label>
      {doisTurnos&&<label style={{fontSize:12,color:'#75676c'}}>Saída 1<input type="time" disabled={d.trabalha===false} value={d.inicio_intervalo||''} onChange={e=>mudarEscala(i,'inicio_intervalo',e.target.value)}/></label>}
      {doisTurnos&&<label style={{fontSize:12,color:'#75676c'}}>Entrada 2<input type="time" disabled={d.trabalha===false} value={d.fim_intervalo||''} onChange={e=>mudarEscala(i,'fim_intervalo',e.target.value)}/></label>}
      <label style={{fontSize:12,color:'#75676c'}}>{doisTurnos?'Saída 2':'Saída'}<input type="time" disabled={d.trabalha===false} value={d.hora_saida||''} onChange={e=>mudarEscala(i,'hora_saida',e.target.value)}/></label>
     </div>
    </div>
   })}</div>
  </section>}

  <section style={box}>
   <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:16,flexWrap:'wrap'}}><div style={{display:'flex',gap:8,alignItems:'center'}}><CalendarDays size={18}/><div><span className="eyebrow">ESPELHO DE PONTO</span><h2 style={{margin:'6px 0 0'}}>Resumo mensal</h2></div></div><div style={{display:'flex',gap:9,alignItems:'center',flexWrap:'wrap'}}>
    <input type="month" aria-label="Atalho para mês completo" title="Selecionar mês completo" value={mes} onChange={e=>mudarMes(e.target.value)}/>
    <label style={{display:'flex',alignItems:'center',gap:5,fontSize:12}}>De <input type="date" aria-label="Data inicial do relatório" value={dataInicio} onChange={e=>{setDataInicio(e.target.value);setRelatorioChave('')}}/></label>
    <label style={{display:'flex',alignItems:'center',gap:5,fontSize:12}}>Até <input type="date" aria-label="Data final do relatório" value={dataFim} onChange={e=>{setDataFim(e.target.value);setRelatorioChave('')}}/></label>
    <button type="button" disabled={loading||exportando||!periodoValido||relatorioChave!==periodoChave} onClick={()=>exportarPonto('imprimir')} style={{...btn,background:'#f3edef'}}><Printer size={17}/>Imprimir</button>
    <button type="button" disabled={loading||exportando||!periodoValido||relatorioChave!==periodoChave} onClick={()=>exportarPonto('pdf')} style={{...btn,background:'#191315',color:'#fff'}}><FileDown size={17}/>Gerar PDF</button>
   </div></div>
   {!periodoValido&&<div className="error-box" role="alert">Selecione um período válido, com data inicial anterior ou igual à final e no máximo 12 meses.</div>}
   <small style={{display:'block',marginTop:10,color:'#7d7075'}}>Exibindo de {dataBR(dataInicio)} até {dataBR(dataFim)}.</small>
   <div style={{display:'grid',gridTemplateColumns:'repeat(4,minmax(0,1fr))',gap:12,margin:'16px 0'}}><div style={{padding:14,borderRadius:12,background:'#f8f5f6'}}>Previsto <strong style={{display:'block',fontSize:22}}>{minTxt(espelho?.totais?.minutos_previstos)}</strong></div><div style={{padding:14,borderRadius:12,background:'#f8f5f6'}}>Trabalhado <strong style={{display:'block',fontSize:22}}>{minTxt(espelho?.totais?.minutos_trabalhados)}</strong></div><div style={{padding:14,borderRadius:12,background:'#f8f5f6'}}>Banco de horas <strong style={{display:'block',fontSize:22}}>{minTxt(espelho?.totais?.saldo_minutos)}</strong></div><div style={{padding:14,borderRadius:12,background:'#f8f5f6'}}>Faltas <strong style={{display:'block',fontSize:22}}>{Number(espelho?.totais?.faltas||0)}</strong></div></div>
   <div className="data-table"><div className="table-row table-head"><span>Data</span><span>Marcações</span><span>Previsto / Trabalhado</span><span>Saldo</span><span>Status</span></div>{(espelho?.dias||[]).map(d=><div className="table-row" key={d.data}><span><b>{dataBR(d.data)}</b></span><span>{d.registros.length?d.registros.map(r=>`${tipos[r.tipo]||r.tipo} ${hora(r.registrado_em)}`).join(' • '):'—'}</span><span>{minTxt(d.minutos_previstos)} / {minTxt(d.minutos_trabalhados)}</span><span>{minTxt(d.saldo_minutos)}</span><span><em className="status-pill">{d.status}</em></span></div>)}</div>
  </section>

  {isAdmin&&<section style={box}><div style={{display:'flex',gap:8,alignItems:'center'}}><Wrench size={18}/><div><span className="eyebrow">AJUSTE MANUAL</span><h2 style={{margin:'6px 0 0'}}>Corrigir marcação</h2></div></div><div className="form-grid" style={{marginTop:16}}><label>Tipo<select value={ajuste.tipo} onChange={e=>setAjuste({...ajuste,tipo:e.target.value})}>{Object.entries(tipos).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label><label>Data<input type="date" value={ajuste.data} onChange={e=>setAjuste({...ajuste,data:e.target.value})}/></label><label>Hora<input type="time" value={ajuste.hora} onChange={e=>setAjuste({...ajuste,hora:e.target.value})}/></label><label className="form-span-2">Justificativa<textarea rows="2" placeholder="Ex.: Funcionário esqueceu de registrar a saída" value={ajuste.observacao} onChange={e=>setAjuste({...ajuste,observacao:e.target.value})}/></label></div><button disabled={loading||!ajuste.observacao.trim()} onClick={salvarAjuste} style={{...btn,background:'#191315',color:'#fff',marginTop:12}}>Registrar ajuste</button></section>}
 </div>
}
