import {test,expect} from '@playwright/test'
import {createHash} from 'node:crypto'
import {readFile} from 'node:fs/promises'
import {startManualApi} from './manual-contract-real-api.fixture.mjs'
test('browser, actual backend and PostgreSQL: import, review, blocked preview',async({page})=>{
 const api=await startManualApi()
 try{
  await page.addInitScript(()=>{if(!sessionStorage.getItem('avanteCxSession'))sessionStorage.setItem('avanteCxSession','browser-fixture-importer')})
  await page.goto('/contratos-assinados-hml')
  await expect(page.getByRole('heading',{name:'Contratos assinados'})).toBeVisible()
  await page.getByLabel('Contrato / cliente de teste').selectOption('CONT_FIXTURE')
  await page.getByLabel('Documento PDF (até 10 MB)').setInputFiles({name:'fixture-assinado.pdf',mimeType:'application/pdf',buffer:api.bytes})
  await page.getByLabel('Declaro que este é um PDF fictício').check()
  await page.getByRole('button',{name:'Importar e validar PDF'}).click()
  await expect(page.getByText('Documento importado. Aguarda revisão independente.')).toBeVisible()
  await expect(page.getByRole('button',{name:'Revisar documento'})).toHaveCount(0)
  await expect(page.getByRole('button',{name:'Preparar prévia de WhatsApp'})).toHaveCount(0)
  await page.evaluate(()=>sessionStorage.setItem('avanteCxSession','browser-fixture-reviewer'))
  await page.reload()
  await page.getByLabel('Contrato / cliente de teste').selectOption('CONT_FIXTURE')
  await page.getByRole('button',{name:'Revisar documento'}).click()
  await expect(page.getByRole('button',{name:'Registrar conferência'})).toBeDisabled()
  const download=page.waitForEvent('download')
  await page.getByRole('button',{name:'Baixar PDF conferido'}).click()
  const d=await download
  expect(await readFile(await d.path())).toEqual(api.bytes)
  await page.getByLabel('Conferi o PDF deste registro.').check()
  await page.getByRole('button',{name:'Registrar conferência'}).click()
  await expect(page.getByText('Conferido — confiança pendente')).toBeVisible()
  await page.getByRole('button',{name:'Preparar prévia de WhatsApp'}).click()
  await expect(page.getByText('Prévia fictícia · não será enviada')).toBeVisible()
  await expect(page.getByRole('button',{name:'Enviar pelo WhatsApp (bloqueado)'})).toBeDisabled()
  await page.getByRole('button',{name:'Conferir autorizações'}).click()
  await expect(page.getByText('Consentimento do canal: Conferido',{exact:true})).toBeVisible()
  await expect(page.getByText('Autorização específica do PDF: Pendente ou bloqueada',{exact:true})).toBeVisible()
  const imported=(await api.client.query('SELECT import_id,pdf_sha256 FROM clicksign_v3_manual_import')).rows[0]
  await api.client.query("INSERT INTO avante_signed_contract_authorization_hml(subject_id,import_id,pdf_sha256,phone,authorized,evidence_ref) VALUES('CLI_FIXTURE',$1,$2,'5511990000000',true,'fixture:proof12345')",[imported.import_id,imported.pdf_sha256])
  await page.getByRole('button',{name:'Conferir autorizações'}).click()
  await expect(page.getByText('Autorização específica do PDF: Conferida em teste',{exact:true})).toBeVisible()
  await api.client.query("INSERT INTO avante_suppressions VALUES('551190000000')")
  await page.getByRole('button',{name:'Conferir autorizações'}).click()
  await expect(page.getByText('STOP na Central: Bloqueado',{exact:true})).toBeVisible()
  await expect(page.getByText('Autorização específica do PDF: Pendente ou bloqueada',{exact:true})).toBeVisible()
  await expect(page.getByRole('button',{name:'Enviar pelo WhatsApp (bloqueado)'})).toBeDisabled()
  const r=await api.client.query('SELECT i.pdf_bytes,i.pdf_sha256,i.signature_valid,i.dispatch_allowed,i.imported_by,r.reviewed_by,r.decision,r.dispatch_allowed AS review_dispatch FROM clicksign_v3_manual_import i JOIN clicksign_v3_manual_review r USING(import_id)')
  expect(r.rowCount).toBe(1);expect(r.rows[0].pdf_bytes).toEqual(api.bytes);expect(r.rows[0].pdf_sha256).toBe(createHash('sha256').update(api.bytes).digest('hex'))
  expect(r.rows[0]).toMatchObject({signature_valid:true,dispatch_allowed:false,review_dispatch:false,imported_by:'importer',reviewed_by:'reviewer',decision:'matched_pending_trust'})
 }finally{await api.close()}
})
