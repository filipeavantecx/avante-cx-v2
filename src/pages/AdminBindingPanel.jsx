import {useEffect,useRef,useState} from 'react'
import {createAdminBindingClient,validBindingScope} from '../services/adminBinding'
import {useAuth} from '../context/AuthContext'

const client=createAdminBindingClient()
const errors={
 attachment_unverified:'O anexo selecionado não pôde ser validado.',
 attachment_digest_mismatch:'O SHA-256 do arquivo difere do PDF autorizado.',
 attachment_owner_unverified:'Não foi possível comprovar que o anexo pertence ao cliente.',
 binding_conflict:'O anexo ou o documento já está vinculado a outro registro.',
 existing_binding_audit_unverified:'O vínculo existente precisa de conferência da auditoria.',
 provider_pdf_unverified:'A Clicksign não confirmou a correspondência do PDF assinado.',
 preview_changed:'A conferência deixou de corresponder aos dados. Confira novamente.',
 administrator_required:'Sua sessão não tem permissão para vincular este contrato.'
}

export default function AdminBindingPanel({clientRef,attachments}){
 const {user}=useAuth()
 const allowed=['ADMINISTRADOR','GESTOR'].includes(String(user?.perfil||'').trim().toUpperCase())
 const [contractRef,setContractRef]=useState(null)
 useEffect(()=>{
  setContractRef(null)
  if(!allowed||!clientRef)return
  const controller=new AbortController()
  client.availability(clientRef,controller.signal).then(ref=>{
   if(!controller.signal.aborted)setContractRef(ref)
  }).catch(()=>{})
  return ()=>controller.abort()
 },[allowed,clientRef,user?.id])
 const attachment=contractRef&&attachments.find(item=>'ANEXO_'+(item.id||item.id_anexo)===contractRef)
 if(!allowed||!attachment)return null
 return <BindingForm key={contractRef} clientRef={clientRef} contractRef={contractRef} attachment={attachment}/>
}

function BindingForm({clientRef,contractRef,attachment}){
 const [ids,setIds]=useState({envelopeId:'',providerDocumentId:''})
 const [preview,setPreview]=useState(null)
 const [confirmed,setConfirmed]=useState(false)
 const [busy,setBusy]=useState(false)
 const [message,setMessage]=useState('')
 const [error,setError]=useState('')
 const lock=useRef(false)
 const scope={clientRef,contractRef,...ids}
 const attachmentName=attachment.nome_original||attachment.nome_arquivo||attachment.nome||contractRef

 function update(key,value){
  setIds(current=>({...current,[key]:value.trim()}))
  setPreview(null)
  setConfirmed(false)
  setMessage('')
  setError('')
 }

 async function run(operation){
  if(lock.current)return
  lock.current=true
  setBusy(true)
  setConfirmed(false)
  setMessage('')
  setError('')
  try{await operation()}
  catch(error){
   setPreview(null)
   setError(errors[error.data?.reason]||(error.status===401?error.message:'Não foi possível concluir a operação. Confira os dados e tente novamente.'))
  }finally{
   lock.current=false
   setBusy(false)
  }
 }

 return <details className="client-files-section">
  <summary>Vincular contrato assinado na Clicksign</summary>
  <p>{attachmentName} ({contractRef})</p>
  <div className="client-detail-grid">
   <label>Identificador do envelope
    <input value={ids.envelopeId} maxLength={36} disabled={busy} onChange={e=>update('envelopeId',e.target.value)}/>
   </label>
   <label>Identificador do documento
    <input value={ids.providerDocumentId} maxLength={36} disabled={busy} onChange={e=>update('providerDocumentId',e.target.value)}/>
   </label>
  </div>
  <button className="secondary-button" type="button" disabled={busy||!validBindingScope(scope)} onClick={()=>run(async()=>{
   setPreview(null)
   setPreview(await client.preview(scope))
  })}>Conferir PDF</button>
  {preview&&<div>
   <p style={{overflowWrap:'anywhere'}}>SHA-256 do PDF conferido <code>{preview.pdfSha256}</code></p>
   {preview.alreadyBound?<p role="status">Vínculo já registrado e auditado.</p>:<>
    <label><input type="checkbox" checked={confirmed} disabled={busy} onChange={e=>setConfirmed(e.target.checked)}/> Confirmo que conferi o vínculo deste PDF com o cliente.</label>
    <button className="primary-button" type="button" disabled={busy||!confirmed} onClick={()=>run(async()=>{
     const result=await client.confirm(scope,preview.previewSha256,confirmed)
     setPreview(null)
     setMessage(result.created?'Vínculo registrado com auditoria.':'Vínculo já registrado e auditado.')
    })}>Confirmar vínculo</button>
   </>}
  </div>}
  {message&&<p role="status">{message}</p>}
  {error&&<p role="alert">{error}</p>}
 </details>
}
