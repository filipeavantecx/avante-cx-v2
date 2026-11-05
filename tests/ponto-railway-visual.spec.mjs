import {test,expect} from '@playwright/test'
test('página real do Railway exibe filtro e registros fictícios',async ({page})=>{
 await page.setViewportSize({width:1440,height:950})
 await page.goto('https://ponto-avante-hml-homologacao.up.railway.app/homologacao-ponto.html',{waitUntil:'domcontentloaded',timeout:45000})
 await expect(page.getByText('AMBIENTE DE HOMOLOGAÇÃO')).toBeVisible()
 await expect(page.getByRole('heading',{name:'Ponto AVANTE • Histórico'})).toBeVisible()
 await expect(page.getByText('Colaborador Fictício').last()).toBeVisible()
 await page.getByLabel('Data inicial do relatório').fill('2026-10-01')
 await page.getByLabel('Data final do relatório').fill('2026-10-31')
 await expect(page.getByText('Exibindo de 01/10/2026 até 31/10/2026.')).toBeVisible()
 await expect(page.getByRole('button',{name:'Gerar PDF'})).toBeEnabled()
 await page.screenshot({path:'artifacts/ponto-avante-railway-1440.png',fullPage:true})
})
