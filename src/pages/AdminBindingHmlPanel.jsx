import {useRef,useState} from 'react'
import {createAdminBindingHmlClient,validBindingScope} from '../services/adminBindingHml'
import {protectedContractHmlEnabled} from '../services/protectedContractHml'
const initial={clientRef:'CLI_FIXTURE',contractRef:'ANEXO_1',envelopeId:'',providerDocumentId:''}
export default function AdminBindingHmlPanel(){
 const [scope,setScope]=useState(initial),[preview,setPreview]=useState(null),[confirmed,setConfirmed]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[error,setError]=useState('')
 const lock=useRef(false)
 function update(key,value){setScope(s=>({...s,[key]:value.trim()}));setPreview(null);setConfirmed(false);setMessage('');setError('')}
 async function run(fn){if(lock.current)return;lock.current=true;setBusy(true);setError('');setMessage('');try{await fn(createAdminBindingHmlClient())}catch(e){setPreview(null);setConfirmed(false);setError(e.message||'Operação bloqueada.')}finally{lock.current=false;setBusy(false)}}
 if(!protectedContractHmlEnabled())return null
 return <section className="manual-hml-panel" aria-label="Vinculação administrativa fictícia">
  <h2>Vincular contrato assinado existente (homologação)</h2>
  <p>Conferir o documento da Clicksign com o anexo do CRM. Não envia mensagens nem modifica o financeiro.</p>
  {Object.entries({clientRef:'Cliente fictício',contractRef:'Referência do anexo',envelopeId:'Identificador do envelope',providerDocumentId:'Identificador do documento Clicksign'}).map(([key,label])=><label key={key}>{label}<input value={scope[key]} disabled={busy} onChange={e=>update(key,e.target.value)}/></label>)}
  <button disabled={busy||!validBindingScope(scope)} onClick={()=>run(async c=>{setPreview(null);setConfirmed(false);setPreview(await c.preview(scope))})}>Conferir vínculo</button>
  {preview&&<div>
   <p>PDF correspondente: {preview.pdfSha256}</p><p>{preview.alreadyBound?'Vínculo já existente.':'Documento conferido; vínculo ainda não registrado.'}</p>
   <label className="manual-hml-check"><input type="checkbox" checked={confirmed} disabled={busy} onChange={e=>setConfirmed(e.target.checked)}/>Confirmo que conferi o vínculo com o cliente fictício.</label>
   <button disabled={busy||!confirmed} onClick={()=>run(async c=>{const r=await c.confirm(scope,preview.previewSha256,confirmed);setPreview(null);setConfirmed(false);setMessage(r.created?'Vínculo de teste registrado.':'Vínculo já registrado; nenhum registro duplicado.')})}>Confirmar vínculo de teste</button>
  </div>}
  {message&&<p role="status">{message}</p>}{error&&<p role="alert">{error}</p>}
 </section>
}
