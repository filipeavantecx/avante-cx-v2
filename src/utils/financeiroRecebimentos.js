/**
 * O histórico de valores efetivamente recebidos vem dos movimentos de caixa
 * originados por baixas de Contas a Receber. Não somar novamente o valor nominal
 * da parcela, pois uma parcela pode receber mais de uma baixa parcial.
 *
 * Entradas manuais sem vínculo com cliente não são presumidas como recebimentos.
 */
export function valorRecebimentoCliente(movimento) {
  const valor = Number(movimento?.valor ?? movimento?.entrada ?? 0)
  return Number.isFinite(valor) && valor > 0 ? valor : 0
}

export function montarRecebimentosClientes(movimentos = [], contasReceber = []) {
  const contasPorReferencia = new Map(
    (Array.isArray(contasReceber) ? contasReceber : [])
      .filter(Boolean)
      .map(conta => [String(conta.receber_id || conta.RECEBER_ID || conta.id || ''), conta])
  )

  return (Array.isArray(movimentos) ? movimentos : [])
    .filter(movimento =>
      movimento &&
      String(movimento.tipo || '').toUpperCase() === 'ENTRADA' &&
      String(movimento.origem || '').toUpperCase() === 'CONTAS_RECEBER' &&
      valorRecebimentoCliente(movimento) > 0
    )
    .map(movimento => {
      const conta = contasPorReferencia.get(String(movimento.referencia_id || ''))
      return {
        ...movimento,
        data_recebimento: movimento.data || movimento.criado_em || '',
        cliente_nome: movimento.pessoa_nome || conta?.cliente_nome || conta?.id_cliente || '',
        categoria: movimento.categoria || conta?.categoria || '',
        documento: movimento.documento || conta?.documento || '',
        valor_recebido: valorRecebimentoCliente(movimento),
        status: 'RECEBIDO'
      }
    })
}

export function dataFinanceiraConsulta(item, tipo) {
  const valor = tipo === 'FLUXO'
    ? (item.data || item.criado_em)
    : tipo === 'RECEBIMENTOS'
      ? (item.data_recebimento || item.data || item.criado_em)
      : item.data_vencimento
  return String(valor || '').slice(0, 10)
}
