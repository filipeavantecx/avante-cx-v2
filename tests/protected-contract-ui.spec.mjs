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
