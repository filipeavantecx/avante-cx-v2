import {test,expect} from '@playwright/test'
import {readFile} from 'node:fs/promises'
import {startProtectedApi} from './protected-contract-current-api.fixture.mjs'
test('protected CRM UI performs separate import and review, evidence and blocked Central authorization',async({page})=>{
 const api=await startProtectedApi()
 try{
  await page.addInitScript(()=>{if(!sessionStorage.getItem('avanteCxSession'))sessionStorage.setItem('avanteCxSession','browser-fixture-importer')})
  await page.goto('/tests/protected-contract-ui.fixture.html')
  await expect(page.getByRole('heading',{name:'Contratos protegidos',exact:true})).toBeVisible()
  await page.getByLabel('PDF fictício assinado').setInputFiles({name:'fixture.pdf',mimeType:'application/pdf',buffer:api.bytes})
  await page.getByLabel('Confirmo que o PDF é exclusivamente fictício.').check()
  await page.getByRole('button',{name:'Importar PDF protegido'}).click()
  await expect(page.getByText('Importação protegida registrada. Outro operador deve revisar.')).toBeVisible()
  const id=await page.getByLabel('Identificador do documento').inputValue()
  const digest=await page.getByLabel('SHA-256 do documento').inputValue()
  await page.getByRole('button',{name:'Baixar PDF para revisão'}).click()
  await expect(page.getByText('Operação protegida bloqueada pela API.')).toBeVisible()
  await page.evaluate(()=>sessionStorage.setItem('avanteCxSession','browser-fixture-reviewer'))
  await page.reload()
  await page.getByLabel('Identificador do documento').fill(id);await page.getByLabel('SHA-256 do documento').fill(digest)
  await expect(page.getByRole('button',{name:'Registrar revisão',exact:true})).toBeDisabled()
  const download=page.waitForEvent('download');await page.getByRole('button',{name:'Baixar PDF para revisão'}).click();const d=await download
  expect(await readFile(await d.path())).toEqual(api.bytes)
  await page.getByLabel('Conferi o documento e o vínculo cadastral.').check()
  await page.getByRole('button',{name:'Registrar revisão',exact:true}).click()
  await expect(page.getByText('Revisão registrada; confiança histórica pendente.')).toBeVisible()
  await page.getByLabel('SHA-256 da evidência').fill('a'.repeat(64));await page.getByLabel('Resultado observado').selectOption('positive')
  await page.getByRole('button',{name:'Registrar evidência de teste'}).click()
  await expect(page.getByText('Observação registrada em HML; não comprova confiança histórica.')).toBeVisible()
  const check=()=>page.getByRole('button',{name:'Consultar Central protegida'}).click()
  await check();await expect(page.getByText('Autorização específica: Pendente ou bloqueada')).toBeVisible()
  await api.pool.query("INSERT INTO avante_signed_contract_authorization(subject_id,document_id,pdf_sha256,phone,authorized,evidence_ref,recorded_by,expires_at) VALUES('CLI_FIXTURE',$1,$2,'5511990000000',true,'contract-consent:fixture123','fixture-recorder',now()+interval '1 hour')",[id,digest])
  await check();await expect(page.getByText('Autorização específica: Conferida em teste')).toBeVisible()
  await api.pool.query("INSERT INTO avante_suppressions(phone) VALUES('551190000000')")
  await check();await expect(page.getByText('STOP: Bloqueado')).toBeVisible()
  await expect(page.getByText('Autorização específica: Pendente ou bloqueada')).toBeVisible()
  await expect(page.getByRole('button',{name:'Enviar pelo WhatsApp (bloqueado)'})).toBeDisabled()
 }finally{await api.close()}
})


test('binding panel requires explicit review and invalidates a changed preview (synthetic API responses)',async({page})=>{
 const scope={clientRef:'CLI_FIXTURE',contractRef:'ANEXO_1',envelopeId:'00000000-0000-4000-8000-000000000001',providerDocumentId:'00000000-0000-4000-8000-000000000002'}
 let previews=0,confirms=0
 await page.addInitScript(()=>sessionStorage.setItem('avanteCxSession','browser-fixture-admin'))
 await page.route('**/clicksign-admin-binding-hml/**',async route=>{
  const req=route.request(),data=req.postDataJSON()
  expect(req.headers().authorization).toBe('Bearer browser-fixture-admin')
  expect(data.scope).toEqual(scope)
  if(req.url().endsWith('/preview')){
   previews++
   await route.fulfill({status:200,json:{ok:true,pdfSha256:'a'.repeat(64),previewSha256:'b'.repeat(64),alreadyBound:false,dispatchAllowed:false}})
  }else{
   confirms++
   expect(data.confirmedByOperator).toBe(true)
   expect(data.confirmedPreview).toBe('b'.repeat(64))
   await route.fulfill({status:200,json:{ok:true,created:true,dispatchAllowed:false}})
  }
 })
 await page.goto('/tests/protected-contract-ui.fixture.html')
 const panel=page.getByRole('region',{name:'Vinculação administrativa fictícia'})
 const check=panel.getByRole('button',{name:'Conferir vínculo',exact:true})
 await expect(check).toBeDisabled()
 await panel.getByLabel('Identificador do envelope',{exact:true}).fill(scope.envelopeId)
 await panel.getByLabel('Código Clicksign do PDF assinado',{exact:true}).fill(scope.providerDocumentId)
 await check.click()
 const confirm=panel.getByRole('button',{name:'Confirmar vínculo de teste',exact:true})
 await expect(confirm).toBeDisabled()
 await panel.getByLabel('Confirmo que conferi o vínculo com o cliente fictício.').check()
 await expect(confirm).toBeEnabled()
 await panel.getByLabel('Referência do anexo').fill('ANEXO_2')
 await expect(confirm).toHaveCount(0)
 await panel.getByLabel('Referência do anexo').fill(scope.contractRef)
 await check.click()
 await expect(confirm).toBeDisabled()
 await panel.getByLabel('Confirmo que conferi o vínculo com o cliente fictício.').check()
 await confirm.click()
 await expect(panel.getByText('Vínculo de teste registrado.')).toBeVisible()
 expect(previews).toBe(2)
 expect(confirms).toBe(1)
})
