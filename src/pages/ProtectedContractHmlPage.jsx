import {useRef,useState} from 'react'
import {createProtectedContractClient,protectedContractHmlEnabled} from '../services/protectedContractHml'
import './ManualContractHmlPage.css'
import AdminBindingHmlPanel from './AdminBindingHmlPanel'

export default function ProtectedContractHmlPage(){
 const [id,setId]=useState(''),[digest,setDigest]=useState(''),[file,setFile]=useState(null),[attested,setAttested]=useState(false)
 const [downloaded,setDownloaded]=useState(''),[checked,setChecked]=useState(false),[reviewed,setReviewed]=useState(false)
 const [evidenceHash,setEvidenceHash]=useState(''),[validator,setValidator]=useState('clicksign'),[result,setResult]=useState('inconclusive')
 const [diagnostic,setDiagnostic]=useState(null),[notice,setNotice]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false)
 const lock=useRef(false)
 const enabled=protectedContractHmlEnabled()
 const valid=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(id)&&/^[a-f0-9]{64}$/.test(digest)
 function reset(){setDownloaded('');setChecked(false);setReviewed(false);setDiagnostic(null);setEvidenceHash('');setResult('inconclusive')}
 async function run(fn){
  if(lock.current)return
  lock.current=true;setBusy(true);setError('');setNotice('')
  try{await fn(createProtectedContractClient())}catch(e){setError(e.message||'Operação protegida bloqueada.')}finally{lock.current=false;setBusy(false)}
 }
 if(!enabled)return <p role="alert">Módulo protegido disponível exclusivamente em homologação.</p>
 return <main className="manual-contract-hml">
  <header><small>AVANTE CX / Homologação protegida</small><h1>Contratos protegidos</h1><p>Importação criptografada, revisão independente e consulta da Central.</p></header>
  <aside role="status" className="manual-hml-warning">SOMENTE DADOS FICTÍCIOS. Nenhum envio pelo WhatsApp é permitido.</aside>
  {error&&<p role="alert" className="error-box">{error}</p>}
  {notice&&<p role="status" className="manual-hml-success">{notice}</p>}
  <section className="manual-hml-panel"><h2>1. Importação de teste</h2>
   <p>Contrato: CONT_FIXTURE · Cliente: CLI_FIXTURE</p>
   <label>PDF fictício assinado<input type="file" accept="application/pdf,.pdf" disabled={busy} onChange={e=>{setFile(e.target.files?.[0]||null);setAttested(false)}}/></label>
   <label className="manual-hml-check"><input type="checkbox" checked={attested} disabled={busy} onChange={e=>setAttested(e.target.checked)}/>Confirmo que o PDF é exclusivamente fictício.</label>
   <button disabled={busy||!file||!attested} onClick={()=>run(async c=>{const r=await c.intake('CONT_FIXTURE','CLI_FIXTURE',file,true);reset();setId(r.documentId);setDigest(r.pdfSha256);setFile(null);setAttested(false);setNotice('Importação protegida registrada. Outro operador deve revisar.')})}>Importar PDF protegido</button>
  </section>
  <section className="manual-hml-panel"><h2>2. Referência e revisão independente</h2>
   <label>Identificador do documento<input value={id} disabled={busy} onChange={e=>{reset();setId(e.target.value.trim())}}/></label>
   <label>SHA-256 do documento<input value={digest} disabled={busy} onChange={e=>{reset();setDigest(e.target.value.trim())}}/></label>
   <p>Utilize as referências do registro de teste. O importador não pode revisar o próprio documento.</p>
   <button disabled={busy||!valid} onClick={()=>run(async c=>{const blob=await c.download(id);const url=URL.createObjectURL(blob);const a=document.createElement('a');try{a.href=url;a.download='contrato-assinado-hml.pdf';document.body.appendChild(a);a.click();setDownloaded(id+':'+digest)}finally{a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)}})}>Baixar PDF para revisão</button>
   <label className="manual-hml-check"><input type="checkbox" checked={checked} disabled={busy||downloaded!==id+':'+digest} onChange={e=>setChecked(e.target.checked)}/>Conferi o documento e o vínculo cadastral.</label>
   <div className="manual-hml-actions">
    <button disabled={busy||!valid||!checked||downloaded!==id+':'+digest} onClick={()=>run(async c=>{await c.review(id,digest,'matched_pending_trust');setReviewed(true);setNotice('Revisão registrada; confiança histórica pendente.')})}>Registrar revisão</button>
    <button disabled={busy||!valid||!checked||downloaded!==id+':'+digest} onClick={()=>run(async c=>{await c.review(id,digest,'rejected');setReviewed(false);setDiagnostic(null);setNotice('Documento rejeitado.')})}>Rejeitar documento</button>
   </div>
  </section>
  <section className="manual-hml-panel"><h2>3. Evidência de validação fictícia</h2>
   <label>SHA-256 da evidência<input value={evidenceHash} disabled={busy} onChange={e=>{setEvidenceHash(e.target.value.trim());setDiagnostic(null)}}/></label>
   <label>Validador<select value={validator} disabled={busy} onChange={e=>setValidator(e.target.value)}><option value="clicksign">Clicksign</option><option value="iti">ITI</option></select></label>
   <label>Resultado observado<select value={result} disabled={busy} onChange={e=>setResult(e.target.value)}><option value="inconclusive">Inconclusivo</option><option value="positive">Positivo</option><option value="negative">Negativo</option></select></label>
   <button disabled={busy||!valid||!reviewed||!/^[a-f0-9]{64}$/.test(evidenceHash)} onClick={()=>run(async c=>{await c.evidence(id,digest,{evidenceSha256:evidenceHash,validator,observedAt:new Date().toISOString(),observedResult:result});setDiagnostic(null);setNotice('Observação registrada em HML; não comprova confiança histórica.')})}>Registrar evidência de teste</button>
  </section>
  <section className="manual-hml-panel"><h2>4. Consulta de autorização</h2>
   <button disabled={busy||!valid} onClick={()=>run(async c=>{setDiagnostic(null);setDiagnostic(await c.authorization(id,digest))})}>Consultar Central protegida</button>
   {diagnostic&&<div role="status"><p>Consentimento do canal: {diagnostic.channelConsentVerified?'Conferido':'Pendente'}</p><p>STOP: {diagnostic.suppressed?'Bloqueado':'Sem bloqueio nesta consulta'}</p><p>Autorização específica: {diagnostic.attachmentAuthorizationVerified?'Conferida em teste':'Pendente ou bloqueada'}</p></div>}
   <p>Consulta não autoriza disparos.</p><button disabled>Enviar pelo WhatsApp (bloqueado)</button>
  </section>
  <AdminBindingHmlPanel/>
 </main>
}
