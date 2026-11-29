import {test,expect} from '@playwright/test'
import {createHash} from 'node:crypto'
import {startProtectedApi} from './protected-contract-current-api.fixture.mjs'
test('browser client uses current encrypted API and actual Central authorization with STOP',async({page})=>{
 const api=await startProtectedApi()
 try{
  await page.goto('/manual-hml.html')
  const result=await page.evaluate(async({base64})=>{
   const {createProtectedContractClient}=await import('/src/services/protectedContractHml.js')
   const bytes=Uint8Array.from(atob(base64),c=>c.charCodeAt(0))
   sessionStorage.setItem('avanteCxSession','browser-fixture-importer')
   const client=createProtectedContractClient()
   const saved=await client.intake('CONT_FIXTURE','CLI_FIXTURE',new Blob([bytes],{type:'application/pdf'}),true)
   let importerBlocked=false
   try{await client.download(saved.documentId)}catch{importerBlocked=true}
   sessionStorage.setItem('avanteCxSession','browser-fixture-reviewer')
   const downloaded=new Uint8Array(await (await client.download(saved.documentId)).arrayBuffer())
   const equal=downloaded.length===bytes.length&&downloaded.every((x,i)=>x===bytes[i])
   const reviewed=await client.review(saved.documentId,saved.pdfSha256,'matched_pending_trust')
   const evidence=await client.evidence(saved.documentId,saved.pdfSha256,{evidenceSha256:'a'.repeat(64),validator:'clicksign',observedAt:new Date().toISOString(),observedResult:'positive'})
   const authorization=await client.authorization(saved.documentId,saved.pdfSha256)
   return {saved,importerBlocked,equal,reviewed,evidence,authorization,noSend:!Object.hasOwn(client,'send')}
  },{base64:api.bytes.toString('base64')})
  expect(result.saved.pdfSha256).toBe(createHash('sha256').update(api.bytes).digest('hex'))
  expect(result.importerBlocked).toBe(true);expect(result.equal).toBe(true);expect(result.noSend).toBe(true)
  expect(result.reviewed.dispatchAllowed).toBe(false);expect(result.evidence.independentlyAuthenticated).toBe(false)
  expect(result.authorization.attachmentAuthorizationVerified).toBe(false)
  const {documentId,pdfSha256}=result.saved
  await api.pool.query("INSERT INTO avante_signed_contract_authorization(subject_id,document_id,pdf_sha256,phone,authorized,evidence_ref,recorded_by,expires_at) VALUES('CLI_FIXTURE',$1,$2,'5511990000000',true,'contract-consent:fixture123','fixture-recorder',now()+interval '1 hour')",[documentId,pdfSha256])
  const check=()=>page.evaluate(async({documentId,pdfSha256})=>{const {createProtectedContractClient}=await import('/src/services/protectedContractHml.js');return createProtectedContractClient().authorization(documentId,pdfSha256)},{documentId,pdfSha256})
  expect((await check()).attachmentAuthorizationVerified).toBe(true)
  const transferInput={subjectId:'CLI_FIXTURE',documentId,pdfSha256}
  const transferred=await api.transfer(transferInput)
  expect(transferred.equals(api.bytes)).toBe(true)
  transferred.fill(0)
  await expect(api.transfer({...transferInput,pdfSha256:'b'.repeat(64)})).rejects.toThrow('protected_transfer_unavailable')
  await api.pool.query("INSERT INTO avante_suppressions(phone) VALUES('551190000000')")
  const stopped=await check();expect(stopped.suppressed).toBe(true);expect(stopped.attachmentAuthorizationVerified).toBe(false);expect(stopped.dispatchAllowed).toBe(false)
  await expect(api.transfer(transferInput)).rejects.toThrow('protected_transfer_unavailable')
  const q=await api.pool.query('SELECT ciphertext,dispatch_allowed FROM clicksign_protected_pdf')
  expect(q.rowCount).toBe(1);expect(q.rows[0].ciphertext.equals(api.bytes)).toBe(false);expect(q.rows[0].dispatch_allowed).toBe(false)
 }finally{await api.close()}
})
