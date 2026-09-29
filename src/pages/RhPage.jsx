import { useEffect, useMemo, useState } from 'react'
import { Search, UserPlus, BriefcaseBusiness, RefreshCw, MessageCircle } from 'lucide-react'
import { apiFetch } from '../services/api'

const vazio={nome:'',email:'',telefone:'',cidade:'',uf:'',profissao:'',experiencias:'',habilidades:'',disponibilidade:'',pretensao_salarial:'',origem:'',observacoes:'',status:'DISPONIVEL',consentimento:false}
const etapas=['TRIAGEM','CONTATO','ENTREVISTA','TESTE','PROPOSTA','CONTRATADO','ENCERRADO']
const card={border:'1px solid #eadfe5',borderRadius:14,padding:18,background:'#fff'}
const btn={border:'1px solid #e8dbe3',borderRadius:9,padding:'9px 13px',background:'#fff',cursor:'pointer',fontWeight:700}
const rosa={...btn,background:'#bf185b',color:'#fff',borderColor:'#bf185b'}
const date=v=>v?new Date(v).toLocaleDateString('pt-BR',{timeZone:'America/Bahia'}):'—'
function Field({label,children}){return <label style={{display:'grid',gap:6,fontSize:13,fontWeight:700}}>{label}{children}</label>}
function Modal({title,close,children}){return <div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)close()}}><div className="modal-card wide" style={{maxWidth:800,maxHeight:'92vh',overflowY:'auto',padding:24}}><div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:16}}><h2>{title}</h2><button type="button" onClick={close} style={btn}>Fechar</button></div>{children}</div></div>}
export default function RhPage(){
 const [aba,setAba]=useState('candidatos')
 const [candidatos,setCandidatos]=useState([])
 const [vagas,setVagas]=useState([])
 const [q,setQ]=useState('')
 const [cidade,setCidade]=useState('')
 const [profissao,setProfissao]=useState('')
 const [status,setStatus]=useState('')
 const [modal,setModal]=useState('')
 const [form,setForm]=useState(vazio)
 const [vagaForm,setVagaForm]=useState({titulo:'',empresa:'',cidade:'',descricao:'',requisitos:''})
 const [vagaAtual,setVagaAtual]=useState(null)
 const [candidaturas,setCandidaturas]=useState([])
 const [selecionado,setSelecionado]=useState('')
 const [busy,setBusy]=useState(false)
 const [erro,setErro]=useState('')
 const [aviso,setAviso]=useState('')
 const [loading,setLoading]=useState(false)
 async function carregar(){
  setLoading(true);setErro('')
  const [c,v]=await Promise.allSettled([apiFetch('/rh/candidatos'),apiFetch('/rh/vagas')])
  if(c.status==='fulfilled')setCandidatos(c.value.candidatos||[]);else setErro(c.reason?.message||'Falha ao consultar candidatos.')
  if(v.status==='fulfilled')setVagas(v.value.vagas||[]);else setErro(v.reason?.message||'Falha ao consultar vagas.')
  setLoading(false)
 }
 useEffect(()=>{carregar()},[])
 const encontrados=useMemo(()=>candidatos.filter(c=>{
  const busca=[c.nome,c.profissao,c.habilidades,c.experiencias].join(' ').toLocaleLowerCase('pt-BR')
  return (!q||busca.includes(q.toLocaleLowerCase('pt-BR')))&&(!cidade||String(c.cidade||'').toLocaleLowerCase('pt-BR').includes(cidade.toLocaleLowerCase('pt-BR')))&&(!profissao||String(c.profissao||'').toLocaleLowerCase('pt-BR').includes(profissao.toLocaleLowerCase('pt-BR')))&&(!status||c.status===status)
 }),[candidatos,q,cidade,profissao,status])
 function mudar(campo,valor){setForm(f=>({...f,[campo]:valor}))}
 function novo(){setForm({...vazio});setModal('candidato')}
 function editar(c){setForm({...vazio,...c,consentimento:true});setModal('candidato')}
 async function salvarCandidato(){
  setErro('');setAviso('')
  if(!form.nome.trim())return setErro('Informe o nome.')
  if(!form.id&&!form.consentimento)return setErro('Confirme o consentimento do candidato.')
  setBusy(true)
  try{
   await apiFetch(form.id?'/rh/candidatos/'+form.id:'/rh/candidatos',{method:form.id?'PUT':'POST',body:JSON.stringify(form)})
   setModal('');setAviso(form.id?'Candidato atualizado.':'Candidato cadastrado.');await carregar()
  }catch(e){setErro(e.message)}finally{setBusy(false)}
 }
 async function excluir(c){
  if(!window.confirm('Excluir o cadastro de '+c.nome+'? O acesso ao cadastro será removido.'))return
  setBusy(true);setErro('')
  try{await apiFetch('/rh/candidatos/'+c.id,{method:'DELETE'});setAviso('Cadastro excluído.');await carregar()}catch(e){setErro(e.message)}finally{setBusy(false)}
 }
 async function salvarVaga(){
  if(!vagaForm.titulo.trim()||!vagaForm.empresa.trim())return setErro('Informe título e empresa.')
  setBusy(true);setErro('')
  try{await apiFetch('/rh/vagas',{method:'POST',body:JSON.stringify(vagaForm)});setModal('');setAviso('Vaga criada.');await carregar()}catch(e){setErro(e.message)}finally{setBusy(false)}
 }
 async function abrirVaga(v){
  setVagaAtual(v);setAba('funil');setErro('')
  try{const r=await apiFetch('/rh/vagas/'+v.id+'/candidaturas');setCandidaturas(r.candidaturas||[])}
  catch(e){setErro(e.message)}
 }
 async function incluir(){
  if(!selecionado||!vagaAtual)return
  setBusy(true);setErro('')
  try{await apiFetch('/rh/vagas/'+vagaAtual.id+'/candidaturas',{method:'POST',body:JSON.stringify({candidato_id:Number(selecionado)})});setSelecionado('');await abrirVaga(vagaAtual)}
  catch(e){setErro(e.message)}finally{setBusy(false)}
 }
 async function etapa(c,valor){
  setBusy(true);setErro('')
  try{await apiFetch('/rh/candidaturas/'+c.id,{method:'PATCH',body:JSON.stringify({etapa:valor,observacoes:c.observacoes||''})});await abrirVaga(vagaAtual)}
  catch(e){setErro(e.message)}finally{setBusy(false)}
 }
 return <div style={{display:'grid',gap:20}}>
  <div className="page-heading row-between" style={{flexWrap:'wrap',gap:12}}>
   <div><span className="eyebrow">RECRUTAMENTO E SELEÇÃO</span><h1>AVANTE RH · Banco de Talentos</h1><p>Currículos, busca de profissionais, vagas e acompanhamento seletivo.</p></div>
   <button style={btn} onClick={carregar} disabled={loading}><RefreshCw size={15}/> {loading?'Atualizando...':'Atualizar'}</button>
  </div>
  {erro&&<div className="error-box" role="alert">{erro}</div>}
  {aviso&&<div style={{...card,borderColor:'#a9d8c2',color:'#126347'}}>{aviso}</div>}
  <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(180px,1fr))',gap:12}}>
   {[['Candidatos',candidatos.length],['Disponíveis',candidatos.filter(c=>c.status==='DISPONIVEL').length],['Vagas abertas',vagas.filter(v=>v.status==='ABERTA').length]].map(([l,n])=><article key={l} style={card}><small>{l}</small><strong style={{display:'block',fontSize:28,marginTop:7}}>{n}</strong></article>)}
  </div>
  <div style={{display:'flex',gap:9,flexWrap:'wrap'}}>
   <button style={aba==='candidatos'?rosa:btn} onClick={()=>setAba('candidatos')}>Banco de Talentos</button>
   <button style={aba==='vagas'?rosa:btn} onClick={()=>setAba('vagas')}>Vagas</button>
   {vagaAtual&&<button style={aba==='funil'?rosa:btn} onClick={()=>setAba('funil')}>Funil: {vagaAtual.titulo}</button>}
  </div>
  {aba==='candidatos'&&<section style={card}>
   <div style={{display:'flex',justifyContent:'space-between',gap:12,flexWrap:'wrap',alignItems:'center',marginBottom:16}}><h2 style={{margin:0}}>Pesquisar candidatos</h2><button style={rosa} onClick={novo}><UserPlus size={16}/> Novo candidato</button></div>
   <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(185px,1fr))',gap:10,marginBottom:18}}>
    <Field label="Buscar por nome ou habilidade"><input placeholder="Ex.: recepção, vendas..." value={q} onChange={e=>setQ(e.target.value)}/></Field>
    <Field label="Cidade"><input placeholder="Todas" value={cidade} onChange={e=>setCidade(e.target.value)}/></Field>
    <Field label="Profissão"><input placeholder="Todas" value={profissao} onChange={e=>setProfissao(e.target.value)}/></Field>
    <Field label="Situação"><select value={status} onChange={e=>setStatus(e.target.value)}><option value="">Todas</option>{['DISPONIVEL','EM_SELECAO','CONTRATADO','INDISPONIVEL'].map(x=><option key={x} value={x}>{x.replaceAll('_',' ')}</option>)}</select></Field>
   </div>
   <small style={{display:'block',marginBottom:12}}>{encontrados.length} candidato(s) encontrado(s). O banco exibe até 300 cadastros recentes.</small>
   <div style={{display:'grid',gap:10}}>
    {encontrados.map(c=><article key={c.id} style={{...card,boxShadow:'none',display:'flex',gap:12,justifyContent:'space-between',alignItems:'center',flexWrap:'wrap'}}>
      <div style={{flex:1,minWidth:190}}><strong>{c.nome}</strong><p style={{margin:'5px 0',fontSize:13}}>{[c.profissao,c.cidade,c.uf].filter(Boolean).join(' · ')}</p><small>{c.habilidades||'Habilidades não informadas'} · {c.status.replaceAll('_',' ')}</small><small style={{display:'block',marginTop:4,color:'#777'}}>Atualizado: {date(c.atualizado_em)}</small></div>
      <div style={{display:'flex',gap:7,flexWrap:'wrap'}}>
       {c.telefone&&<a style={btn} href={'https://wa.me/'+(c.telefone.replace(/\D/g,'').startsWith('55')?'':'55')+c.telefone.replace(/\D/g,'')} target="_blank" rel="noreferrer"><MessageCircle size={15}/> WhatsApp</a>}
       <button style={btn} onClick={()=>editar(c)}>Editar</button><button style={{...btn,color:'#b42318'}} disabled={busy} onClick={()=>excluir(c)}>Excluir</button>
      </div>
     </article>)}
    {!encontrados.length&&<p>Nenhum candidato encontrado para esses filtros.</p>}
   </div>
  </section>}
  {aba==='vagas'&&<section style={card}><div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:12,flexWrap:'wrap'}}><h2>Vagas</h2><button style={rosa} onClick={()=>{setVagaForm({titulo:'',empresa:'',cidade:'',descricao:'',requisitos:''});setModal('vaga')}}>+ Nova vaga</button></div>
   <div style={{display:'grid',gap:12}}>{vagas.map(v=><article key={v.id} style={card}>
    <strong style={{fontSize:17}}>{v.titulo}</strong><p>{v.empresa}{v.cidade?' · '+v.cidade:''}</p><small>{v.requisitos||'Sem requisitos cadastrados'} · {v.candidaturas} candidatura(s)</small>
    <div style={{display:'flex',gap:10,alignItems:'center',marginTop:12}}><button style={rosa} onClick={()=>abrirVaga(v)}>Abrir funil</button><select disabled={busy} value={v.status} onChange={async e=>{try{await apiFetch('/rh/vagas/'+v.id,{method:'PATCH',body:JSON.stringify({status:e.target.value})});await carregar()}catch(err){setErro(err.message)}}}>{['ABERTA','PAUSADA','ENCERRADA'].map(x=><option key={x}>{x}</option>)}</select></div>
   </article>)}</div>
  </section>}
  {aba==='funil'&&vagaAtual&&<section style={card}><h2>{vagaAtual.titulo} · {vagaAtual.empresa}</h2>
   <div style={{display:'flex',gap:9,flexWrap:'wrap',alignItems:'end',marginBottom:20}}>
    <Field label="Adicionar candidato"><select value={selecionado} onChange={e=>setSelecionado(e.target.value)}><option value="">Selecione no banco</option>{candidatos.map(c=><option value={c.id} key={c.id}>{c.nome} — {c.profissao}</option>)}</select></Field><button style={rosa} disabled={!selecionado||busy} onClick={incluir}>Adicionar à vaga</button>
   </div>
   <div style={{display:'grid',gap:10}}>{candidaturas.map(c=><article key={c.id} style={card}><strong>{c.nome}</strong><p>{c.profissao} · {c.cidade}</p><Field label="Etapa atual"><select disabled={busy} value={c.etapa} onChange={e=>etapa(c,e.target.value)}>{etapas.map(x=><option key={x}>{x}</option>)}</select></Field><small>Atualizado: {date(c.atualizado_em)}</small></article>)}</div>
   {!candidaturas.length&&<p>Nenhum candidato incluído nesta vaga.</p>}
  </section>}
  {modal==='candidato'&&<Modal title={form.id?'Editar candidato':'Novo candidato'} close={()=>setModal('')}>
   <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(215px,1fr))',gap:14}}>
    {Object.entries({nome:'Nome completo',email:'E-mail',telefone:'WhatsApp / telefone',cidade:'Cidade',uf:'UF',profissao:'Profissão desejada',disponibilidade:'Disponibilidade',pretensao_salarial:'Pretensão salarial',origem:'Origem do currículo'}).map(([key,label])=><Field key={key} label={label}><input type={key==='pretensao_salarial'?'number':'text'} step={key==='pretensao_salarial'?'0.01':undefined} value={form[key]??''} onChange={e=>mudar(key,e.target.value)}/></Field>)}
    <Field label="Situação"><select value={form.status} onChange={e=>mudar('status',e.target.value)}>{['DISPONIVEL','EM_SELECAO','CONTRATADO','INDISPONIVEL'].map(x=><option key={x} value={x}>{x.replaceAll('_',' ')}</option>)}</select></Field>
   </div>
   {Object.entries({experiencias:'Experiência profissional',habilidades:'Habilidades',observacoes:'Observações de recrutamento'}).map(([key,label])=><div key={key} style={{marginTop:12}}><Field label={label}><textarea rows={3} value={form[key]||''} onChange={e=>mudar(key,e.target.value)}/></Field></div>)}
   {!form.id&&<label style={{display:'flex',gap:10,margin:'15px 0'}}><input type="checkbox" checked={!!form.consentimento} onChange={e=>mudar('consentimento',e.target.checked)}/> Confirmo que o candidato autorizou o armazenamento de seus dados para oportunidades de recrutamento.</label>}
   <p style={{fontSize:12,color:'#7c6973'}}>Registre apenas dados profissionais necessários. O candidato deve poder solicitar atualização ou exclusão.</p>
   <button style={rosa} disabled={busy} onClick={salvarCandidato}>{busy?'Salvando...':'Salvar candidato'}</button>
  </Modal>}
  {modal==='vaga'&&<Modal title="Nova vaga" close={()=>setModal('')}>
   <div style={{display:'grid',gap:12}}>{Object.entries({titulo:'Título da vaga',empresa:'Empresa',cidade:'Cidade'}).map(([k,l])=><Field key={k} label={l}><input value={vagaForm[k]} onChange={e=>setVagaForm({...vagaForm,[k]:e.target.value})}/></Field>)}{Object.entries({descricao:'Descrição',requisitos:'Requisitos'}).map(([k,l])=><Field key={k} label={l}><textarea value={vagaForm[k]} rows={3} onChange={e=>setVagaForm({...vagaForm,[k]:e.target.value})}/></Field>)}<button style={rosa} disabled={busy} onClick={salvarVaga}>Salvar vaga</button></div>
  </Modal>}
 </div>
}