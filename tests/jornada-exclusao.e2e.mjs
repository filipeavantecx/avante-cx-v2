import {test,expect} from '@playwright/test'
const api='https://api-v3.avantecx.com.br'
async function abrir(page){
 const registros=[
  {ID_ATIVIDADE:'ATI_000001',ID_CLIENTE:'CLI_A',TITULO:'TESTE',CATEGORIA:'TESTE',PRIORIDADE:'MEDIA',STATUS:'CONCLUIDO'},
  {ID_ATIVIDADE:'ATI_000002',ID_CLIENTE:'CLI_A',TITULO:'PRESERVAR',CATEGORIA:'OUTRA',PRIORIDADE:'ALTA',STATUS:'PENDENTE'},
  {ID_ATIVIDADE:'ATI_000003',ID_CLIENTE:'CLI_B',TITULO:'CLIENTE B',CATEGORIA:'OUTRA',PRIORIDADE:'ALTA',STATUS:'PENDENTE'}
 ]
 let deleted=[]
 await page.addInitScript(()=>sessionStorage.setItem('avanteCxSession','token-ficticio-sem-validade'))
 await page.route(api+'/**',async route=>{
  const url=new URL(route.request().url())
  const pathname=url.pathname
  const method=route.request().method()
  let response={},status=200
  if(pathname==='/clientes')response={clientes:[{id_cliente:'CLI_A',nome_completo:'Cliente fictício A',empresa:'Teste'},{id_cliente:'CLI_B',nome_completo:'Cliente fictício B',empresa:'Teste'}]}
  else if(pathname==='/crm-jornada/resumo/CLI_A')response={cliente:{NOME_COMPLETO:'Cliente fictício A',EMPRESA:'Teste'},jornada:{},metas:[],atividades:registros.filter(x=>x.ID_CLIENTE==='CLI_A'),sessoes:[]}
  else if(pathname==='/crm-jornada/resumo/CLI_B')response={cliente:{NOME_COMPLETO:'Cliente fictício B',EMPRESA:'Teste'},jornada:{},metas:[],atividades:registros.filter(x=>x.ID_CLIENTE==='CLI_B'),sessoes:[]}
  else if(pathname.startsWith('/crm-jornada/fases/'))response={registros:[]}
  else if(pathname.startsWith('/jornada-observacoes/'))response={observacoes:[]}
  else if(pathname.startsWith('/portal-admin/clientes/'))response={mensagens:[]}
  else if(pathname.includes('/materiais'))response={materiais:[]}
  else if(method==='DELETE'&&pathname.startsWith('/crm-jornada/atividades/')){
   const id=pathname.split('/').pop(),cliente=url.searchParams.get('cliente_id')
   deleted.push({id,cliente})
   const index=registros.findIndex(x=>x.ID_ATIVIDADE===id&&x.ID_CLIENTE===cliente)
   if(index===-1){status=404;response={erro:'Atividade não encontrada para este cliente.'}}
   else{registros.splice(index,1);response={sucesso:true,atividade_id:id}}
  }
  await route.fulfill({status,json:response,headers:{'access-control-allow-origin':'*'}})
 })
 await page.goto('/tests/jornada-exclusao.html')
 await page.getByRole('button',{name:/Cliente fictício A/}).click()
 await page.getByRole('button',{name:/Atividades \(2\)/}).click()
 await expect(page.getByText('TESTE',{exact:true}).first()).toBeVisible()
 return {registros,deleted}
}
test('recusar confirmação preserva atividades e não envia exclusão',async({page})=>{
 const d=await abrir(page)
 page.once('dialog',dialog=>dialog.dismiss())
 await page.getByRole('row').filter({hasText:'TESTE'}).getByRole('button',{name:'Excluir'}).click()
 expect(d.deleted).toHaveLength(0)
 await expect(page.getByRole('row').filter({hasText:'TESTE'})).toBeVisible()
})
test('confirmar exclui somente atividade selecionada e mantém outra do mesmo cliente',async({page})=>{
 const d=await abrir(page)
 page.once('dialog',dialog=>dialog.accept())
 await page.getByRole('row').filter({hasText:'TESTE'}).getByRole('button',{name:'Excluir'}).click()
 await expect(page.getByText('Atividade excluída com sucesso.')).toBeVisible()
 await expect(page.getByRole('button',{name:/Atividades \(1\)/})).toBeVisible()
 await expect(page.getByText('PRESERVAR',{exact:true})).toBeVisible()
 await expect(page.getByRole('row').filter({hasText:'TESTE'})).toHaveCount(0)
 expect(d.deleted).toEqual([{id:'ATI_000001',cliente:'CLI_A'}])
 expect(d.registros.map(x=>x.ID_ATIVIDADE)).toEqual(['ATI_000002','ATI_000003'])
})
test('excluir atividade de cliente B não afeta atividade de cliente A',async({page})=>{
 const d=await abrir(page)
 await page.getByRole('button',{name:/Cliente fictício B/}).click()
 await page.getByRole('button',{name:/Atividades \(1\)/}).click()
 page.once('dialog',dialog=>dialog.accept())
 await page.getByRole('row').filter({hasText:'CLIENTE B'}).getByRole('button',{name:'Excluir'}).click()
 await expect(page.getByText('Atividade excluída com sucesso.')).toBeVisible()
 expect(d.deleted).toEqual([{id:'ATI_000003',cliente:'CLI_B'}])
 expect(d.registros.map(x=>x.ID_ATIVIDADE)).toEqual(['ATI_000001','ATI_000002'])
})
