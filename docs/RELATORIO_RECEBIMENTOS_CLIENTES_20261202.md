# Ajuste de relatório: Contas a receber — valores efetivamente recebidos

## Diagnóstico
A consulta atual filtra contas a receber por **data de vencimento**. Ela não apresenta as baixas realizadas em outra data, embora estas constem em `fluxo_caixa` como `tipo=ENTRADA` e `origem=CONTAS_RECEBER`.

## Comportamento
- Ao abrir Consulta e relatório a partir de Contas a receber, exibir **Recebimentos de clientes (data do recebimento)** por padrão.
- Exibir uma linha para cada baixa efetiva (integral ou parcial), respeitando o **valor da baixa**, sem somar novamente o nominal de parcelas.
- Manter a opção **Parcelas a receber (vencimento)** para a consulta anterior, de modo independente.
- Respeitar período, categoria, banco, descrição/cliente e gerar resultados consistentes na tela, CSV e impressão/PDF.
- Os valores efetivamente recebidos são lidos de movimentos com `tipo=ENTRADA` e `origem=CONTAS_RECEBER`; dados de `contas_receber` são apenas apoio para identificar cliente/categoria/documento.
- Evitar inclusão de movimentação manual genérica, transferência entre contas e outros créditos não identificados como recebimento de cliente. Receitas manuais sem vínculo com conta/cliente exigem conciliação/classificação prévia.

## Segurança e implantação
- Ajuste somente de **leitura no front-end**. Nenhuma migração, reprocessamento, alteração de lançamento, baixa ou cálculo de saldo.
- Branch isolada a partir de `release/consent-v2-20261130` (fonte atual da implantação de produção).
- Testes unitários para baixas parciais, datas distintas de vencimento, exclusão de outras entradas e informações de cliente.
