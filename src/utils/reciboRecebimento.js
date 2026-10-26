// Recibo gerado exclusivamente a partir de um recebimento efetivado no fluxo de caixa.
const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const dinheiro = value => Number(value || 0).toLocaleString('pt-BR', {style:'currency',currency:'BRL'})
const dataBR = value => {
  const match = String(value || '').match(/^(\d{4})-(\d{2})-(\d{2})/)
  return match ? `${match[3]}/${match[2]}/${match[1]}` : 'Não informada'
}

export function imprimirReciboRecebimento(lancamento, conta = null) {
  if (String(lancamento?.tipo || '').toUpperCase() !== 'ENTRADA' ||
      String(lancamento?.origem || '').toUpperCase() !== 'CONTAS_RECEBER' ||
      !(Number(lancamento?.valor) > 0) ||
      !(lancamento?.fluxo_id || lancamento?.id)) {
    throw new Error('Recibo disponível apenas para recebimentos registrados e identificados no fluxo de caixa.')
  }
  const nomeEmpresa = window.prompt('Nome da empresa ou profissional que recebeu o pagamento (constará no recibo):', '')?.trim()
  if (!nomeEmpresa) return false
  const cnpj = window.prompt('CNPJ/CPF do recebedor (opcional):', '')?.trim() || ''
  const numero = lancamento.fluxo_id || lancamento.id
  const cliente = conta?.cliente_nome || lancamento.pessoa_nome || 'Não identificado'
  const descricao = conta?.descricao || lancamento.descricao || 'Pagamento recebido'
  const texto = [
    ['Recebedor', nomeEmpresa],
    ...(cnpj ? [['CPF/CNPJ do recebedor', cnpj]] : []),
    ['Cliente / Pagador', cliente],
    ['Referente a', descricao],
    ['Data do pagamento', dataBR(lancamento.data)],
    ['Forma de pagamento', lancamento.forma_pagamento || 'Não informada'],
    ['Valor efetivamente recebido', dinheiro(lancamento.valor)]
  ]
  const linhas = texto.map(([chave, valor]) => `<div class="linha"><span>${escapeHtml(chave)}</span><strong>${escapeHtml(valor)}</strong></div>`).join('')
  const html = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>Recibo ${escapeHtml(numero)}</title><style>
    *{box-sizing:border-box}body{font:14px Arial,sans-serif;color:#302c32;max-width:700px;margin:45px auto;padding:26px}
    header{border-bottom:3px solid #b25d83;padding-bottom:18px;margin-bottom:25px}h1{font-size:25px;margin:8px 0}header small{letter-spacing:2px;color:#8f4b70}
    .numero{font-size:12px;color:#666}.linha{display:flex;justify-content:space-between;gap:28px;border-bottom:1px solid #eee;padding:13px 0}
    .linha span{color:#666}.linha strong{text-align:right;overflow-wrap:anywhere}footer{margin-top:42px;color:#666;font-size:11px;line-height:1.5}
    .assinatura{border-top:1px solid #aaa;text-align:center;padding:10px;margin:55px auto 0;max-width:340px}
    @media print{body{margin:0 auto;padding:20px}@page{size:A4;margin:15mm}}
  </style></head><body><header><small>COMPROVANTE DE RECEBIMENTO</small><h1>Recibo de pagamento</h1>
  <div class="numero">Identificador do lançamento: ${escapeHtml(numero)}</div></header>
  <p>Declaramos o recebimento do valor abaixo, conforme os dados registrados no sistema financeiro.</p>${linhas}
  <div class="assinatura">${escapeHtml(nomeEmpresa)}<br>Responsável pelo recebimento</div>
  <footer>Recibo gerado a partir de lançamento financeiro confirmado. Não substitui documento fiscal, quando obrigatório.
  O identificador permite localizar o lançamento no histórico financeiro.</footer></body></html>`
  const janela = window.open('', '_blank', 'noopener,noreferrer')
  if (!janela) throw new Error('Permita a abertura de janelas para imprimir ou salvar o recibo em PDF.')
  janela.document.open()
  janela.document.write(html)
  janela.document.close()
  janela.focus()
  janela.print()
  return true
}
