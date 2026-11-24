const { test, expect } = require('@playwright/test');

test('cadastro, aceite nas duas vias, edicao e revogacao com dados sinteticos', async ({page}) => {
  let cliente = null;
  let canais = { whatsapp:false, email:false };
  const consentUpdates = [];
  let created = 0, updated = 0;
  await page.addInitScript(() => sessionStorage.setItem('avanteCxSession','TOKEN_APENAS_TESTE_UI_INTERCEPTADO'));
  await page.route(/^https:\/\/api-v3\.avantecx\.com\.br\//, async route => {
    const req = route.request();
    const u = new URL(req.url());
    const path = u.pathname, method = req.method();
    const json = body => route.fulfill({status:200,contentType:'application/json',headers:{'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*','Access-Control-Allow-Methods':'GET,POST,PUT,PATCH,OPTIONS'},body:JSON.stringify(body)});
    if(method==='OPTIONS')return route.fulfill({status:204,headers:{'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*','Access-Control-Allow-Methods':'GET,POST,PUT,PATCH,OPTIONS'}});
    if(path==='/auth/crm-me')return json({autenticado:true,usuario:{id:90001,nome:'Teste automatizado',perfil:'ADMINISTRADOR',permissoes:{PODE_CLIENTES:true}}});
    if(path==='/clientes/consentimentos-comunicacao/status')return json({disponivel:true,termoVersao:'avante-comunicacoes-v1-20261124'});
    if(path==='/clientes'&&method==='GET')return json({clientes:cliente?[cliente]:[]});
    if(path==='/clientes'&&method==='POST'){
      const data=JSON.parse(req.postData()||'{}');
      cliente={id:900001,id_cliente:'CLI_QA_BROWSER',...data};created++;
      return route.fulfill({status:201,contentType:'application/json',headers:{'Access-Control-Allow-Origin':'*'},body:JSON.stringify({cliente,mensagem:'Cliente cadastrado com sucesso'})});
    }
    if(path==='/clientes/CLI_QA_BROWSER'&&method==='GET')return json({cliente});
    if(path==='/clientes/CLI_QA_BROWSER'&&method==='PUT'){
      cliente={...cliente,...JSON.parse(req.postData()||'{}')};updated++;
      return json({cliente,mensagem:'Cliente atualizado com sucesso'});
    }
    if(path==='/clientes/CLI_QA_BROWSER/consentimentos-comunicacao'&&method==='GET')return json({termoVersao:'avante-comunicacoes-v1-20261124',canais:{whatsapp:{autorizado:canais.whatsapp,registrado:true},email:{autorizado:canais.email,registrado:true}}});
    if(path==='/clientes/CLI_QA_BROWSER/consentimentos-comunicacao'&&method==='PUT'){
      const body=JSON.parse(req.postData()||'{}');
      if(body.confirmacaoTitular!==true || !body.evidenciaReferencia || body.evidenciaReferencia.length<5)
        return route.fulfill({status:400,contentType:'application/json',body:JSON.stringify({erro:'Evidencia ausente'})});
      canais={...body.canais}; consentUpdates.push(body);
      return json({mensagem:'Preferências de comunicação registradas',canais});
    }
    // Bloqueia qualquer outra chamada, inclusive operações não previstas no sistema real.
    return json({});
  });
  await page.goto('https://app.avantecx.com.br/clientes',{waitUntil:'domcontentloaded'});
  await expect(page.getByRole('heading',{name:'Clientes'})).toBeVisible({timeout:30000});
  await page.getByRole('button',{name:/Novo cliente/i}).click();
  await expect(page.getByText('Termo de ciência e comunicações')).toBeVisible();
  const ambos=page.getByLabel('Autorizo comunicações por WhatsApp e e-mail',{exact:true});
  const wa=page.getByLabel('Autoriza mensagens por WhatsApp',{exact:true});
  const email=page.getByLabel('Autoriza comunicações por e-mail',{exact:true});
  await expect(ambos).not.toBeChecked();
  await expect(wa).not.toBeChecked();
  await expect(email).not.toBeChecked();
  await page.getByLabel(/Nome completo/).fill('Cliente Sintético QA Navegador');
  await page.getByLabel('WhatsApp',{exact:true}).fill('75999827013');
  await page.getByLabel('E-mail',{exact:true}).fill('qa-consentimento@example.invalid');
  await ambos.check();
  await expect(wa).toBeChecked();await expect(email).toBeChecked();
  await page.getByLabel(/Referência do aceite/).fill('FORMULARIO_FICTICIO_QA');
  await page.getByLabel(/^Confirmo que o próprio cliente/).check();
  await page.getByRole('button',{name:'Cadastrar cliente'}).click();
  await expect(page.getByText('Cliente Sintético QA Navegador')).toBeVisible();
  expect(created).toBe(1);
  expect(consentUpdates).toHaveLength(1);
  expect(consentUpdates[0].canais).toEqual({whatsapp:true,email:true});

  await page.getByRole('button',{name:'Editar',exact:true}).click();
  await expect(ambos).toBeChecked();
  await page.getByLabel('Produto / Serviço',{exact:true}).fill('Teste de edição');
  await ambos.uncheck();
  await expect(wa).not.toBeChecked();await expect(email).not.toBeChecked();
  await page.getByLabel(/Referência do aceite/).fill('REVOGACAO_FICTICIA_QA');
  await page.getByLabel(/^Confirmo que o próprio cliente/).check();
  await page.getByRole('button',{name:'Salvar alterações'}).click();
  await expect(page.getByText('Cliente atualizado com sucesso')).toBeVisible();
  expect(updated).toBe(1);
  expect(consentUpdates).toHaveLength(2);
  expect(consentUpdates[1].canais).toEqual({whatsapp:false,email:false});
  expect(cliente.produto_servico).toBe('Teste de edição');
  console.log('AVANTE_CX_BROWSER_CONSENT_PASS creates=1 edits=1 authorizations=1 revocations=1 externalWrites=0');
});