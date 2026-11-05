import { test, expect } from '@playwright/test'
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs'

const origem='https://api-v3.avantecx.com.br'
const dados={
 '2026-10':[
  {data:'2026-10-01',minutos_previstos:480,minutos_trabalhados:480,saldo_minutos:0,status:'OK',registros:[]},
  {data:'2026-10-15',minutos_previstos:480,minutos_trabalhados:420,saldo_minutos:-60,status:'OK',registros:[]},
  {data:'2026-10-31',minutos_previstos:0,minutos_trabalhados:0,saldo_minutos:0,status:'FOLGA',registros:[]}
 ],
 '2026-11':[
  {data:'2026-11-01',minutos_previstos:0,minutos_trabalhados:0,saldo_minutos:0,status:'FOLGA',registros:[]},
  {data:'2026-11-03',minutos_previstos:480,minutos_trabalhados:480,saldo_minutos:0,status:'OK',registros:[]}
 ]
}
test.beforeEach(async ({page})=>{
 await page.addInitScript(()=>sessionStorage.setItem('avanteCxSession','token-ficticio-hml'))
 await page.route(origem+'/**',async route=>{
  const url=new URL(route.request().url())
  if(route.request().method()!=='GET')return route.fulfill({status:405,json:{erro:'Homologação somente leitura'}})
  let json
  if(url.pathname==='/auth/crm-me')json={autenticado:true,usuario:{id:'fake',perfil:'ADMINISTRADOR'}}
  else if(url.pathname==='/ponto/funcionarios')json={funcionarios:[{id:'fake-1',funcionario_id:'fake-1',nome_completo:'Colaborador Fictício',cargo:'Teste'}]}
  else if(url.pathname==='/ponto/hoje')json={registros:[],config:{ativo:true},escala_hoje:{trabalha:false},minutos_trabalhados:0,saldo_minutos:0}
  else if(url.pathname.startsWith('/ponto/escala/'))json={escala:[]}
  else if(url.pathname==='/ponto/espelho')json={dias:dados[url.searchParams.get('mes')]||[],totais:{}}
  else json={}
  await route.fulfill({status:200,json,headers:{'access-control-allow-origin':'*'}})
 })
 await page.goto('/tests/fixtures/ponto-hml.html')
 await expect(page.getByRole('heading',{name:'Ponto AVANTE • Histórico'})).toBeVisible()
 await expect(page.locator('select.search-input')).toHaveValue('fake-1')
})
async function filtrar(page,inicio,fim){
 await page.getByLabel('Data inicial do relatório').fill(inicio)
 await page.getByLabel('Data final do relatório').fill(fim)
 await expect(page.getByText('Exibindo de '+inicio.split('-').reverse().join('/')+' até '+fim.split('-').reverse().join('/')+'.')).toBeVisible()
 await expect(page.getByRole('button',{name:'Gerar PDF'})).toBeEnabled()
}
test('outubro completo: datas, totais e PDF',async ({page})=>{
 await filtrar(page,'2026-10-01','2026-10-31')
 const sec=page.getByText('Resumo por período').locator('xpath=ancestor::section[1]')
 await expect(sec.getByText('01/10/2026',{exact:true})).toBeVisible()
 await expect(sec.getByText('15/10/2026',{exact:true})).toBeVisible()
 await expect(sec.getByText('31/10/2026',{exact:true})).toBeVisible()
 await expect(sec.getByText('16h 00min')).toBeVisible()
 const [download]=await Promise.all([
  page.waitForEvent('download'),
  page.getByRole('button',{name:'Gerar PDF'}).click()
 ])
 expect(download.suggestedFilename()).toContain('2026-10-01_2026-10-31')
 const stream=await download.createReadStream(),chunks=[]
 for await (const chunk of stream)chunks.push(chunk)
 const bytes=new Uint8Array(Buffer.concat(chunks))
 const pdf=await getDocument({data:bytes,disableFontFace:true,useSystemFonts:true}).promise
 let text=''
 for(let n=1;n<=pdf.numPages;n++){const pagina=await pdf.getPage(n);const conteudo=await pagina.getTextContent();text+=conteudo.items.map(i=>i.str).join(' ')}
 expect(text).toContain('01/10/2026 a 31/10/2026')
 expect(text).toContain('15/10/2026')
})
test('recorte parcial e virada de mês; impressão fiel',async ({page,context})=>{
 await filtrar(page,'2026-10-15','2026-11-03')
 const sec=page.getByText('Resumo por período').locator('xpath=ancestor::section[1]')
 await expect(sec.getByText('01/10/2026',{exact:true})).toHaveCount(0)
 await expect(sec.getByText('15/10/2026',{exact:true})).toBeVisible()
 await expect(sec.getByText('03/11/2026',{exact:true})).toBeVisible()
 const popupP=context.waitForEvent('page')
 await page.getByRole('button',{name:'Imprimir'}).click()
 const popup=await popupP
 await popup.waitForLoadState('domcontentloaded')
 await expect(popup.locator('body')).toContainText('15/10/2026 a 03/11/2026')
 await expect(popup.locator('body')).not.toContainText('01/10/2026')
 await popup.close()
})
test('intervalo invertido bloqueia exportação',async ({page})=>{
 await page.getByLabel('Data inicial do relatório').fill('2026-11-10')
 await page.getByLabel('Data final do relatório').fill('2026-10-01')
 await expect(page.getByText(/Selecione um período válido/)).toBeVisible()
 await expect(page.getByRole('button',{name:'Gerar PDF'})).toBeDisabled()
 await expect(page.getByRole('button',{name:'Imprimir'})).toBeDisabled()
})
