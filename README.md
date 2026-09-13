# AVANTE CX 2.0 — Frontend

Primeiro esqueleto da versão 2.0 sem Apps Script no frontend.

## O que já existe
- React + Vite
- Login direto em `POST /auth/crm-login`
- Validação de sessão em `GET /auth/crm-me`
- Dashboard em `GET /auth/crm-dashboard`
- JWT armazenado em sessionStorage/localStorage
- Rotas protegidas
- Layout AVANTE preto/rosa
- Menu completo preparado para os módulos

## API
Por padrão:
`https://avante-cx-api-production.up.railway.app`

Pode ser sobrescrita em `.env`:
`VITE_AVANTE_API_BASE=...`

## Rodar localmente
```bash
npm install
npm run dev
```

## Build
```bash
npm run build
```

## Railway
Criar um serviço separado para este frontend, sem alterar a API atual.

Build command:
`npm install && npm run build`

Para servir a pasta `dist`, uma opção simples é adicionar um servidor estático
ou usar um host de frontend. Na próxima etapa podemos preparar o deploy exato
no Railway e o subdomínio de teste.

## Regra de implantação
Não apontar `app.avantecx.com.br` para a v2.0 ainda.
Primeiro publicar em ambiente separado e validar login + dashboard.


## Railway - Etapa 2
- Build: `npm install && npm run build`
- Start: `npm start`
- Healthcheck: `/`
- Usa automaticamente a variável `PORT` do Railway.
- Criar serviço separado do backend/API existente.
