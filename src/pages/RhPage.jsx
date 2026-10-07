import { useEffect, useMemo, useRef, useState } from 'react'
import { Search, UserPlus, BriefcaseBusiness, RefreshCw, MessageCircle } from 'lucide-react'
import { apiFetch, getToken } from '../services/api'

const vazio={nome:'',email:'',telefone:'',cidade:'',uf:'',profissao:'',experiencias:'',habilidades:'',disponibilidade:'',pretensao_salarial:'',origem:'',observacoes:'',status:'DISPONIVEL',consentimento:false}
const etapas=['TRIAGEM','CONTATO','ENTREVISTA','TESTE','PROPOSTA','CONTRATADO','ENCERRADO']
const card={border:'1px solid #eadfe5',borderRadius:14,padding:18,background:'#fff'}
const btn={border:'1px solid #e8dbe3',borderRadius:9,padding:'9px 13px',background:'#fff',cursor:'pointer',fontWeight:700}
const rosa={...btn,background:'#bf185b',color:'#fff',borderColor:'#bf185b'}
const date=v=>v?new Date(v).toLocaleDateString('pt-BR',{timeZone:'America/Bahia'}):'—'
function Field({label,children}){return <label style={{display:'grid',gap:6,fontSize:13,fontWeight:700}}>{label}{children}</label>}
function PdfPreview({documento,onClose}){
 const host=useRef(null)
 const [estado,setEstado]=useState('Carregando documento...')
 useEffect(()=>{
  let cancelado=false,pdf=null
  async function renderizar(){
   try{
    const pdfjs=await import('pdfjs-dist/legacy/build/pdf.mjs')
    const worker=(await import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?url')).default
    pdfjs.GlobalWorkerOptions.workerSrc=worker
    pdf=await pdfjs.getDocument({data:new Uint8Array(documento.data)}).promise
    if(cancelado)return
    const raiz=host.current
    if(!raiz)return
    raiz.innerHTML=''
    setEstado(pdf.numPages+' página(s)')
    for(let n=1;n<=pdf.numPages;n++){
     if(cancelado)break
     const page=await pdf.getPage(n)
     const natural=page.getViewport({scale:1})
     const largura=Math.max(280,Math.min(980,(raiz.clientWidth||900)-28))
     const scale=Math.min(1.7,largura/natural.width)
     const viewport=page.getViewport({scale})
     const wrap=document.createElement('div')
     wrap.style.cssText='display:grid;place-items:center;padding:12px 0;border-bottom:1px solid #e7e0e4;background:#d9d9d9'
     const canvas=document.createElement('canvas')
     canvas.width=Math.floor(viewport.width)
     canvas.height=Math.floor(viewport.height)
     canvas.style.cssText='max-width:100%;height:auto;background:white;box-shadow:0 2px 8px rgba(0,0,0,.12)'
     canvas.setAttribute('aria-label','Página '+n+' do currículo')
     wrap.appendChild(canvas);raiz.appendChild(wrap)
     await page.render({canvasContext:canvas.getContext('2d'),viewport}).promise
    }
   }catch(e){
    if(!cancelado)setEstado('Não foi possível renderizar este PDF.')
   }
  }
  renderizar()
  return()=>{cancelado=true;try{pdf?.destroy?.()}catch{}}
 },[documento])
 return <div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)onClose()}}>
  <div className="modal-card wide" style={{width:'min(1100px,94vw)',maxWidth:1100,height:'88vh',padding:0,overflow:'hidden',display:'flex',flexDirection:'column'}}>
   <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:12,padding:'14px 16px',borderBottom:'1px solid #eadfe5'}}>
    <div><strong>Currículo de {documento.nome}</strong><small style={{display:'block',color:'#76636d',marginTop:3}}>{documento.arquivo||'Documento PDF'} · {estado} · visualização segura dentro do AVANTE CX</small></div>
    <button type="button" style={btn} onClick={onClose}>Fechar</button>
   </div>
   <div ref={host} style={{flex:1,overflowY:'auto',background:'#d9d9d9',padding:'0 12px'}}><div style={{padding:24,textAlign:'center'}}>Carregando documento...</div></div>
  </div>
 </div>
}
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
 const [documento,setDocumento]=useState(null)
 const [documentosEscolha,setDocumentosEscolha]=useState(null)
 const [mostrarQR,setMostrarQR]=useState(false)
 const [filtroSalvo,setFiltroSalvo]=useState(false)
 const [notas,setNotas]=useState({})
 const [datas,setDatas]=useState({})
 const publicLink=window.location.origin+'/trabalhe-conosco'
 const qrLink='https://api.qrserver.com/v1/create-qr-code/?size=200x200&margin=12&data='+encodeURIComponent(publicLink)
 const apiBase=import.meta.env.VITE_AVANTE_API_BASE||'https://api-v3.avantecx.com.br'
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
  try{
   const editando=!!vagaForm.id
   await apiFetch(editando?'/rh/vagas/'+vagaForm.id:'/rh/vagas',{method:editando?'PATCH':'POST',body:JSON.stringify(vagaForm)})
   setModal('');setAviso(editando?'Vaga atualizada.':'Vaga criada.');await carregar()
  }catch(e){setErro(e.message)}finally{setBusy(false)}
 }
 function editarVaga(v){
  setVagaForm({id:v.id,titulo:v.titulo||'',empresa:v.empresa||'',cidade:v.cidade||'',descricao:v.descricao||'',requisitos:v.requisitos||'',status:v.status||'ABERTA'})
  setErro('');setModal('vaga')
 }
 async function excluirVaga(v){
  if(!window.confirm('Excluir a vaga "'+v.titulo+'"? As candidaturas vinculadas a ela também serão removidas.'))return
  setBusy(true);setErro('')
  try{
   await apiFetch('/rh/vagas/'+v.id,{method:'DELETE'})
   if(vagaAtual?.id===v.id){setVagaAtual(null);setCandidaturas([]);setAba('vagas')}
   setAviso('Vaga excluída.');await carregar()
  }catch(e){setErro(e.message)}finally{setBusy(false)}
 }
 async function abrirVaga(v){
  setVagaAtual(v);setAba('funil');setErro('')
  try{const r=await apiFetch('/rh/vagas/'+v.id+'/candidaturas');setCandidaturas(r.candidaturas||[])}
  catch(e){setErro(e.message)}
 }
 function exportarCSV(){
  const cabecalho=['Nome','Profissão','Cidade','UF','Telefone','E-mail','Disponibilidade','Status','Última atualização']
  // Prefixo protege contra fórmula executável ao abrir em programas de planilha.
  const escape=v=>{const value=String(v??'');const safe=/^[=+@\-\t\r]/.test(value)?"'"+value:value;return '"'+safe.replaceAll('"','""')+'"'}
  const linhas=encontrados.map(c=>[c.nome,c.profissao,c.cidade,c.uf,c.telefone,c.email,c.disponibilidade,c.status,c.atualizado_em])
  const csv='\uFEFF'+[cabecalho,...linhas].map(row=>row.map(escape).join(';')).join('\r\n')
  const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}))
  const a=document.createElement('a');a.href=url;a.download='avante-rh-candidatos.csv';a.click();URL.revokeObjectURL(url)
 }
 function mensagemWhatsApp(c){
  const numero=String(c.telefone||'').replace(/\D/g,'')
  const texto='Olá, '+c.nome+'! Aqui é a equipe da AVANTE RH. Podemos conversar sobre oportunidades profissionais?'
  return 'https://wa.me/'+(numero.startsWith('55')?'':'55')+numero+'?text='+encodeURIComponent(texto)
 }
 function salvarBusca(){
  localStorage.setItem('avanteRhBusca',JSON.stringify({q,cidade,profissao,status}))
  setFiltroSalvo(true);setAviso('Filtros salvos neste navegador.')
 }
 function recuperarBusca(){
  try{const f=JSON.parse(localStorage.getItem('avanteRhBusca')||'{}');setQ(f.q||'');setCidade(f.cidade||'');setProfissao(f.profissao||'');setStatus(f.status||'')}catch(e){setErro('Não foi possível recuperar a busca.')}
 }
 async function abrirDocumento(c,doc){
  setErro('');setBusy(true)
  try{
   const r=await fetch(apiBase+'/rh/candidatos/'+c.id+'/curriculos/'+doc.id,{headers:{Authorization:'Bearer '+getToken()}})
   if(!r.ok){const body=await r.json().catch(()=>({}));throw Error(body.erro||'Currículo não encontrado.')}
   const data=await (await r.blob()).arrayBuffer()
   setDocumentosEscolha(null)
   setDocumento({data,nome:c.nome,arquivo:doc.nome})
  }catch(e){setErro(e.message)}finally{setBusy(false)}
 }
 async function visualizarPDF(c){
  setErro('');setBusy(true)
  try{
   const lista=await apiFetch('/rh/candidatos/'+c.id+'/documentos')
   const docs=lista.documentos||[]
   if(!docs.length)throw Error('Currículo ainda não vinculado.')
   if(docs.length===1)return await abrirDocumento(c,docs[0])
   setDocumentosEscolha({candidato:c,documentos:docs})
  }catch(e){setErro(e.message)}finally{setBusy(false)}
 }
 function fecharDocumento(){setDocumento(null)}
 async function salvarNota(c){
  setBusy(true);setErro('')
  try{
   await apiFetch('/rh/candidaturas/'+c.id,{method:'PATCH',body:JSON.stringify({etapa:c.etapa,observacoes:notas[c.id]??c.observacoes??''})})
   if(datas[c.id])await apiFetch('/rh/candidaturas/'+c.id+'/agenda',{method:'PATCH',body:JSON.stringify({entrevista_em:new Date(datas[c.id]).toISOString()})})
   setAviso('Anotações e agenda atualizadas.');await abrirVaga(vagaAtual)
  }catch(e){setErro(e.message)}finally{setBusy(false)}
 }
 async function incluir(){
  if(!selecionado||!vagaAtual)return
  setBusy(true);setErro('')
  try{await apiFetch('/rh/vagas/'+vagaAtual.id+'/candidaturas',{method:'POST',body:JSON.stringify({candidato_id:Number(selecionado)})});setSelecionado('');await abrirVaga(vagaAtual)}
  catch(e){setErro(e.message)}finally{setBusy(false)}
 }
 function editarCandidatoFunil(c){
  const candidato=candidatos.find(x=>String(x.id)===String(c.candidato_id))
  if(!candidato)return setErro('Não foi possível localizar o cadastro completo deste candidato.')
  editar(candidato)
 }
 async function excluirCandidatoFunil(c){
  const candidato=candidatos.find(x=>String(x.id)===String(c.candidato_id))
  if(!candidato)return setErro('Não foi possível localizar o cadastro completo deste candidato.')
  if(!window.confirm('Excluir o candidato '+candidato.nome+' do Banco de Talentos? Ele também deixará de aparecer nas vagas em que estiver vinculado.'))return
  setBusy(true);setErro('')
  try{
   await apiFetch('/rh/candidatos/'+candidato.id,{method:'DELETE'})
   setAviso('Candidato excluído do Banco de Talentos.')
   await carregar()
   if(vagaAtual)await abrirVaga(vagaAtual)
  }catch(e){setErro(e.message)}finally{setBusy(false)}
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
   <div style={{display:'flex',justifyContent:'space-between',gap:12,flexWrap:'wrap',alignItems:'center',marginBottom:16}}><h2 style={{margin:0}}>Pesquisar candidatos</h2><div style={{display:'flex',gap:8,flexWrap:'wrap'}}><button style={btn} onClick={exportarCSV}>Exportar CSV</button><button style={btn} onClick={salvarBusca}>Salvar busca</button><button style={btn} onClick={recuperarBusca}>Recuperar busca</button><button style={btn} onClick={()=>setMostrarQR(x=>!x)}>QR Code para inscrições</button><button style={btn} onClick={()=>navigator.clipboard.writeText(publicLink).then(()=>setAviso('Link público copiado.')).catch(()=>setErro('Não foi possível copiar.'))}>Copiar link</button><button style={rosa} onClick={novo}><UserPlus size={16}/> Novo candidato</button></div></div>
   {mostrarQR&&<div style={{background:'#fff8fb',padding:14,border:'1px solid #eadfe5',borderRadius:12,marginBottom:16}}><strong>Formulário público AVANTE RH</strong><p style={{fontSize:13,overflowWrap:'anywhere'}}>{publicLink}</p><img src={qrLink} alt="QR Code do link público de inscrições" width={200} height={200} style={{display:'block'}}/><small>O QR Code é gerado por um serviço externo a partir do endereço público, sem dados de candidatos.</small></div>}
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
       {c.telefone&&<a style={btn} href={mensagemWhatsApp(c)} target="_blank" rel="noreferrer"><MessageCircle size={15}/> WhatsApp</a>}
       <button style={btn} disabled={busy} onClick={()=>visualizarPDF(c)}>Visualizar currículo</button>
       <button style={btn} onClick={()=>editar(c)}>Editar</button><button style={{...btn,color:'#b42318'}} disabled={busy} onClick={()=>excluir(c)}>Excluir</button>
      </div>
     </article>)}
    {!encontrados.length&&<p>Nenhum candidato encontrado para esses filtros.</p>}
   </div>
   {documentosEscolha&&<Modal title={'Currículos de '+documentosEscolha.candidato.nome} close={()=>setDocumentosEscolha(null)}>
    <div style={{display:'grid',gap:10}}>
     {documentosEscolha.documentos.map(doc=><button key={doc.id} type="button" style={{...btn,textAlign:'left',padding:14}} disabled={busy} onClick={()=>abrirDocumento(documentosEscolha.candidato,doc)}>
      <strong style={{display:'block'}}>{doc.nome}</strong>
      <small>{Math.max(1,Math.round((Number(doc.tamanho)||0)/1024))} KB · enviado em {date(doc.atualizado_em)}</small>
     </button>)}
    </div>
   </Modal>}
   {documento&&<PdfPreview documento={documento} onClose={fecharDocumento}/>}

  </section>}
  {aba==='vagas'&&<section style={card}><div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:12,flexWrap:'wrap'}}><h2>Vagas</h2><button style={rosa} onClick={()=>{setVagaForm({titulo:'',empresa:'',cidade:'',descricao:'',requisitos:'',status:'ABERTA'});setErro('');setModal('vaga')}}>+ Nova vaga</button></div>
   <div style={{display:'grid',gap:12}}>{vagas.map(v=><article key={v.id} style={card}>
    <strong style={{fontSize:17}}>{v.titulo}</strong><p>{v.empresa}{v.cidade?' · '+v.cidade:''}</p><small>{v.requisitos||'Sem requisitos cadastrados'} · {v.candidaturas} candidatura(s)</small>
    <div style={{display:'flex',gap:10,alignItems:'center',marginTop:12,flexWrap:'wrap'}}><button style={rosa} onClick={()=>abrirVaga(v)}>Abrir funil</button><button style={btn} onClick={()=>navigator.clipboard.writeText(publicLink+'?vaga='+v.id).then(()=>setAviso('Link da vaga copiado.')).catch(()=>setErro('Não foi possível copiar.'))}>Copiar link da vaga</button><button style={btn} disabled={busy} onClick={()=>editarVaga(v)}>Editar vaga</button><button style={{...btn,color:'#b42318',borderColor:'#f1c8c4'}} disabled={busy} onClick={()=>excluirVaga(v)}>Excluir vaga</button><select disabled={busy} value={v.status} onChange={async e=>{try{await apiFetch('/rh/vagas/'+v.id,{method:'PATCH',body:JSON.stringify({status:e.target.value})});await carregar()}catch(err){setErro(err.message)}}}>{['ABERTA','PAUSADA','ENCERRADA'].map(x=><option key={x}>{x}</option>)}</select></div>
   </article>)}</div>
  </section>}
  {aba==='funil'&&vagaAtual&&<section style={card}><h2>{vagaAtual.titulo} · {vagaAtual.empresa}</h2>
   <div style={{display:'flex',gap:9,flexWrap:'wrap',alignItems:'end',marginBottom:20}}>
    <Field label="Adicionar candidato"><select value={selecionado} onChange={e=>setSelecionado(e.target.value)}><option value="">Selecione no banco</option>{candidatos.map(c=><option value={c.id} key={c.id}>{c.nome} — {c.profissao}</option>)}</select></Field><button style={rosa} disabled={!selecionado||busy} onClick={incluir}>Adicionar à vaga</button>
   </div>
   <div style={{display:'grid',gap:10}}>{candidaturas.map(c=><article key={c.id} style={card}><div style={{display:'flex',justifyContent:'space-between',gap:12,alignItems:'flex-start',flexWrap:'wrap'}}><div><strong>{c.nome}</strong><p>{c.profissao} · {c.cidade}</p></div><div style={{display:'flex',gap:8,flexWrap:'wrap'}}><button type="button" style={btn} disabled={busy} onClick={()=>editarCandidatoFunil(c)}>Editar candidato</button><button type="button" style={{...btn,color:'#b42318',borderColor:'#f1c8c4'}} disabled={busy} onClick={()=>excluirCandidatoFunil(c)}>Excluir candidato</button></div></div><Field label="Etapa atual"><select disabled={busy} value={c.etapa} onChange={e=>etapa(c,e.target.value)}>{etapas.map(x=><option key={x}>{x}</option>)}</select></Field><small>Atualizado: {date(c.atualizado_em)}</small><div style={{display:'grid',gap:10,marginTop:12}}><Field label="Anotações da seleção"><textarea rows={2} value={notas[c.id]??c.observacoes??''} onChange={e=>setNotas(v=>({...v,[c.id]:e.target.value}))}/></Field><Field label="Data e horário da entrevista"><input type="datetime-local" value={datas[c.id]??(c.entrevista_em?new Date(new Date(c.entrevista_em).getTime()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,16):'')} onChange={e=>setDatas(v=>({...v,[c.id]:e.target.value}))}/></Field><button style={btn} disabled={busy} onClick={()=>salvarNota(c)}>Salvar notas e entrevista</button></div></article>)}</div>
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
  {modal==='vaga'&&<Modal title={vagaForm.id?'Editar vaga':'Nova vaga'} close={()=>setModal('')}>
   <div style={{display:'grid',gap:12}}>{Object.entries({titulo:'Título da vaga',empresa:'Empresa',cidade:'Cidade'}).map(([k,l])=><Field key={k} label={l}><input value={vagaForm[k]||''} onChange={e=>setVagaForm({...vagaForm,[k]:e.target.value})}/></Field>)}{Object.entries({descricao:'Descrição',requisitos:'Requisitos'}).map(([k,l])=><Field key={k} label={l}><textarea value={vagaForm[k]||''} rows={3} onChange={e=>setVagaForm({...vagaForm,[k]:e.target.value})}/></Field>)}<button style={rosa} disabled={busy} onClick={salvarVaga}>{busy?'Salvando...':vagaForm.id?'Salvar alterações':'Salvar vaga'}</button></div>
  </Modal>}
 </div>
}