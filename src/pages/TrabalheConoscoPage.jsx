import {useEffect,useState} from 'react'
import {Link} from 'react-router-dom'
const BASE=import.meta.env.VITE_AVANTE_API_BASE||'https://api-v3.avantecx.com.br'
const empty={nome:'',email:'',telefone:'',cidade:'',uf:'',profissao:'',experiencias:'',habilidades:'',disponibilidade:''}
const box={background:'#fff',padding:22,border:'1px solid #eedce6',borderRadius:16,boxShadow:'0 4px 22px #3018270d'}
const input={width:'100%',borderRadius:9,border:'1px solid #d9cbd2',padding:12,fontSize:14}
async function request(url,options={}){
 const res=await fetch(BASE+url,options)
 const body=await res.json().catch(()=>({}))
 if(!res.ok)throw Error(body.erro||'Não foi possível concluir a operação.')
 return body
}
function Label({label,children}){return <label style={{display:'grid',gap:7,fontWeight:700,fontSize:14,color:'#3f2833'}}>{label}{children}</label>}
function getManagementToken(){return /^#gestao=[0-9a-f]{64}$/.test(window.location.hash)?window.location.hash.slice(8):''}
export default function TrabalheConoscoPage(){
 const [form,setForm]=useState({...empty})
 const [vaga,setVaga]=useState(new URLSearchParams(window.location.search).get('vaga')||'')
 const [vagas,setVagas]=useState([])
 const [arquivo,setArquivo]=useState(null)
 const [consentimento,setConsentimento]=useState(false)
 const [website,setWebsite]=useState('')
 const [busy,setBusy]=useState(false)
 const [erro,setErro]=useState('')
 const [sucesso,setSucesso]=useState('')
 const [token,setToken]=useState(getManagementToken)
 const [sugestoes,setSugestoes]=useState('')
 const [extrai,setExtrai]=useState(false)
 useEffect(()=>{request('/rh-public/vagas').then(r=>setVagas(r.vagas||[])).catch(()=>{})},[])
 useEffect(()=>{if(token)request('/rh-public/me/'+token).then(r=>setForm({...empty,...r.candidato})).catch(e=>setErro(e.message))},[token])
 function mudar(k,v){setForm(f=>({...f,[k]:v}))}
 async function analisarPDF(file){
  setArquivo(file);setSugestoes('');if(!file)return
  if(file.type!=='application/pdf'||file.size>5*1024*1024){setErro('Escolha um PDF de no máximo 5 MB.');setArquivo(null);return}
  setExtrai(true);setErro('')
  try{
   const pdfjs=await import('pdfjs-dist/legacy/build/pdf.mjs')
   const worker=(await import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?url')).default
   pdfjs.GlobalWorkerOptions.workerSrc=worker
   const doc=await pdfjs.getDocument({data:new Uint8Array(await file.arrayBuffer())}).promise
   let texto=''
   for(let p=1;p<=Math.min(doc.numPages,4);p++){
    const page=await doc.getPage(p),content=await page.getTextContent()
    texto+=' '+content.items.map(x=>x.str||'').join(' ')
   }
   setSugestoes(texto.trim().slice(0,3500))
   const email=texto.match(/[\w.+-]+@[\w.-]+\.[a-z]{2,}/i)
   if(email&&!form.email)mudar('email',email[0])
  }catch(e){setSugestoes('Não foi possível extrair texto deste PDF. Preencha os campos manualmente.')}
  finally{setExtrai(false)}
 }
 async function enviar(){
  setBusy(true);setErro('');setSucesso('')
  try{
   if(token){
    await request('/rh-public/me/'+token,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(form)})
    setSucesso('Seus dados foram atualizados.')
   }else{
    const fd=new FormData()
    Object.entries(form).forEach(([k,v])=>{if(k in empty)fd.append(k,v||'')})
    if(vaga)fd.append('vaga_id',vaga)
    if(arquivo)fd.append('curriculo',arquivo)
    fd.append('website',website)
    fd.append('consentimento',String(consentimento))
    const r=await request('/rh-public/candidatos',{method:'POST',body:fd})
    const url=window.location.origin+window.location.pathname+'#gestao='+r.token
    setSucesso('Inscrição recebida! Guarde seu link particular para atualizar ou excluir seu cadastro: '+url)
    setToken(r.token)
    window.location.hash='gestao='+r.token
   }
  }catch(e){setErro(e.message)}finally{setBusy(false)}
 }
 async function atualizarPDF(file){
  if(!file)return
  if(file.type!=='application/pdf'||file.size>5*1024*1024){setErro('Selecione um PDF válido de até 5 MB.');return}
  setBusy(true);setErro('')
  try{
   const fd=new FormData();fd.append('curriculo',file)
   await request('/rh-public/me/'+token+'/curriculo',{method:'PUT',body:fd})
   setSucesso('Currículo atualizado com sucesso.')
  }catch(e){setErro(e.message)}finally{setBusy(false)}
 }
 async function excluir(){
  if(!window.confirm('Excluir seu cadastro e currículo permanentemente? Esta ação não pode ser desfeita.'))return
  setBusy(true);setErro('')
  try{await request('/rh-public/me/'+token,{method:'DELETE'});window.location.hash='';setToken('');setForm({...empty});setArquivo(null);setSucesso('Cadastro e currículo excluídos.')}
  catch(e){setErro(e.message)}finally{setBusy(false)}
 }
 return <main style={{minHeight:'100vh',background:'#fff6fa',fontFamily:'system-ui, sans-serif',padding:'28px 14px'}}>
  <div style={{maxWidth:800,margin:'0 auto',display:'grid',gap:20}}>
   <header style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:12,flexWrap:'wrap'}}><div><strong style={{color:'#b81760',fontSize:25}}>AVANTE RH</strong><p style={{margin:'4px 0',color:'#67515d'}}>Banco de Talentos</p></div><Link to="/login" style={{color:'#a01d5c'}}>Acesso da equipe</Link></header>
   <section style={box}><h1 style={{fontSize:27,margin:'0 0 10px'}}>{token?'Gerencie seu cadastro':'Faça parte do nosso Banco de Talentos'}</h1><p style={{color:'#67515d',lineHeight:1.6}}>Cadastre suas experiências profissionais para participar de oportunidades de recrutamento. O preenchimento é gratuito; a AVANTE entrará em contato quando houver oportunidades compatíveis.</p>
    {!!erro&&<p role="alert" style={{background:'#ffe6e6',padding:12,color:'#9d102d'}}>{erro}</p>}
    {!!sucesso&&<p role="status" style={{background:'#e5f8ed',padding:12,color:'#175d36',overflowWrap:'anywhere'}}>{sucesso}</p>}
    <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(240px,1fr))',gap:16}}>
     {Object.entries({nome:'Nome completo *',email:'E-mail',telefone:'WhatsApp / telefone',cidade:'Cidade',uf:'UF',profissao:'Profissão desejada',disponibilidade:'Disponibilidade / turnos'}).map(([k,l])=><Label key={k} label={l}><input style={input} value={form[k]||''} maxLength={k==='uf'?2:180} onChange={e=>mudar(k,e.target.value)}/></Label>)}
    </div>
    {!token&&<div style={{marginTop:16}}><Label label="Vaga de interesse (opcional)"><select style={input} value={vaga} onChange={e=>setVaga(e.target.value)}><option value="">Banco de Talentos — todas as vagas</option>{vagas.map(v=><option key={v.id} value={v.id}>{v.titulo} · {v.empresa}{v.cidade?' · '+v.cidade:''}</option>)}</select></Label></div>}
    {Object.entries({experiencias:'Experiências profissionais',habilidades:'Habilidades e cursos'}).map(([k,l])=><div style={{marginTop:16}} key={k}><Label label={l}><textarea style={input} rows={4} maxLength={k==='experiencias'?5000:2000} value={form[k]||''} onChange={e=>mudar(k,e.target.value)} /></Label></div>)}
    {token&&<div style={{marginTop:16}}><Label label="Substituir currículo PDF (até 5 MB)"><input style={input} disabled={busy} type="file" accept="application/pdf,.pdf" onChange={e=>atualizarPDF(e.target.files?.[0])}/></Label></div>}
    {!token&&<><div style={{marginTop:16}}><Label label="Currículo PDF (opcional, até 5 MB)"><input style={input} type="file" accept="application/pdf,.pdf" onChange={e=>analisarPDF(e.target.files?.[0])}/></Label></div>
     {extrai&&<p>Lendo texto do PDF...</p>}
     {!!sugestoes&&<details style={{marginTop:12,background:'#faf1f5',padding:12,borderRadius:9}}><summary>Prévia de texto extraído — confira as informações antes de enviar</summary><p style={{fontSize:13,overflowWrap:'anywhere',whiteSpace:'pre-wrap'}}>{sugestoes}</p><button type="button" onClick={()=>mudar('experiencias',sugestoes)} style={{padding:10}}>Usar texto em Experiências</button></details>}
     <div aria-hidden="true" style={{position:'absolute',left:-9999}}><input value={website} tabIndex={-1} onChange={e=>setWebsite(e.target.value)} autoComplete="off"/></div>
     <label style={{display:'flex',gap:10,alignItems:'flex-start',margin:'20px 0',fontSize:13,lineHeight:1.6}}><input type="checkbox" checked={consentimento} onChange={e=>setConsentimento(e.target.checked)}/> Autorizo a AVANTE a armazenar e utilizar os dados fornecidos para recrutamento e contato sobre oportunidades profissionais. Sei que posso atualizar ou excluir meu cadastro pelo link privado entregue após a inscrição.</label>
    </>}
    <div style={{display:'flex',gap:10,flexWrap:'wrap',marginTop:18}}>
     <button type="button" disabled={busy||(!token&&!consentimento)||!form.nome.trim()||(!form.email.trim()&&!form.telefone.trim())} onClick={enviar} style={{border:0,borderRadius:10,padding:'12px 20px',fontWeight:800,background:'#bd1659',color:'#fff',cursor:'pointer'}}>{busy?'Aguarde...':token?'Atualizar cadastro':'Enviar inscrição'}</button>
     {token&&<button type="button" disabled={busy} onClick={excluir} style={{background:'#fff',color:'#aa1730',border:'1px solid #edb3c4',padding:'12px 20px',borderRadius:10}}>Excluir meus dados</button>}
    </div>
    {token&&<p style={{fontSize:12,color:'#705d66'}}>Guarde este endereço privado para alterar ou excluir seu cadastro. Não compartilhe seu link com outras pessoas.</p>}
   </section>
  </div>
 </main>
}