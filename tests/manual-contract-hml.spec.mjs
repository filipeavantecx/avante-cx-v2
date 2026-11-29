import {test,expect} from '@playwright/test'
test('manual HML screen permits import, independent review and preview without dispatch',async({page})=>{
 const api='http://127.0.0.1:8765',id='12345678-1234-1234-1234-123456789abc',digest='a'.repeat(64)
 let actor='importer',uploaded=false,reviewed=false,uploadCount=0,previewCount=0
 const bytes=Buffer.from('%PDF-1.7\nfixture browser bytes\n%%EOF\n')
 await page.addInitScript(()=>sessionStorage.setItem('avanteCxSession','browser-fixture-session'))
 await page.route(api+'/**',async route=>{
  const req=route.request(),path=new URL(req.url()).pathname,method=req.method()
  const cors={'access-control-allow-origin':'http://127.0.0.1:5173','access-control-allow-methods':'GET,POST,OPTIONS','access-control-allow-headers':'authorization,content-type,x-manual-attested'}
  const json=(body,status=200)=>route.fulfill({status,headers:cors,contentType:'application/json',body:JSON.stringify(body)})
  if(method==='OPTIONS')return route.fulfill({status:204,headers:cors})
  if(path==='/auth/crm-me')return json({autenticado:true,usuario:{id:actor,nome:'Operador fictício',perfil:'GESTOR',permissoes:{}}})
  if(!path.startsWith('/clicksign-manual-hml'))return json({})
  expect(req.headers().authorization).toBe('Bearer browser-fixture-session')
  if(path.endsWith('/contracts'))return json({ok:true,contracts:[{id_contrato:'CONT_FIXTURE',id_cliente:'CLI_FIXTURE'}],dispatchAllowed:false})
  if(path.endsWith('/imports'))return json({ok:true,imports:uploaded?[{import_id:id,pdf_sha256:digest,pdf_size:bytes.length,signature_valid:true,own_import:actor==='importer',decision:reviewed?'matched_pending_trust':null}]:[],dispatchAllowed:false})
  if(path.endsWith('/contracts/CONT_FIXTURE/CLI_FIXTURE')&&method==='POST'){
   expect(req.headers()['x-manual-attested']).toBe('true');expect(req.headers()['content-type']).toBe('application/pdf')
   expect(req.postDataBuffer()).toEqual(bytes);uploaded=true;uploadCount++
   return json({ok:true,duplicate:false,importId:id,dispatchAllowed:false},201)
  }
  if(path.endsWith('/pdf'))return route.fulfill({status:200,headers:{...cors,'content-disposition':'attachment; filename="contrato-hml.pdf"'},contentType:'application/pdf',body:bytes})
  if(path.endsWith('/review')&&method==='POST'){
   expect(actor).toBe('reviewer');expect(req.postDataJSON()).toEqual({confirmedDigest:digest,decision:'matched_pending_trust'});reviewed=true
   return json({ok:true,dispatchAllowed:false},201)
  }
  if(path.endsWith('/preview')){
   expect(reviewed).toBe(true);previewCount++
   return json({ok:true,syntheticCatalog:true,officialBodyVerified:true,liveCatalogRechecked:false,bodySha256:'48d2ea7a7794a761f703d8d20bda7e890d49b85e28961a93087dcec1a1b6d148',dispatchAllowed:false,exampleText:'Olá, Cliente de teste! Segue o contrato assinado. (Mensagem fictícia de homologação.)',filename:'contrato_assinado.pdf',template:'avante_contrato_assinado_v1',language:'pt_BR'})
  }
  throw Error('Unexpected manual HML path: '+path)
 })
 await page.goto('/contratos-assinados-hml')
 await expect(page.getByRole('heading',{name:'Contratos assinados'})).toBeVisible()
 await page.getByLabel('Contrato / cliente de teste').selectOption('CONT_FIXTURE')
 const upload=page.getByRole('button',{name:'Importar e validar PDF'})
 await expect(upload).toBeDisabled()
 await page.getByLabel('Documento PDF (até 10 MB)').setInputFiles({name:'fixture.pdf',mimeType:'application/pdf',buffer:bytes})
 await expect(upload).toBeDisabled()
 await page.getByLabel('Declaro que este é um PDF fictício').check()
 await upload.click()
 await expect(page.getByText('Documento importado. Aguarda revisão independente.')).toBeVisible()
 await expect(page.getByRole('button',{name:'Revisar documento'})).toHaveCount(0)
 await expect(page.getByRole('button',{name:'Preparar prévia de WhatsApp'})).toHaveCount(0)
 actor='reviewer';await page.reload()
 await page.getByLabel('Contrato / cliente de teste').selectOption('CONT_FIXTURE')
 await page.getByRole('button',{name:'Revisar documento'}).click()
 await expect(page.getByRole('button',{name:'Registrar conferência'})).toBeDisabled()
 const download=page.waitForEvent('download')
 await page.getByRole('button',{name:'Baixar PDF conferido'}).click();await download
 await page.getByLabel('Conferi o PDF deste registro.').check()
 await page.getByRole('button',{name:'Registrar conferência'}).click()
 await expect(page.getByText('Conferido — confiança pendente')).toBeVisible()
 await page.getByRole('button',{name:'Preparar prévia de WhatsApp'}).click()
 await expect(page.getByText('Prévia fictícia · não será enviada')).toBeVisible()
 await expect(page.getByRole('button',{name:'Enviar pelo WhatsApp (bloqueado)'})).toBeDisabled()
 expect(uploadCount).toBe(1);expect(previewCount).toBe(1)
})
