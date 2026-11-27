import { useEffect, useRef, useState } from 'react'
import { listManualContracts, listManualImports, uploadManualPdf, downloadManualPdf, reviewManualImport, manualContractHmlEnabled } from '../services/manualContractHml'
import './ManualContractHmlPage.css'

const errors={
 invalid_pdf:'O arquivo não é um PDF válido.',
 signature_unverified:'Não foi possível confirmar a integridade criptográfica da assinatura.',
 crm_ownership_unverified:'O contrato não corresponde ao cadastro ativo do cliente.',
 import_conflict_or_ownership_changed:'O documento já está vinculado a outro contrato ou o cadastro mudou.',
 review_conflict_or_ownership_changed:'Revisão não aceita: confira o vínculo e a necessidade de outro operador.',
 manual_hml_forbidden:'Seu usuário não está autorizado neste ambiente.'
}
const message=e=>errors[e?.data?.reason]||e?.message||'Operação indisponível.'
export default function ManualContractHmlPage(){
 const enabled=manualContractHmlEnabled()
 const [contracts,setContracts]=useState([]),[selected,setSelected]=useState(''),[imports,setImports]=useState([])
 const [file,setFile]=useState(null),[attested,setAttested]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('')
 const [reviewId,setReviewId]=useState(''),[checked,setChecked]=useState(false),[downloaded,setDownloaded]=useState('')
 const input=useRef(null),request=useRef(0),lock=useRef(false)
 const current=contracts.find(x=>x.id_contrato===selected)
 useEffect(()=>{
  if(!enabled)return
  let active=true
  listManualContracts().then(r=>{if(active)setContracts(r.contracts||[])}).catch(e=>{if(active)setError(message(e))})
  return ()=>{active=false}
 },[enabled])
 async function refresh(row){
  const seq=++request.current
  const result=await listManualImports(row.id_contrato,row.id_cliente)
  if(seq===request.current)setImports(result.imports||[])
 }
 useEffect(()=>{
  setImports([]);setFile(null);setAttested(false);setReviewId('');setDownloaded('');setChecked(false)
  if(input.current)input.current.value=''
  if(current)refresh(current).catch(e=>setError(message(e)))
  return ()=>{request.current++}
 },[selected])
 async function run(fn){
  if(lock.current)return
  lock.current=true;setBusy(true);setError('');setNotice('')
  try{await fn()}catch(e){setError(message(e))}finally{lock.current=false;setBusy(false)}
 }
 function upload(e){
  e.preventDefault()
  if(!current||!file||!attested)return
  run(async()=>{const r=await uploadManualPdf(current.id_contrato,current.id_cliente,file,attested)
   setNotice(r.duplicate?'Documento já registrado.':'Documento importado. Aguarda revisão independente.')
   setFile(null);setAttested(false);if(input.current)input.current.value='';await refresh(current)})
 }
 const review=imports.find(x=>x.import_id===reviewId)
 function submitReview(decision){
  if(!review||!checked||downloaded!==review.import_id||review.own_import||review.decision)return
  run(async()=>{await reviewManualImport(review.import_id,review.pdf_sha256,decision);setNotice('Revisão registrada. O envio continua bloqueado.');setReviewId('');setChecked(false);setDownloaded('');await refresh(current)})
 }
 if(!enabled)return <div className="error-box">Módulo disponível exclusivamente na homologação isolada.</div>
 return <main className="manual-contract-hml">
  <header><small>AVANTE CX / Homologação</small><h1>Contratos assinados</h1><p>Importação manual, conferência e revisão independente.</p></header>
  <aside role="status" className="manual-hml-warning">AMBIENTE DE TESTE — somente documentos fictícios. Envio pelo WhatsApp desabilitado.</aside>
  {error&&<p role="alert" className="error-box">{error}</p>}{notice&&<p role="status" className="manual-hml-success">{notice}</p>}
  <section className="manual-hml-panel"><h2>1. Selecionar contrato</h2>
   <label>Contrato / cliente de teste<select value={selected} disabled={busy} onChange={e=>{setError('');setNotice('');setSelected(e.target.value)}}>
    <option value="">Selecione...</option>{contracts.map(c=><option key={c.id_contrato} value={c.id_contrato}>{c.id_contrato} — {c.id_cliente}</option>)}
   </select></label>
   {!contracts.length&&<p>Nenhum contrato fictício disponível. Verifique a configuração da homologação.</p>}
  </section>
  {current&&<>
   <form onSubmit={upload} className="manual-hml-panel"><h2>2. Importar PDF assinado</h2>
    <label>Documento PDF (até 10 MB)<input ref={input} type="file" accept="application/pdf,.pdf" disabled={busy} onChange={e=>{setFile(e.target.files?.[0]||null);setAttested(false)}}/></label>
    <label className="manual-hml-check"><input type="checkbox" checked={attested} disabled={busy} onChange={e=>setAttested(e.target.checked)}/> Declaro que este é um PDF fictício e assinado, correspondente ao contrato selecionado.</label>
    <button disabled={busy||!file||!attested} type="submit">{busy?'Processando...':'Importar e validar PDF'}</button>
   </form>
   <section className="manual-hml-panel"><h2>3. Importações e revisão</h2>
    {!imports.length?<p>Nenhum documento importado.</p>:imports.map(i=><article className="manual-hml-item" key={i.import_id}>
     <strong>{i.decision==='rejected'?'Rejeitado':i.decision==='matched_pending_trust'?'Conferido — confiança pendente':'Aguardando revisão independente'}</strong>
     <p>{i.signature_valid?'Integridade criptográfica confirmada':'Assinatura não confirmada'} · {Math.ceil(i.pdf_size/1024)} KB</p>
     <small>SHA-256: <span className="manual-hml-digest">{i.pdf_sha256}</span></small>
     <div className="manual-hml-actions">
      <button disabled={busy} onClick={()=>run(async()=>{await downloadManualPdf(i.import_id);setDownloaded(i.import_id)})}>Baixar PDF conferido</button>
      {!i.own_import&&!i.decision&&<button disabled={busy} onClick={()=>{setReviewId(i.import_id);setChecked(false)}}>Revisar documento</button>}
     </div>
     {i.own_import&&!i.decision&&<p>Outro operador autorizado deverá revisar este documento.</p>}
    </article>)}
    {review&&<div className="manual-hml-review"><h3>Revisão independente</h3><p>Baixe e confira o documento, suas partes e o vínculo cadastral antes de registrar a revisão. Esta ação não confirma a confiança histórica do certificado.</p>
     <label className="manual-hml-check"><input type="checkbox" checked={checked} disabled={busy||downloaded!==review.import_id} onChange={e=>setChecked(e.target.checked)}/> Conferi o PDF deste registro.</label>
     <div className="manual-hml-actions"><button disabled={busy||!checked||downloaded!==review.import_id} onClick={()=>submitReview('matched_pending_trust')}>Registrar conferência</button><button disabled={busy||!checked||downloaded!==review.import_id} onClick={()=>submitReview('rejected')}>Rejeitar</button><button disabled={busy} onClick={()=>{setReviewId('');setChecked(false)}}>Cancelar</button></div>
    </div>}
   </section>
   <section className="manual-hml-panel"><h2>4. Notificação</h2><p>O envio permanece bloqueado. A prévia oficial da Central, a confiança histórica e a autorização do destinatário ainda exigem homologação.</p><button disabled>Enviar pelo WhatsApp (bloqueado)</button></section>
  </>}
 </main>
}
