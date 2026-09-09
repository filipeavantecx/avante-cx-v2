# AVANTE CX v2.0 — Limpeza de dados

Este pacote contém um script de limpeza preparado para o PostgreSQL da v2.0.

## O que ele faz
- Remove clientes cujo nome, razão social, nome fantasia ou e-mail estejam identificados como TEST/TESTE.
- Mantém todos os demais clientes intactos.
- Remove usuários cujo nome, login ou e-mail estejam identificados como TEST/TESTE.
- Remove produtos/serviços (e planos, quando existentes) identificados como TEST/TESTE.
- Zera o financeiro operacional:
  - contas_receber
  - contas_pagar
  - fluxo_caixa
  - comissoes

## Banco Inter
A integração do Banco Inter é preservada. O script NÃO altera:
- bancos_financeiro
- config_sistema
- rotas /financeiro/inter/*
- certificados
- credenciais
- webhooks
- variáveis de ambiente

## Execução
Arquivo:
`database/limpeza_producao_v2.sql`

Execute no PostgreSQL/Railway conectado à AVANTE CX v2.0.

O script usa transação. Se a validação final falhar, a execução gera erro e a transação não deve ser considerada concluída.

## Observação importante
Este pacote não contém as credenciais do banco de produção. Portanto, a limpeza do banco não é executada automaticamente ao fazer deploy do frontend.
