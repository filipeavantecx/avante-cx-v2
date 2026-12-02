import test from 'node:test'
import assert from 'node:assert/strict'
import {
  montarRecebimentosClientes,
  valorRecebimentoCliente,
  dataFinanceiraConsulta
} from '../src/utils/financeiroRecebimentos.js'

const parcela = {
  receber_id: 'REC-001',
  cliente_nome: 'Cliente Exemplo',
  data_vencimento: '2026-12-15',
  valor_final: 2400,
  valor_pago: 2400,
  status: 'PAGO'
}
const criarMovimento = (id, valor, data = '2026-11-19') => ({
  fluxo_id: id, tipo: 'ENTRADA', origem: 'CONTAS_RECEBER',
  referencia_id: 'REC-001', descricao: 'Serviço — parcela', valor,
  data, forma_pagamento: 'PIX'
})

test('mostra cada recebimento real, mesmo quando a parcela vence em outra data', () => {
  const resultado = montarRecebimentosClientes([
    criarMovimento('FLX-01', 800),
    criarMovimento('FLX-02', 800),
    criarMovimento('FLX-03', 800)
  ], [parcela])
  assert.equal(resultado.length, 3)
  assert.equal(resultado.reduce((s, x) => s + x.valor_recebido, 0), 2400)
  assert.equal(resultado[0].cliente_nome, 'Cliente Exemplo')
  assert.equal(resultado[0].status, 'RECEBIDO')
  assert.equal(dataFinanceiraConsulta(resultado[0], 'RECEBIMENTOS'), '2026-11-19')
  assert.equal(dataFinanceiraConsulta(parcela, 'RECEBER'), '2026-12-15')
})

test('baixas parciais contam seus valores efetivos sem somar valor nominal', () => {
  const resultado = montarRecebimentosClientes([
    criarMovimento('FLX-01', 100),
    criarMovimento('FLX-02', 150)
  ], [{ ...parcela, valor_final: 400, valor_pago: 250, status: 'PARCIAL' }])
  assert.deepEqual(resultado.map(x => x.valor_recebido), [100,150])
  assert.equal(resultado.reduce((s,x)=>s+x.valor_recebido, 0), 250)
})

test('ignora despesas, transferências, receitas genéricas e valores inválidos', () => {
  const resultado = montarRecebimentosClientes([
    criarMovimento('FLX-01', 800),
    { ...criarMovimento('FLX-02', 300), tipo: 'SAIDA' },
    { ...criarMovimento('FLX-03', 200), origem: 'TRANSFERENCIA' },
    { ...criarMovimento('FLX-04', 180), origem: 'LANCAMENTO_MANUAL' },
    criarMovimento('FLX-05', -10),
    criarMovimento('FLX-06', 0),
    criarMovimento('FLX-07', 'valor-desconhecido')
  ], [parcela])
  assert.deepEqual(resultado.map(x => x.fluxo_id), ['FLX-01'])
})

test('usa nome retornado pela API e mantém movimentos mesmo sem a parcela vinculada', () => {
  const comNome = { ...criarMovimento('FLX-10', 90), referencia_id: 'REC-ANTIGO', pessoa_nome: 'Cliente Histórico' }
  const semNome = { ...criarMovimento('FLX-11', 75), referencia_id: 'REC-AUSENTE' }
  const resultado = montarRecebimentosClientes([comNome, semNome], [])
  assert.equal(resultado.length, 2)
  assert.equal(resultado[0].cliente_nome, 'Cliente Histórico')
  assert.equal(resultado[1].valor_recebido, 75)
})

test('preserva categoria, conta, data e identificação para filtros e exportações', () => {
  const movimento = {
    ...criarMovimento('FLX-100', '99.50'),
    categoria: 'RECEITAS', banco_id: 'BCO-01', documento: 'PIX-123',
    data:'2026-11-19'
  }
  const [recebimento] = montarRecebimentosClientes([movimento], [parcela])
  assert.equal(valorRecebimentoCliente(movimento), 99.50)
  assert.equal(recebimento.banco_id, 'BCO-01')
  assert.equal(recebimento.documento, 'PIX-123')
  assert.equal(recebimento.data_recebimento, '2026-11-19')
  assert.equal(dataFinanceiraConsulta(movimento, 'FLUXO'), '2026-11-19')
})
