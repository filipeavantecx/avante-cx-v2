import { normalizarBusca } from '../utils/normalizarBusca'
import { useEffect, useMemo, useState } from 'react'
import {
  listarContasReceber, criarContaReceber, atualizarContaReceber, cancelarContaReceber, excluirContaReceber,
  registrarRecebimento, listarContasPagar, criarContaPagar, atualizarContaPagar,
  cancelarContaPagar, excluirContaPagar, registrarPagamento, listarFluxoCaixa, criarLancamentoFluxo, atualizarLancamentoFluxo,
  listarBancosFinanceiro, criarBancoFinanceiro, atualizarBancoFinanceiro,
  inativarBancoFinanceiro, ativarBancoFinanceiro, transferirEntreContas, listarBackupStatus, listarBackupHistorico, executarBackupAgora, verificarIntegridadeBackup, listarClientes,
  gerarCobrancaInter, sincronizarCobrancaInter, consultarAvisoEmissaoInter, solicitarAvisoEmissaoInter,
  criarContasReceberLote, criarContasPagarLote
} from '../services/api'
import { imprimirReciboRecebimento } from '../utils/reciboRecebimento'
import { montarRecebimentosClientes, dataFinanceiraConsulta } from '../utils/financeiroRecebimentos.js'

const hoje = () => new Date().toISOString().slice(0, 10)
const primeiroDiaMesAtual = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-01`
}
const ultimoDiaMesAtual = () => {
  const d = new Date()
  return new Date(d.getFullYear(), d.getMonth()+1, 0).toISOString().slice(0,10)
}
const num = (v) => Number(v || 0)
const moeda = (v) => num(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

/** O relatório exibe o valor nominal da parcela, não o valor já pago (que é zero quando pendente). */
const valorConsulta = (item, tipo) => {
  if(tipo==='FLUXO') return num(item.valor ?? item.entrada ?? item.saida)
  return num(item.valor_final ?? item.valor ?? item.saldo_aberto ?? item.valor_pago)
}

const dataBR = (v) => {
  const s = String(v || '').slice(0, 10)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return '—'
  const [a,m,d] = s.split('-'); return `${d}/${m}/${a}`
}
const txt = (v, f='—') => String(v ?? '').trim() || f
const idReceber = (c) => c?.receber_id || c?.RECEBER_ID || c?.id || ''
const idPagar = (c) => c?.pagar_id || c?.PAGAR_ID || c?.id || ''
const idBanco = (b) => b?.banco_id || b?.BANCO_ID || b?.id || ''
const idFluxo = (f) => f?.fluxo_id || f?.FLUXO_ID || f?.id || ''
const nomeBanco = (b) => b?.nome || b?.NOME || b?.instituicao || b?.INSTITUICAO || idBanco(b)
const listaDo = (r, chave) => Array.isArray(r?.[chave]) ? r[chave] : []

const PLANOS_CONTAS = {
  'Custos Fixos': [
    'Aluguel',
    'Telefone',
    'Internet',
    'Contabilidade',
    'Plano Móvel',
    'Empréstimos',
    'Pró Labore'
  ],
  'Custos Variáveis': [
    'Energia Elétrica',
    'Água',
    'Brindes Clientes',
    'Brindes Colaboradores',
    'Patrocínio Eventos',
    'Ativo Imobilizado',
    'Simples Nacional',
    'Tarifas Bancárias'
  ],
  'Folha de Pagamento': [
    'Salário Líquido',
    'Impostos',
    '13º Salário'
  ],
  'Despesas Administrativas': [
    'Licença Software',
    'E-mail/Drive',
    'Sistemas',
    'Banco de Horas/ Horas Extras',
    'Prestação de Serviço',
    'Cursos/Palestras'
  ],
  'Mercadorias': [
    'Material de Limpeza',
    'Material Uso/Consumo',
    'Material Escritório',
    'Fretes'
  ],
  'Despesas Operacionais': [
    'Vale Funcionário',
    'Marketing/Publicidade',
    'Cartão de Crédito',
    'Reembolso',
    'Combustível',
    'Manutenção Veicular',
    'Medicamentos',
    'Ornamentação',
    'Cris Pessoal',
    'Eventos',
    'Reuniões Avante',
    'Hospedagem',
    'Passagens'
  ]
}


function adicionarMesesISO(dataIso, meses) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(dataIso || ''))) return ''
  const [ano, mes, dia] = dataIso.split('-').map(Number)
  const alvo = new Date(Date.UTC(ano, (mes - 1) + Number(meses || 0), 1))
  const ultimoDia = new Date(Date.UTC(alvo.getUTCFullYear(), alvo.getUTCMonth() + 1, 0)).getUTCDate()
  const d = Math.min(dia, ultimoDia)
  return `${alvo.getUTCFullYear()}-${String(alvo.getUTCMonth()+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`
}


function classeStatus(status) {
  const s = String(status || '').toUpperCase()
  if (s === 'PAGO') return 'fin-badge fin-ok'
  if (s === 'PARCIAL') return 'fin-badge fin-warn'
  if (s === 'CANCELADO') return 'fin-badge fin-danger'
  return 'fin-badge fin-pending'
}

const receberVazio = {
  cliente_id:'', cliente_nome:'', descricao:'', data_emissao:hoje(), data_vencimento:'', valor:'',
  categoria:'RECEITAS', competencia:'', forma_pagamento:'', banco_id:'', documento:'', observacoes:'',
  multa_percentual:2, juros_mensal_percentual:1
}
const pagarVazio = {
  fornecedor:'', descricao:'', data_emissao:hoje(), data_vencimento:'', valor:'', categoria:'',
  plano_conta:'', competencia:'', forma_pagamento:'', banco_id:'', documento:'', observacoes:''
}
const fluxoVazio = { tipo:'ENTRADA', data:hoje(), descricao:'', valor:'', categoria:'', banco_id:'', forma_pagamento:'', observacoes:'' }

function Modal({ title, eyebrow='FINANCEIRO 3.0', children, onClose, onSave, saving, saveLabel='Salvar' }) {
  return <div className="modal-backdrop" onMouseDown={(e)=>e.target===e.currentTarget&&onClose()}>
    <div className="client-modal client-form-modal fin-modal">
      <div className="client-modal-header"><div><p className="eyebrow pink">{eyebrow}</p><h2>{title}</h2></div><button className="modal-close" onClick={onClose}>×</button></div>
      {children}
      <div className="client-modal-footer"><button className="secondary-button" onClick={onClose} disabled={saving}>Cancelar</button><button className="primary-button" onClick={onSave} disabled={saving}>{saving?'Salvando...':saveLabel}</button></div>
    </div>
  </div>
}
function Field({label, children, full=false}) { return <label className={`fin-field ${full?'fin-full':''}`}><span>{label}</span>{children}</label> }

export default function FinanceiroPage() {
  const [aba, setAba] = useState('receber')
  const [receber, setReceber] = useState([])
  const [pagar, setPagar] = useState([])
  const [fluxo, setFluxo] = useState([])
  const [bancos, setBancos] = useState([])
  const [clientes, setClientes] = useState([])
  const [loading, setLoading] = useState(true)
  const [erro, setErro] = useState('')
  const [sucesso, setSucesso] = useState('')
  const [reciboNovo, setReciboNovo] = useState(null)
  const [busca, setBusca] = useState('')
  const [status, setStatus] = useState('TODOS')
  const [dataInicio, setDataInicio] = useState('')
  const [dataFim, setDataFim] = useState('')
  const [modal, setModal] = useState('')
  const [form, setForm] = useState({})
  const [editId, setEditId] = useState('')
  const [saving, setSaving] = useState(false)
  const [selecionadosReceber, setSelecionadosReceber] = useState([])
  const [selecionadosPagar, setSelecionadosPagar] = useState([])
  const [baixaLoteTipo, setBaixaLoteTipo] = useState('')
  const [baixaConta, setBaixaConta] = useState(null)
  const [interConta, setInterConta] = useState(null)
  const [lote, setLote] = useState({
    cliente_id:'', cliente_nome:'', descricao_base:'', parcela_inicial:1,
    quantidade:3, total_parcelas:3, valor:'', primeiro_vencimento:'',
    categoria:'', forma_pagamento:'', banco_id:'', documento:'', observacoes:'',
    multa_percentual:2, juros_mensal_percentual:1
  })
  const [parcelasLote, setParcelasLote] = useState([])
  const [contasPagarLote, setContasPagarLote] = useState([])
  const [bancoForm, setBancoForm] = useState({
    nome:'', instituicao:'', tipo_conta:'CONTA_CORRENTE', agencia:'', conta:'',
    pix:'', saldo_inicial:'', ativo:true, observacoes:''
  })
  const [bancoEditId, setBancoEditId] = useState('')
  const [savingBanco, setSavingBanco] = useState(false)
  const [transferForm, setTransferForm] = useState({
    banco_origem_id:'', banco_destino_id:'', valor:'', data:hoje(), observacoes:''
  })
  const [savingTransfer, setSavingTransfer] = useState(false)
  const [backupStatus, setBackupStatus] = useState(null)
  const [backupHistorico, setBackupHistorico] = useState([])
  const [loadingBackup, setLoadingBackup] = useState(false)
  const [executandoBackup, setExecutandoBackup] = useState(false)
  const [verificandoBackup, setVerificandoBackup] = useState(false)
  const [resultadoVerificacaoBackup, setResultadoVerificacaoBackup] = useState(null)
  const [relInicio, setRelInicio] = useState(primeiroDiaMesAtual())
  const [relFim, setRelFim] = useState(ultimoDiaMesAtual())
  const [consultaFinanceira, setConsultaFinanceira] = useState({
    tipo:'PAGAR',
    inicio:primeiroDiaMesAtual(),
    fim:ultimoDiaMesAtual(),
    status:'TODOS',
    plano_conta:'TODOS',
    categoria:'TODAS',
    banco_id:'TODOS',
    busca:''
  })

  async function carregar() {
    setLoading(true); setErro('')
    try {
      const [rr, rp, rf, rb, rc] = await Promise.all([
        listarContasReceber(), listarContasPagar(), listarFluxoCaixa(), listarBancosFinanceiro(), listarClientes()
      ])
      setReceber(listaDo(rr,'contas_receber'))
      setPagar(listaDo(rp,'contas_pagar'))
      setFluxo(listaDo(rf,'fluxo_caixa'))
      setBancos(listaDo(rb,'bancos_financeiro'))
      setClientes(Array.isArray(rc?.clientes) ? rc.clientes : Array.isArray(rc) ? rc : [])
    } catch(e) { setErro(e?.message || 'Não foi possível carregar o Financeiro.') }
    finally { setLoading(false) }
  }
  useEffect(()=>{ carregar() },[])

  const resumo = useMemo(()=>{
    const rAberto = receber.filter(c=>!['PAGO','CANCELADO'].includes(String(c.status||'').toUpperCase())).reduce((s,c)=>s+num(c.saldo_aberto ?? c.valor_final ?? c.valor),0)
    const rPago = receber.reduce((s,c)=>s+num(c.valor_pago),0)
    const pAberto = pagar.filter(c=>!['PAGO','CANCELADO'].includes(String(c.status||'').toUpperCase())).reduce((s,c)=>s+num(c.saldo_aberto ?? c.valor_final ?? c.valor),0)
    const pPago = pagar.reduce((s,c)=>s+num(c.valor_pago),0)

    const saldoContas = bancos
      .filter(b=>b.ativo!==false)
      .reduce((total,banco)=>{
        const bancoId=idBanco(banco)
        const inicial=num(banco.saldo_inicial)
        const movimentos=fluxo.reduce((saldo,item)=>{
          if(String(item.banco_id||'')!==String(bancoId)) return saldo
          const tipo=String(item.tipo||'').toUpperCase()
          const valor=num(item.valor || item.entrada || item.saida)
          return tipo==='ENTRADA' ? saldo+valor : tipo==='SAIDA' ? saldo-valor : saldo
        },0)
        return total+inicial+movimentos
      },0)

    return {
      rAberto,
      rPago,
      pAberto,
      pPago,
      caixa:saldoContas
    }
  },[receber,pagar,fluxo,bancos])

  const notificacoesFinanceiras = useMemo(()=>{
    const hojeIso=hoje()
    const atrasados=receber.filter(c=>{
      const st=String(c.status||'').toUpperCase();const venc=String(c.data_vencimento||'').slice(0,10)
      return venc&&venc<hojeIso&&!['PAGO','CANCELADO'].includes(st)&&num(c.saldo_aberto??c.valor_final??c.valor)>0
    }).sort((a,b)=>String(a.data_vencimento).localeCompare(String(b.data_vencimento)))
    const recebimentos=fluxo.filter(x=>String(x.tipo||'').toUpperCase()==='ENTRADA'&&String(x.origem||'').toUpperCase()==='CONTAS_RECEBER')
      .sort((a,b)=>String(b.data||b.criado_em||'').localeCompare(String(a.data||a.criado_em||''))).slice(0,12)
    return {atrasados,recebimentos,totalAtrasado:atrasados.reduce((s,c)=>s+num(c.saldo_aberto??c.valor_final??c.valor),0)}
  },[receber,fluxo])

  function clienteNome(c) { return c?.NOME_COMPLETO || c?.nome_completo || c?.nome || c?.RAZAO_SOCIAL || c?.razao_social || '' }
  function clienteId(c) { return c?.ID_CLIENTE || c?.id_cliente || c?.cliente_id || c?.id || '' }
  function nomeBancoId(id) { const b=bancos.find(x=>String(idBanco(x))===String(id)); return b?nomeBanco(b):'—' }

  const filtrados = useMemo(()=>{
    const q=normalizarBusca(busca); const st=status.toUpperCase()
    const origem = aba==='receber'?receber:aba==='pagar'?pagar:fluxo
    return origem.filter(c=>{
      const cs=String(c.status||'').toUpperCase()
      if (aba!=='fluxo' && st!=='TODOS' && cs!==st) return false

      const dataRegistro = String(aba==='fluxo' ? (c.data || '') : (c.data_vencimento || '')).slice(0,10)
      if (dataInicio && (!dataRegistro || dataRegistro < dataInicio)) return false
      if (dataFim && (!dataRegistro || dataRegistro > dataFim)) return false

      if (!q) return true
      return Object.values(c).map(v=>normalizarBusca(v)).join(' ').includes(q)
    })
  },[aba,receber,pagar,fluxo,busca,status,dataInicio,dataFim])


  const opcoesPlanoConta = useMemo(()=>{
    const valores=new Set(Object.keys(PLANOS_CONTAS))
    pagar.forEach(item=>{ const v=String(item?.plano_conta||'').trim(); if(v) valores.add(v) })
    return Array.from(valores).sort((a,b)=>a.localeCompare(b,'pt-BR'))
  },[pagar])

  const opcoesCategoriaConsulta = useMemo(()=>{
    const valores=new Set()
    const plano=consultaFinanceira.plano_conta
    if(plano!=='TODOS' && Array.isArray(PLANOS_CONTAS[plano])){
      PLANOS_CONTAS[plano].forEach(v=>valores.add(v))
    } else {
      Object.values(PLANOS_CONTAS).flat().forEach(v=>valores.add(v))
      ;[...receber,...pagar,...fluxo].forEach(item=>{
        const v=String(item?.categoria||'').trim()
        if(v) valores.add(v)
      })
    }
    return Array.from(valores).sort((a,b)=>a.localeCompare(b,'pt-BR'))
  },[consultaFinanceira.plano_conta,receber,pagar,fluxo])

  const consultaFinanceiraResultado = useMemo(()=>{
    const tipo=consultaFinanceira.tipo
    const origem=tipo==='RECEBIMENTOS'
      ? montarRecebimentosClientes(fluxo,receber)
      : tipo==='RECEBER'?receber:tipo==='FLUXO'?fluxo:pagar
    const q=normalizarBusca(consultaFinanceira.busca)
    const itens=origem.filter(item=>{
      const data=dataFinanceiraConsulta(item,tipo)
      if(consultaFinanceira.inicio && (!data||data<consultaFinanceira.inicio)) return false
      if(consultaFinanceira.fim && (!data||data>consultaFinanceira.fim)) return false

      if(tipo!=='FLUXO' && tipo!=='RECEBIMENTOS' && consultaFinanceira.status!=='TODOS' &&
        String(item.status||'PENDENTE').toUpperCase()!==consultaFinanceira.status) return false

      if(tipo==='PAGAR' && consultaFinanceira.plano_conta!=='TODOS' &&
        String(item.plano_conta||'').trim()!==consultaFinanceira.plano_conta) return false

      if(consultaFinanceira.categoria!=='TODAS' &&
        String(item.categoria||'').trim()!==consultaFinanceira.categoria) return false

      if(consultaFinanceira.banco_id!=='TODOS' &&
        String(item.banco_id||'')!==String(consultaFinanceira.banco_id)) return false

      if(q){
        const haystack=[
          item.descricao,item.fornecedor,item.cliente_nome,item.pessoa_nome,item.categoria,item.plano_conta,
          item.forma_pagamento,item.documento,item.referencia_id,item.observacoes
        ].map(v=>normalizarBusca(v)).join(' ')
        if(!haystack.includes(q)) return false
      }
      return true
    })

    const total=itens.reduce((s,item)=>{
      if(tipo==='RECEBIMENTOS') return s+num(item.valor_recebido)
      if(tipo==='FLUXO') return s+num(item.valor||item.entrada||item.saida)
      return s+valorConsulta(item,tipo)
    },0)

    const entradas=tipo==='FLUXO'
      ? itens.filter(item=>String(item.tipo||'').toUpperCase()==='ENTRADA').reduce((s,item)=>s+num(item.valor||item.entrada),0)
      : 0
    const saidas=tipo==='FLUXO'
      ? itens.filter(item=>String(item.tipo||'').toUpperCase()==='SAIDA').reduce((s,item)=>s+num(item.valor||item.saida),0)
      : 0

    return {itens,total,entradas,saidas,saldo:entradas-saidas}
  },[consultaFinanceira,receber,pagar,fluxo])

  function abrirConsultaFinanceira(){
    setErro('')
    setConsultaFinanceira(prev=>({...prev,tipo:aba==='receber'?'RECEBIMENTOS':aba==='fluxo'?'FLUXO':'PAGAR',status:'TODOS'}))
    setModal('consulta-financeira')
  }

  function descricaoFiltrosConsulta(){
    const f=consultaFinanceira
    return [
      f.tipo==='RECEBIMENTOS' ? 'Visão: recebimentos efetivos (data do pagamento)' : null,
      f.inicio||f.fim ? `Período: ${f.inicio?dataBR(f.inicio):'início'} a ${f.fim?dataBR(f.fim):'hoje'}` : 'Período: todos',
      f.status!=='TODOS' ? `Status: ${f.status}` : null,
      f.plano_conta!=='TODOS' ? `Plano de conta: ${f.plano_conta}` : null,
      f.categoria!=='TODAS' ? `Categoria: ${f.categoria}` : null,
      f.banco_id!=='TODOS' ? `Banco/Conta: ${nomeBancoId(f.banco_id)}` : null,
      f.busca ? `Busca: ${f.busca}` : null
    ].filter(Boolean).join(' • ')
  }

  function exportarConsultaCSV(){
    const tipo=consultaFinanceira.tipo
    const cabecalho=tipo==='RECEBIMENTOS'
      ? ['Data do recebimento','Descrição','Cliente','Categoria','Status','Banco/Conta','Forma de pagamento','Movimento','Valor recebido']
      : tipo==='RECEBER'
        ? ['Vencimento','Descrição','Cliente','Categoria','Status','Banco/Conta','Forma de pagamento','Valor']
      : tipo==='PAGAR'
        ? ['Vencimento','Descrição','Fornecedor','Plano de conta','Categoria','Status','Banco/Conta','Forma de pagamento','Valor']
        : ['Data','Tipo','Descrição','Categoria','Banco/Conta','Forma de pagamento','Valor']

    const linhasDados=consultaFinanceiraResultado.itens.map(item=>{
      const valor=tipo==='RECEBIMENTOS'
        ? num(item.valor_recebido)
        : tipo==='FLUXO' ? num(item.valor||item.entrada||item.saida) : valorConsulta(item,tipo)
      if(tipo==='RECEBIMENTOS') return [
        dataBR(item.data_recebimento),txt(item.descricao,''),txt(item.cliente_nome,''),
        txt(item.categoria,''),'RECEBIDO',nomeBancoId(item.banco_id),
        txt(item.forma_pagamento,''),txt(idFluxo(item),''),valor.toFixed(2).replace('.',',')
      ]
      if(tipo==='RECEBER') return [
        dataBR(item.data_vencimento),txt(item.descricao,''),txt(item.cliente_nome||item.id_cliente,''),
        txt(item.categoria,''),txt(item.status,'PENDENTE'),nomeBancoId(item.banco_id),
        txt(item.forma_pagamento,''),valor.toFixed(2).replace('.',',')
      ]
      if(tipo==='PAGAR') return [
        dataBR(item.data_vencimento),txt(item.descricao,''),txt(item.fornecedor,''),
        txt(item.plano_conta,''),txt(item.categoria,''),txt(item.status,'PENDENTE'),
        nomeBancoId(item.banco_id),txt(item.forma_pagamento,''),valor.toFixed(2).replace('.',',')
      ]
      return [
        dataBR(item.data||item.criado_em),txt(item.tipo,''),txt(item.descricao,''),
        txt(item.categoria,''),nomeBancoId(item.banco_id),txt(item.forma_pagamento,''),
        valor.toFixed(2).replace('.',',')
      ]
    })

    const linhas=[
      ['RELATÓRIO FINANCEIRO DETALHADO'],
      [descricaoFiltrosConsulta()],
      [],
      cabecalho,
      ...linhasDados,
      [],
      [tipo==='RECEBIMENTOS'?'TOTAL RECEBIDO':'TOTAL',consultaFinanceiraResultado.total.toFixed(2).replace('.',',')]
    ]
    if(tipo==='FLUXO'){
      linhas.push(['ENTRADAS',consultaFinanceiraResultado.entradas.toFixed(2).replace('.',',')])
      linhas.push(['SAÍDAS',consultaFinanceiraResultado.saidas.toFixed(2).replace('.',',')])
      linhas.push(['SALDO',consultaFinanceiraResultado.saldo.toFixed(2).replace('.',',')])
    }
    const csv='\ufeff'+linhas.map(l=>l.map(csvCampo).join(';')).join('\n')
    const blob=new Blob([csv],{type:'text/csv;charset=utf-8;'})
    const url=URL.createObjectURL(blob)
    const a=document.createElement('a')
    a.href=url
    a.download=`relatorio-financeiro-${tipo.toLowerCase()}-${consultaFinanceira.inicio||'inicio'}-a-${consultaFinanceira.fim||'hoje'}.csv`
    document.body.appendChild(a);a.click();a.remove();URL.revokeObjectURL(url)
    setSucesso('Relatório financeiro exportado em CSV.')
  }

  function imprimirConsultaFinanceira(){
    const tipo=consultaFinanceira.tipo
    const itens=consultaFinanceiraResultado.itens
    const colunas=tipo==='RECEBIMENTOS'
      ? ['Data do recebimento','Descrição','Cliente','Categoria','Status','Valor recebido']
      : tipo==='PAGAR'
        ? ['Data','Descrição','Fornecedor','Plano de conta','Categoria','Status','Valor']
        : tipo==='RECEBER'
        ? ['Data','Descrição','Cliente','Categoria','Status','Valor']
        : ['Data','Tipo','Descrição','Categoria','Conta','Valor']

    const rows=itens.map(item=>{
      const valor=tipo==='RECEBIMENTOS'
        ? num(item.valor_recebido)
        : tipo==='FLUXO' ? num(item.valor||item.entrada||item.saida) : valorConsulta(item,tipo)
      const cells=tipo==='RECEBIMENTOS'
        ? [dataBR(item.data_recebimento),txt(item.descricao,''),txt(item.cliente_nome,''),txt(item.categoria,''),'RECEBIDO',moeda(valor)]
        : tipo==='PAGAR'
        ? [dataBR(item.data_vencimento),txt(item.descricao,''),txt(item.fornecedor,''),txt(item.plano_conta,''),txt(item.categoria,''),txt(item.status,'PENDENTE'),moeda(valor)]
        : tipo==='RECEBER'
          ? [dataBR(item.data_vencimento),txt(item.descricao,''),txt(item.cliente_nome||item.id_cliente,''),txt(item.categoria,''),txt(item.status,'PENDENTE'),moeda(valor)]
          : [dataBR(item.data||item.criado_em),txt(item.tipo,''),txt(item.descricao,''),txt(item.categoria,''),nomeBancoId(item.banco_id),moeda(valor)]
      return '<tr>'+cells.map(v=>'<td>'+String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))+'</td>').join('')+'</tr>'
    }).join('')

    const w=window.open('','_blank','width=1100,height=780')
    if(!w){setErro('O navegador bloqueou a janela de impressão. Libere pop-ups e tente novamente.');return}
    w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>Relatório Financeiro</title><style>
      body{font-family:Arial,sans-serif;color:#151515;padding:30px}h1{margin:0 0 4px}.muted{color:#666;font-size:12px;margin-bottom:18px}
      .summary{display:flex;gap:12px;margin:14px 0 22px}.box{border:1px solid #ddd;border-radius:10px;padding:12px 16px;min-width:160px}
      .box span{font-size:10px;color:#666;text-transform:uppercase}.box strong{display:block;font-size:20px;margin-top:5px}
      table{width:100%;border-collapse:collapse}th,td{border-bottom:1px solid #e5e5e5;padding:8px;text-align:left;font-size:11px}th{background:#f7f7f7}
      @media print{body{padding:0}}
    </style></head><body>
      <h1>AVANTE CX — Relatório Financeiro</h1>
      <div class="muted">${descricaoFiltrosConsulta()}</div>
      <div class="summary"><div class="box"><span>Registros</span><strong>${itens.length}</strong></div><div class="box"><span>Total</span><strong>${moeda(consultaFinanceiraResultado.total)}</strong></div>
      ${tipo==='FLUXO'?'<div class="box"><span>Saldo</span><strong>'+moeda(consultaFinanceiraResultado.saldo)+'</strong></div>':''}</div>
      <table><thead><tr>${colunas.map(v=>'<th>'+v+'</th>').join('')}</tr></thead><tbody>${rows||'<tr><td colspan="'+colunas.length+'">Nenhum registro encontrado.</td></tr>'}</tbody></table>
      <script>window.onload=()=>window.print()<\/script></body></html>`)
    w.document.close()
  }

  const previsaoPeriodo = useMemo(()=>{
    const dentroPeriodo = (c) => {
      const venc = String(c?.data_vencimento || '').slice(0,10)
      if (!venc) return false
      if (relInicio && venc < relInicio) return false
      if (relFim && venc > relFim) return false
      return true
    }
    const aberta = (c) => !['PAGO','CANCELADO'].includes(String(c?.status || '').toUpperCase())
    const aReceber = receber.filter(c=>aberta(c)&&dentroPeriodo(c))
    const aPagar = pagar.filter(c=>aberta(c)&&dentroPeriodo(c))
    const totalReceber = aReceber.reduce((s,c)=>s+num(c.saldo_aberto ?? c.valor_final ?? c.valor),0)
    const totalPagar = aPagar.reduce((s,c)=>s+num(c.saldo_aberto ?? c.valor_final ?? c.valor),0)
    return { aReceber, aPagar, totalReceber, totalPagar, saldoPrevisto:totalReceber-totalPagar }
  },[receber,pagar,relInicio,relFim])

  function abrirRelatorioPrevisao() {
    setErro('')
    setModal('previsao')
  }

  function csvCampo(v) {
    return `"${String(v ?? '').replace(/"/g,'""')}"`
  }

  function exportarPrevisaoCSV() {
    if (!relInicio || !relFim) { setErro('Informe a data inicial e a data final do relatório.'); return }
    if (relInicio > relFim) { setErro('A data inicial não pode ser maior que a data final.'); return }

    const linhas = [
      ['RELATÓRIO DE PREVISÃO FINANCEIRA'],
      [`Período: ${dataBR(relInicio)} a ${dataBR(relFim)}`],
      [],
      ['RESUMO'],
      ['A receber', previsaoPeriodo.totalReceber.toFixed(2).replace('.',',')],
      ['A pagar', previsaoPeriodo.totalPagar.toFixed(2).replace('.',',')],
      ['Saldo previsto', previsaoPeriodo.saldoPrevisto.toFixed(2).replace('.',',')],
      [],
      ['CONTAS A RECEBER'],
      ['Vencimento','Descrição','Cliente','Valor previsto','Status'],
      ...previsaoPeriodo.aReceber.map(c=>[
        dataBR(c.data_vencimento),
        txt(c.descricao,''),
        txt(c.cliente_nome || c.id_cliente,''),
        num(c.saldo_aberto ?? c.valor_final ?? c.valor).toFixed(2).replace('.',','),
        txt(c.status,'PENDENTE')
      ]),
      [],
      ['CONTAS A PAGAR'],
      ['Vencimento','Descrição','Fornecedor','Plano de conta','Valor previsto','Status'],
      ...previsaoPeriodo.aPagar.map(c=>[
        dataBR(c.data_vencimento),
        txt(c.descricao,''),
        txt(c.fornecedor,''),
        txt(c.plano_conta || c.centro_custo,''),
        num(c.saldo_aberto ?? c.valor_final ?? c.valor).toFixed(2).replace('.',','),
        txt(c.status,'PENDENTE')
      ])
    ]
    const csv='\ufeff'+linhas.map(l=>l.map(csvCampo).join(';')).join('\n')
    const blob=new Blob([csv],{type:'text/csv;charset=utf-8;'})
    const url=URL.createObjectURL(blob)
    const a=document.createElement('a')
    a.href=url
    a.download=`previsao-financeira-${relInicio}-a-${relFim}.csv`
    document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url)
    setSucesso('Relatório de previsão exportado em CSV.')
  }

  function imprimirPrevisao() {
    if (!relInicio || !relFim || relInicio > relFim) { setErro('Revise o período do relatório.'); return }
    const linhasReceber = previsaoPeriodo.aReceber.map(c=>`<tr><td>${dataBR(c.data_vencimento)}</td><td>${txt(c.descricao,'')}</td><td>${txt(c.cliente_nome || c.id_cliente,'')}</td><td style="text-align:right">${moeda(c.saldo_aberto ?? c.valor_final ?? c.valor)}</td></tr>`).join('')
    const linhasPagar = previsaoPeriodo.aPagar.map(c=>`<tr><td>${dataBR(c.data_vencimento)}</td><td>${txt(c.descricao,'')}</td><td>${txt(c.fornecedor,'')}</td><td style="text-align:right">${moeda(c.saldo_aberto ?? c.valor_final ?? c.valor)}</td></tr>`).join('')
    const w=window.open('','_blank','width=980,height=760')
    if(!w){ setErro('O navegador bloqueou a janela de impressão. Libere pop-ups e tente novamente.'); return }
    w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>Previsão Financeira</title><style>
      body{font-family:Arial,sans-serif;color:#151515;padding:32px}h1{margin:0 0 4px}.muted{color:#666;margin-bottom:22px}
      .cards{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin:18px 0 26px}.card{border:1px solid #ddd;border-radius:10px;padding:14px}
      .card span{font-size:11px;color:#666;text-transform:uppercase}.card strong{display:block;font-size:22px;margin-top:7px}
      table{width:100%;border-collapse:collapse;margin:10px 0 26px}th,td{border-bottom:1px solid #e5e5e5;padding:8px;text-align:left;font-size:12px}
      th{background:#f7f7f7}@media print{body{padding:0}.no-print{display:none}}
    </style></head><body>
      <h1>AVANTE CX — Previsão Financeira</h1><div class="muted">Período: ${dataBR(relInicio)} a ${dataBR(relFim)}</div>
      <div class="cards"><div class="card"><span>A receber</span><strong>${moeda(previsaoPeriodo.totalReceber)}</strong></div><div class="card"><span>A pagar</span><strong>${moeda(previsaoPeriodo.totalPagar)}</strong></div><div class="card"><span>Saldo previsto</span><strong>${moeda(previsaoPeriodo.saldoPrevisto)}</strong></div></div>
      <h2>Contas a receber</h2><table><thead><tr><th>Vencimento</th><th>Descrição</th><th>Cliente</th><th>Valor previsto</th></tr></thead><tbody>${linhasReceber || '<tr><td colspan="4">Nenhuma conta prevista.</td></tr>'}</tbody></table>
      <h2>Contas a pagar</h2><table><thead><tr><th>Vencimento</th><th>Descrição</th><th>Fornecedor</th><th>Valor previsto</th></tr></thead><tbody>${linhasPagar || '<tr><td colspan="4">Nenhuma conta prevista.</td></tr>'}</tbody></table>
      <script>window.onload=()=>window.print()<\/script></body></html>`)
    w.document.close()
  }

  function novoBanco() {
    setBancoEditId('')
    setBancoForm({
      nome:'', instituicao:'', tipo_conta:'CONTA_CORRENTE', agencia:'', conta:'',
      pix:'', saldo_inicial:'', ativo:true, observacoes:''
    })
  }

  function editarBanco(banco) {
    setBancoEditId(idBanco(banco))
    setBancoForm({
      nome:banco?.nome||banco?.NOME||'',
      instituicao:banco?.instituicao||banco?.INSTITUICAO||'',
      tipo_conta:banco?.tipo_conta||banco?.TIPO_CONTA||'CONTA_CORRENTE',
      agencia:banco?.agencia||banco?.AGENCIA||'',
      conta:banco?.conta||banco?.CONTA||'',
      pix:banco?.pix||banco?.PIX||'',
      saldo_inicial:String(banco?.saldo_inicial??banco?.SALDO_INICIAL??''),
      ativo:banco?.ativo!==false,
      observacoes:banco?.observacoes||banco?.OBSERVACOES||''
    })
  }

  function abrirBancos() {
    novoBanco()
    setModal('bancos')
  }

  async function salvarBanco() {
    setSavingBanco(true); setErro(''); setSucesso('')
    try {
      if (!bancoForm.nome?.trim()) throw new Error('Informe o nome da conta financeira.')
      const dados = {
        ...bancoForm,
        nome:bancoForm.nome.trim(),
        saldo_inicial:Number(bancoForm.saldo_inicial||0)
      }
      if (bancoEditId) {
        await atualizarBancoFinanceiro(bancoEditId,dados)
        setSucesso('Banco / conta financeira atualizado.')
      } else {
        await criarBancoFinanceiro(dados)
        setSucesso('Banco / conta financeira cadastrado.')
      }
      await carregar()
      novoBanco()
    } catch(e) {
      setErro(e?.data?.detalhe || e?.message || 'Não foi possível salvar o banco.')
    } finally {
      setSavingBanco(false)
    }
  }

  async function alternarBanco(banco) {
    setErro(''); setSucesso('')
    try {
      const id=idBanco(banco)
      const ativo=banco?.ativo!==false
      if (ativo) await inativarBancoFinanceiro(id)
      else await ativarBancoFinanceiro(id)
      setSucesso(ativo?'Banco inativado.':'Banco reativado.')
      await carregar()
      if (String(bancoEditId)===String(id)) novoBanco()
    } catch(e) {
      setErro(e?.data?.detalhe || e?.message || 'Não foi possível alterar o status do banco.')
    }
  }


  function saldoBancoAtual(bancoId) {
    const banco = bancos.find(b=>String(idBanco(b))===String(bancoId))
    const inicial = num(banco?.saldo_inicial)
    const mov = fluxo.reduce((saldo, item) => {
      if (String(item.banco_id||'') !== String(bancoId)) return saldo
      const tipo = String(item.tipo||'').toUpperCase()
      const valor = num(item.valor || item.entrada || item.saida)
      if (tipo === 'ENTRADA') return saldo + valor
      if (tipo === 'SAIDA') return saldo - valor
      return saldo
    }, 0)
    return inicial + mov
  }

  function abrirTransferencia() {
    const ativos = bancos.filter(b=>b.ativo!==false)
    setTransferForm({
      banco_origem_id: ativos[0] ? idBanco(ativos[0]) : '',
      banco_destino_id: ativos[1] ? idBanco(ativos[1]) : '',
      valor:'',
      data:hoje(),
      observacoes:''
    })
    setModal('transferencia')
  }

  async function salvarTransferencia() {
    setSavingTransfer(true); setErro(''); setSucesso('')
    try {
      if (!transferForm.banco_origem_id) throw new Error('Selecione a conta de origem.')
      if (!transferForm.banco_destino_id) throw new Error('Selecione a conta de destino.')
      if (String(transferForm.banco_origem_id)===String(transferForm.banco_destino_id)) {
        throw new Error('Origem e destino devem ser contas diferentes.')
      }
      if (!(Number(transferForm.valor)>0)) throw new Error('Informe um valor maior que zero.')

      const r = await transferirEntreContas({
        ...transferForm,
        valor:Number(transferForm.valor)
      })

      setSucesso(r?.mensagem || 'Transferência realizada com sucesso.')
      setModal('')
      await carregar()
    } catch(e) {
      setErro(e?.data?.detalhe || e?.message || 'Não foi possível realizar a transferência.')
    } finally {
      setSavingTransfer(false)
    }
  }


  async function carregarBackup() {
    setLoadingBackup(true); setErro('')
    try {
      const [st,h]=await Promise.all([listarBackupStatus(),listarBackupHistorico(5)])
      setBackupStatus(st||null)
      setBackupHistorico(Array.isArray(h?.backups)?h.backups:[])
    } catch(e) {
      setErro(e?.data?.detalhe||e?.message||'Não foi possível carregar o módulo de backup.')
    } finally { setLoadingBackup(false) }
  }

  async function abrirBackup() {
    setResultadoVerificacaoBackup(null)
    setModal('backup')
    await carregarBackup()
  }

  async function verificarBackupAgora() {
    if (verificandoBackup || executandoBackup) return
    setVerificandoBackup(true); setErro(''); setResultadoVerificacaoBackup(null)
    try {
      const resultado = await verificarIntegridadeBackup()
      setResultadoVerificacaoBackup(resultado)
      await carregarBackup()
    } catch(e) {
      setResultadoVerificacaoBackup({status:'FALHA',checksum_verified:false,payload_verified:false})
      setErro(e?.data?.detalhe || e?.message || 'Falha na verificação da integridade.')
    } finally { setVerificandoBackup(false) }
  }

  async function fazerBackupAgora() {
    if (!window.confirm('Executar um backup completo do sistema agora?')) return
    setExecutandoBackup(true); setErro(''); setSucesso('')
    try {
      const r=await executarBackupAgora()
      setSucesso(r?.mensagem||'Backup concluído com sucesso.')
      setResultadoVerificacaoBackup(null)
      await carregarBackup()
    } catch(e) {
      setErro(e?.data?.detalhe||e?.message||'Falha ao executar o backup.')
    } finally { setExecutandoBackup(false) }
  }

  function abrirNovo() {
    setEditId('')
    if (aba==='receber') { setForm({...receberVazio}); setModal('receber') }
    else if (aba==='pagar') { setForm({...pagarVazio}); setModal('pagar') }
    else { setForm({...fluxoVazio}); setModal('fluxo') }
  }
  function editarReceber(c) { setEditId(idReceber(c)); setForm({...c, data_emissao:String(c.data_emissao||'').slice(0,10), data_vencimento:String(c.data_vencimento||'').slice(0,10)}); setModal('receber') }
  function editarPagar(c) { setEditId(idPagar(c)); setForm({...c, data_emissao:String(c.data_emissao||'').slice(0,10), data_vencimento:String(c.data_vencimento||'').slice(0,10), data_pagamento:String(c.data_pagamento||'').slice(0,10)}); setModal('pagar') }
  function editarPagamentoOrigem(fluxo) {
    const origem=String(fluxo.origem||'').toUpperCase()
    if(origem!=='CONTAS_PAGAR')return
    const conta=pagar.find(c=>String(idPagar(c))===String(fluxo.referencia_id))
    if(!conta){setErro('Conta de origem não localizada. Atualize a página e tente novamente.');return}
    editarPagar(conta)
  }

  function recebimentoInterCorrigivel(c) {
    if (String(c.origem||'').toUpperCase()!=='CONTAS_RECEBER' || String(c.tipo||'').toUpperCase()!=='ENTRADA') return false
    const forma=String(c.forma_pagamento||'').toUpperCase()
    if (!(forma.startsWith('INTER_') || forma==='BANCO_INTER')) return false
    const conta=receber.find(r=>String(idReceber(r))===String(c.referencia_id))
    return !!conta && String(conta.status||'').toUpperCase()==='PAGO' &&
      String(conta.inter_status||'').toUpperCase()==='RECEBIDO' && !!conta.inter_codigo_solicitacao &&
      fluxo.filter(f=>String(f.origem||'').toUpperCase()==='CONTAS_RECEBER' && String(f.referencia_id)===String(c.referencia_id)).length===1
  }
  function abrirCorrecaoRecebimento(c) {
    if (!recebimentoInterCorrigivel(c)) { setErro('O recebimento não possui uma única baixa Inter quitada.'); return }
    const conta=receber.find(r=>String(idReceber(r))===String(c.referencia_id))
    setErro(''); setSucesso(''); setReciboNovo(null)
    setEditId(idFluxo(c))
    setForm({ descricao:c.descricao, pessoa_nome:c.pessoa_nome||conta.cliente_nome, data:c.data,
      valor_anterior:String(c.valor), valor_recebido:String(c.valor), valor_nominal:String(conta.valor_final??conta.valor),
      valor_banco:conta.inter_valor_recebido, motivo:'' })
    setModal('corrigir-recebimento')
  }
  async function salvarCorrecaoRecebimento() {
    setSaving(true); setErro(''); setSucesso('')
    try {
      const valor=String(form.valor_recebido||'').trim()
      if (!/^\d+(?:\.\d{1,2})?$/.test(valor) || !(Number(valor)>0) ||
          Number(valor)<Number(form.valor_nominal)) throw Error('Informe um valor recebido válido, não inferior ao valor final da conta.')
      if (String(form.motivo||'').trim().length<5) throw Error('Informe a justificativa da correção.')
      const resultado=await atualizarLancamentoFluxo(editId,{corrigir_recebimento:true,
        valor_recebido:valor, valor_anterior:String(form.valor_anterior), motivo:form.motivo.trim()})
      setReciboNovo(resultado?.fluxo?{fluxo:resultado.fluxo,conta:resultado.conta}:null)
      setSucesso(resultado?.mensagem||'Recebimento corrigido.')
      setModal(''); setEditId(''); await carregar()
    } catch(e) {
      setErro(e?.data?.detalhe || e?.data?.erro || e?.message || 'Não foi possível corrigir o recebimento.')
    } finally {setSaving(false)}
  }

  function editarFluxo(c) {
    if (String(c.origem||'').toUpperCase()!=='LANCAMENTO_MANUAL') {
      setErro('Lançamentos automáticos devem ser corrigidos na conta a receber, conta a pagar ou transferência que os originou.')
      return
    }
    setEditId(idFluxo(c))
    setForm({
      ...c,
      data:String(c.data||'').slice(0,10),
      tipo:String(c.tipo||'ENTRADA').toUpperCase(),
      valor:String(c.valor??''),
      categoria:c.categoria||'',
      banco_id:c.banco_id||'',
      forma_pagamento:c.forma_pagamento||'',
      observacoes:c.observacoes||''
    })
    setModal('fluxo')
  }

  function abrirLoteReceber() {
    const inicial = {
      cliente_id:'', cliente_nome:'', descricao_base:'', parcela_inicial:1,
      quantidade:3, total_parcelas:3, valor:'', primeiro_vencimento:'',
      categoria:'', forma_pagamento:'', banco_id:'', documento:'', observacoes:'',
      multa_percentual:2, juros_mensal_percentual:1
    }
    setEditId('')
    setLote(inicial)
    setParcelasLote([])
    setModal('receber-lote')
  }

  function gerarParcelasLote(base = lote) {
    const quantidade = Math.max(1, Math.min(60, Number(base.quantidade || 0)))
    const inicial = Math.max(1, Number(base.parcela_inicial || 1))
    const total = Math.max(inicial + quantidade - 1, Number(base.total_parcelas || 0))
    if (!base.primeiro_vencimento) throw new Error('Informe o primeiro vencimento.')
    if (!(Number(base.valor) > 0)) throw new Error('Informe um valor por parcela maior que zero.')
    if (!base.descricao_base?.trim()) throw new Error('Informe a descrição base.')

    const linhas = Array.from({length: quantidade}, (_, i) => {
      const numero = inicial + i
      return {
        parcela_atual: numero,
        total_parcelas: total,
        descricao: `${base.descricao_base.trim()} - Parcela ${numero}/${total}`,
        valor: String(base.valor),
        data_vencimento: adicionarMesesISO(base.primeiro_vencimento, i)
      }
    })
    setParcelasLote(linhas)
    setLote({...base, quantidade, parcela_inicial:inicial, total_parcelas:total})
  }

  function atualizarParcelaLote(indice, campo, valor) {
    setParcelasLote(prev => prev.map((p,i)=>i===indice?{...p,[campo]:valor}:p))
  }

  async function salvarLoteReceber() {
    setSaving(true); setErro(''); setSucesso('')
    try {
      if (!lote.cliente_id) throw new Error('Selecione o cliente.')
      if (!parcelasLote.length) throw new Error('Gere a prévia das parcelas antes de salvar.')
      for (const p of parcelasLote) {
        if (!p.descricao?.trim() || !p.data_vencimento || !(Number(p.valor)>0)) {
          throw new Error('Revise descrição, valor e vencimento de todas as parcelas.')
        }
      }
      const parcelas = parcelasLote.map(p => ({
        cliente_id:lote.cliente_id,
        id_cliente:lote.cliente_id,
        cliente_nome:lote.cliente_nome,
        descricao:p.descricao.trim(),
        data_emissao:hoje(),
        data_vencimento:p.data_vencimento,
        valor:Number(p.valor),
        categoria:lote.categoria || '',
        forma_pagamento:lote.forma_pagamento || '',
        banco_id:lote.banco_id || '',
        documento:lote.documento || '',
        observacoes:lote.observacoes || '',
        parcela_atual:Number(p.parcela_atual),
        total_parcelas:Number(p.total_parcelas),
        recorrente:true,
        frequencia:'MENSAL',
        multa_percentual:2,
        juros_mensal_percentual:1
      }))
      const r = await criarContasReceberLote(parcelas)
      setSucesso(r?.mensagem || `${parcelas.length} parcelas criadas com sucesso.`)
      setModal('')
      setParcelasLote([])
      await carregar()
    } catch(e) {
      setErro(e?.data?.detalhe || e?.message || 'Não foi possível criar as parcelas.')
    } finally { setSaving(false) }
  }


  function abrirLotePagar() {
    setEditId('')
    setContasPagarLote([
      { fornecedor:'', descricao:'', data_vencimento:'', valor:'' },
      { fornecedor:'', descricao:'', data_vencimento:'', valor:'' },
      { fornecedor:'', descricao:'', data_vencimento:'', valor:'' }
    ])
    setForm({
      plano_conta:'',
      centro_custo:'',
      categoria:'',
      competencia:'',
      banco_id:'',
      forma_pagamento:'',
      documento:'',
      observacoes:''
    })
    setModal('pagar-lote')
  }

  function adicionarContaPagarLote() {
    setContasPagarLote(prev => [
      ...prev,
      { fornecedor:'', descricao:'', data_vencimento:'', valor:'' }
    ])
  }

  function removerContaPagarLote(indice) {
    setContasPagarLote(prev => prev.filter((_,i)=>i!==indice))
  }

  function atualizarContaPagarLote(indice, campo, valor) {
    setContasPagarLote(prev => prev.map((item,i)=>
      i===indice ? {...item,[campo]:valor} : item
    ))
  }

  async function salvarLotePagar() {
    setSaving(true); setErro(''); setSucesso('')
    try {
      const validas = contasPagarLote.filter(item =>
        item.fornecedor?.trim() ||
        item.descricao?.trim() ||
        item.data_vencimento ||
        String(item.valor||'').trim()
      )

      if (!validas.length) throw new Error('Adicione pelo menos uma conta a pagar.')
      if (validas.length > 60) throw new Error('O limite é de 60 contas por lançamento.')

      validas.forEach((item, indice) => {
        if (!item.descricao?.trim()) throw new Error(`Linha ${indice+1}: informe a descrição.`)
        if (!item.data_vencimento) throw new Error(`Linha ${indice+1}: informe o vencimento.`)
        if (!(Number(item.valor)>0)) throw new Error(`Linha ${indice+1}: informe um valor maior que zero.`)
      })

      const contas = validas.map(item => ({
        fornecedor:item.fornecedor?.trim() || '',
        descricao:item.descricao.trim(),
        data_emissao:hoje(),
        data_vencimento:item.data_vencimento,
        valor:Number(item.valor),
        plano_conta:form.plano_conta || form.centro_custo || '',
        centro_custo:form.plano_conta || form.centro_custo || '',
        categoria:form.categoria || '',
        competencia:form.competencia || '',
        banco_id:form.banco_id || '',
        forma_pagamento:form.forma_pagamento || '',
        documento:form.documento || '',
        observacoes:form.observacoes || ''
      }))

      const r = await criarContasPagarLote(contas)
      setSucesso(r?.mensagem || `${contas.length} contas a pagar criadas com sucesso.`)
      setModal('')
      setContasPagarLote([])
      await carregar()
    } catch(e) {
      setErro(e?.data?.detalhe || e?.message || 'Não foi possível criar as contas a pagar.')
    } finally {
      setSaving(false)
    }
  }

  async function salvar() {
    setSaving(true); setErro(''); setSucesso('')
    try {
      if (modal==='receber') {
        if (!form.descricao || !form.data_vencimento || !(Number(form.valor)>0)) throw new Error('Preencha descrição, vencimento e valor.')
        editId
          ? await atualizarContaReceber(editId,form)
          : await criarContaReceber({...form,multa_percentual:2,juros_mensal_percentual:1})
        setSucesso(editId?'Conta a receber atualizada.':'Conta a receber criada.')
      } else if (modal==='pagar') {
        if (!form.descricao || !form.data_vencimento || !(Number(form.valor)>0)) throw new Error('Preencha descrição, vencimento e valor.')

        if (editId) {
          await atualizarContaPagar(editId,form)
          setSucesso('Conta a pagar atualizada.')
        } else {
          if (form.lancar_pago && !form.banco_id) throw new Error('Selecione o Banco / Conta para lançar como paga.')
          if (form.lancar_pago && !form.forma_pagamento) throw new Error('Selecione a forma de pagamento para lançar como paga.')

          const dadosCriacao = {...form}
          delete dadosCriacao.lancar_pago
          delete dadosCriacao.dataPagamento

          const criada = await criarContaPagar(dadosCriacao)

          if (form.lancar_pago) {
            const contaCriada = criada?.conta || criada
            const contaId = idPagar(contaCriada)
            if (!contaId) throw new Error('Conta criada, mas não foi possível identificar o ID para registrar o pagamento.')

            await registrarPagamento(contaId,{
              valorPago:Number(form.valor),
              dataPagamento:form.dataPagamento || hoje(),
              bancoId:form.banco_id || '',
              formaPagamento:form.forma_pagamento || '',
              observacoes:form.observacoes || ''
            })
            setSucesso('Conta criada e registrada como paga.')
          } else {
            setSucesso('Conta a pagar criada.')
          }
        }
      } else if (modal==='fluxo') {
        if (!form.descricao || !(Number(form.valor)>0)) throw new Error('Preencha descrição e valor.')
        if (editId) {
          await atualizarLancamentoFluxo(editId,form)
          setSucesso('Lançamento atualizado no fluxo de caixa.')
        } else {
          await criarLancamentoFluxo(form)
          setSucesso('Lançamento criado no fluxo de caixa.')
        }
      }
      setModal(''); await carregar()
    } catch(e) { setErro(e?.data?.detalhe || e?.message || 'Não foi possível salvar.') }
    finally { setSaving(false) }
  }

  function abrirBaixa(c,tipo) {
    const saldo=num(c.saldo_aberto ?? c.valor_final ?? c.valor)
    setBaixaConta({tipo,conta:c})
    setForm({ valorPago:String(saldo.toFixed(2)), dataPagamento:hoje(), bancoId:c.banco_id||'', formaPagamento:c.forma_pagamento||'', observacoes:'' })
    setModal('baixa')
  }
  function contaAberta(c) {
    const st=String(c?.status||'PENDENTE').toUpperCase()
    return !['PAGO','CANCELADO'].includes(st) && num(c?.saldo_aberto ?? c?.valor_final ?? c?.valor) > 0
  }

  function contasSelecionadas(tipo) {
    const ids = new Set((tipo==='receber'?selecionadosReceber:selecionadosPagar).map(String))
    const origem = tipo==='receber' ? receber : pagar
    const getId = tipo==='receber' ? idReceber : idPagar
    return origem.filter(c=>ids.has(String(getId(c))) && contaAberta(c))
  }

  function toggleSelecionado(tipo,id,marcado) {
    const setFn = tipo==='receber' ? setSelecionadosReceber : setSelecionadosPagar
    setFn(prev => marcado
      ? Array.from(new Set([...prev,String(id)]))
      : prev.filter(x=>String(x)!==String(id))
    )
  }

  function selecionarTodosFiltrados(tipo,marcado) {
    const getId = tipo==='receber' ? idReceber : idPagar
    const ids = filtrados.filter(contaAberta).map(c=>String(getId(c)))
    const setFn = tipo==='receber' ? setSelecionadosReceber : setSelecionadosPagar
    setFn(marcado ? ids : [])
  }

  function abrirBaixaLote(tipo) {
    const contas = contasSelecionadas(tipo)
    if (!contas.length) {
      setErro('Selecione pelo menos uma conta em aberto.')
      return
    }
    setBaixaLoteTipo(tipo)
    setForm({
      dataPagamento:hoje(),
      bancoId:'',
      formaPagamento:'',
      observacoes:''
    })
    setModal('baixa-lote')
  }

  async function salvarBaixaLoteFinanceiro() {
    setSaving(true); setErro(''); setSucesso('')
    try {
      const contas = contasSelecionadas(baixaLoteTipo)
      if (!contas.length) throw new Error('Nenhuma conta selecionada.')
      if (!form.bancoId) throw new Error('Selecione o Banco / Conta.')
      if (!form.formaPagamento) throw new Error('Selecione a forma de pagamento.')

      let processadas = 0
      for (const conta of contas) {
        const valorPago = num(conta.saldo_aberto ?? conta.valor_final ?? conta.valor)
        const payload = {
          valorPago,
          dataPagamento:form.dataPagamento || hoje(),
          bancoId:form.bancoId,
          formaPagamento:form.formaPagamento,
          observacoes:form.observacoes || ''
        }

        if (baixaLoteTipo==='receber') {
          await registrarRecebimento(idReceber(conta),payload)
        } else {
          await registrarPagamento(idPagar(conta),payload)
        }
        processadas += 1
      }

      if (baixaLoteTipo==='receber') setSelecionadosReceber([])
      else setSelecionadosPagar([])

      setSucesso(
        baixaLoteTipo==='receber'
          ? processadas + ' recebimento(s) registrado(s).'
          : processadas + ' pagamento(s) registrado(s).'
      )
      setModal('')
      setBaixaLoteTipo('')
      await carregar()
    } catch(e) {
      setErro(e?.data?.detalhe || e?.message || 'Não foi possível concluir a baixa em lote.')
      await carregar()
    } finally {
      setSaving(false)
    }
  }

  function gerarRecibo(fluxoRecebido, conta = null) {
    try { imprimirReciboRecebimento(fluxoRecebido, conta) }
    catch (e) { setErro(e.message || 'Não foi possível gerar o recibo.') }
  }

  async function salvarBaixa() {
    setSaving(true); setErro('')
    try {
      if (!(Number(form.valorPago)>0)) throw new Error('Informe um valor maior que zero.')
      if (baixaConta.tipo==='receber') {
        const resultado = await registrarRecebimento(idReceber(baixaConta.conta),form)
        setReciboNovo(resultado?.fluxo ? {fluxo: resultado.fluxo, conta: baixaConta.conta} : null)
      } else { await registrarPagamento(idPagar(baixaConta.conta),form); setReciboNovo(null) }
      setSucesso(baixaConta.tipo==='receber'?'Recebimento registrado.':'Pagamento registrado.')
      setModal(''); setBaixaConta(null); await carregar()
    } catch(e) { setErro(e?.data?.detalhe || e?.message || 'Não foi possível registrar a baixa.') }
    finally { setSaving(false) }
  }

  async function cancelar(c,tipo) {
    if (!window.confirm(`Cancelar esta conta a ${tipo==='receber'?'receber':'pagar'}?`)) return
    setErro(''); setSucesso('')
    try { tipo==='receber' ? await cancelarContaReceber(idReceber(c)) : await cancelarContaPagar(idPagar(c)); setSucesso('Conta cancelada.'); await carregar() }
    catch(e) { setErro(e?.data?.detalhe || e?.message || 'Não foi possível cancelar.') }
  }
  async function excluirContaFinanceira(c,tipo) {
    const ehReceber = tipo==='receber'
    const pessoa = ehReceber
      ? (c.cliente_nome || c.id_cliente || 'cliente')
      : (c.fornecedor || 'fornecedor')

    const mensagem = ehReceber
      ? String(c.status||'').toUpperCase()==='CANCELADO'
        ? `Excluir definitivamente a conta CANCELADA de ${pessoa}? Esta operação não poderá ser desfeita.`
        : `Excluir definitivamente esta conta recebida de ${pessoa}? O lançamento correspondente também será removido do Fluxo de Caixa.`
      : `Excluir definitivamente esta conta paga de ${pessoa}? O lançamento correspondente também será removido do Fluxo de Caixa.`

    if (!window.confirm(mensagem)) return

    setErro('')
    setSucesso('')

    try {
      if (ehReceber) await excluirContaReceber(idReceber(c))
      else await excluirContaPagar(idPagar(c))

      setSucesso(ehReceber ? 'Conta a receber excluída.' : 'Conta paga excluída.')
      await carregar()
    } catch(e) {
      setErro(e?.data?.detalhe || e?.data?.erro || e?.message || 'Não foi possível excluir a conta.')
    }
  }

  function abrirInter(c) {
    const referencias = [c?.cliente_id,c?.id_cliente].filter(Boolean).map(String)
    const cli = clientes.find(x => {
      const ids=[x?.id,x?.id_cliente,x?.ID_CLIENTE].filter(Boolean).map(String)
      return referencias.some(ref=>ids.includes(ref))
    })
    const cpfCnpjCliente = cli?.cnpj || cli?.CNPJ || cli?.cpf || cli?.CPF || ''
    setInterConta(c)
    setForm({
      cpfCnpj: c?.inter_pagador_cpf_cnpj || cpfCnpjCliente || '',
      email: c?.inter_pagador_email || cli?.email || cli?.EMAIL || '',
      telefone: c?.inter_pagador_telefone || cli?.telefone || cli?.TELEFONE || cli?.whatsapp || cli?.WHATSAPP || '',
      endereco: c?.inter_pagador_endereco || cli?.endereco || cli?.ENDERECO || '',
      numero: c?.inter_pagador_numero || cli?.numero || cli?.NUMERO || '',
      complemento: c?.inter_pagador_complemento || cli?.complemento || cli?.COMPLEMENTO || '',
      bairro: c?.inter_pagador_bairro || cli?.bairro || cli?.BAIRRO || '',
      cidade: c?.inter_pagador_cidade || cli?.cidade || cli?.CIDADE || '',
      uf: c?.inter_pagador_uf || cli?.estado || cli?.ESTADO || cli?.uf || cli?.UF || '',
      cep: c?.inter_pagador_cep || cli?.cep || cli?.CEP || ''
    })
    setModal('inter')
  }

  async function salvarInter() {
    setSaving(true); setErro(''); setSucesso('')
    try {
      if (!interConta) throw new Error('Conta a receber não selecionada.')
      await gerarCobrancaInter(idReceber(interConta), { pagador: form })
      setSucesso('Cobrança enviada ao Banco Inter.')
      setModal('')
      setInterConta(null)
      await carregar()
    } catch(e) {
      setErro(e?.data?.detalhe || e?.message || 'Falha ao gerar cobrança Banco Inter.')
    } finally {
      setSaving(false)
    }
  }

  const [avisosInter,setAvisosInter]=useState({})
  async function avisoEmissaoInter(c,solicitar=false) {
    const id=String(idReceber(c))
    if(!id||avisosInter[id]?.busy)return
    if(solicitar&&avisosInter[id]?.ready!==true)return
    const atualizar=(value)=>setAvisosInter(prev=>({...prev,[id]:value}))
    atualizar({busy:true,ready:false,text:solicitar?'Solicitando aviso único...':'Consultando situação do aviso...'})
    const mensagens = {
      ISSUANCE_DISABLED:'Aviso de emissão desativado ou integração indisponível.',
      BANK_NOT_ISSUED:'O boleto ainda não foi emitido pelo Inter.',
      INVOICE_NOT_OPEN:'A cobrança não está em aberto.',
      OUTSIDE_ISSUANCE_WINDOW:'Emissão fora da janela automática de 72 horas ou anterior à ativação. Nenhum reenvio realizado.',
      CONSENT_NOT_VERIFIED:'Consentimento financeiro ou telefone atual não verificado.',
      CONSENT_AFTER_ISSUANCE:'Consentimento registrado após a emissão. Não haverá envio retroativo.',
      MESSAGE_NOT_ELIGIBLE:'Dados da cobrança, vencimento ou link de pagamento não elegíveis.',
      BANK_NOT_VERIFIED:'Não foi possível confirmar o boleto no Banco Inter.',
      ORIGIN_UNVERIFIED:'O estado do boleto ou os dados de origem não passaram pela validação.',
      CENTRAL_STOP_OR_CONSENT_CONFLICT:'A Central bloqueou o contato ou identificou conflito de consentimento.',
      CENTRAL_QUEUE_BLOCKED:'A Central recusou o aviso.',
      ALREADY_CLAIMED:'Já há uma tentativa em andamento. Não houve novo disparo.',
      NETWORK_OR_RESPONSE_UNCERTAIN:'Resultado incerto. Consulte a Central antes de qualquer nova tentativa.'
    }

    try {
      const r=await (solicitar?solicitarAvisoEmissaoInter(id):consultarAvisoEmissaoInter(id))
      const reason=String(r?.reason||'RESPOSTA_INDISPONIVEL')
      let text,ready=false
      if(!solicitar&&r?.canRequest===true&&reason==='READY'){
        ready=true;text='Cobrança elegível. Confirme abaixo para solicitar um único aviso.'
      }else if(reason==='ALREADY_RECORDED'){
        text='Aviso já registrado: '+(r.localStatus||'UNKNOWN')+'. Nenhum novo disparo. O registro não confirma entrega.'
      }else if(r?.queued){
        text='Aviso aceito pela Central. Entrega ainda não confirmada pela Meta.'
      }else{
        text=mensagens[reason]||(reason.startsWith('CRM_CONSENT_')?'Preferência de comunicação bloqueou o envio.':'Aviso não solicitado.')
      }
      atualizar({busy:false,ready,text,reason})
    }catch(e){
      atualizar({busy:false,ready:false,reason:'CONSULTA_INDISPONIVEL',text:solicitar?'Resultado do pedido incerto. Não reenvie; consulte o status primeiro.':'Consulta indisponível: '+(e?.data?.reason||e?.message||'Falha de comunicação')})
    }
  }

  async function acaoInter(c,acao) {
    setErro(''); setSucesso('')
    if (acao==='gerar') {
      abrirInter(c)
      return
    }
    try {
      await sincronizarCobrancaInter(idReceber(c))
      setSucesso('Cobrança sincronizada com o Banco Inter.')
      await carregar()
    } catch(e) { setErro(e?.data?.detalhe || e?.message || 'Falha na operação Banco Inter.') }
  }

  // Catálogo sugerido pelo histórico de contas a pagar, incluindo contas quitadas.
  // A criação de uma nova conta com um nome inédito o disponibiliza automaticamente.
  const fornecedoresHistorico = useMemo(() => {
    const nomes = new Map()
    for (const conta of pagar) {
      const nome = String(conta.fornecedor || '').trim().replace(/\s+/g, ' ')
      if (!nome) continue
      const chave = nome.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt-BR')
      if (!nomes.has(chave)) nomes.set(chave, { nome, contas:0, pagas:0 })
      const atual = nomes.get(chave)
      atual.contas++
      if (String(conta.status || '').toUpperCase() === 'PAGO' || Number(conta.valor_pago || 0) > 0) atual.pagas++
    }
    return [...nomes.values()].sort((a,b) => a.nome.localeCompare(b.nome,'pt-BR',{sensitivity:'base'}))
  }, [pagar])
  const [mostrarFornecedores, setMostrarFornecedores] = useState(false)

  const btnNovo = aba==='receber'?'+ Nova conta a receber':aba==='pagar'?'+ Nova conta a pagar':'+ Novo lançamento'

  return <div className="page-shell fin-page">
    <div className="page-heading fin-heading"><div><p className="eyebrow pink">FINANCEIRO 3.0</p><h1>Financeiro</h1><p>Contas a receber, contas a pagar, fluxo de caixa e Banco Inter conectados à API Node/PostgreSQL.</p></div><div className="fin-head-actions"><button className="secondary-button" onClick={carregar}>Atualizar</button><button className="secondary-button" onClick={()=>setMostrarFornecedores(v=>!v)}>Fornecedores ({fornecedoresHistorico.length})</button><button className="secondary-button" onClick={abrirBancos}>Bancos / Contas</button><button className="secondary-button" onClick={abrirTransferencia}>Transferir entre contas</button><button className="secondary-button" onClick={abrirConsultaFinanceira}>Consulta / Relatórios</button><button className="secondary-button" onClick={abrirRelatorioPrevisao}>Relatório de previsão</button><button className="secondary-button" onClick={abrirBackup}>Backup do Sistema</button>{aba==='receber'&&<button className="secondary-button" onClick={abrirLoteReceber}>+ Várias parcelas</button>}{aba==='pagar'&&<button className="secondary-button" onClick={abrirLotePagar}>+ Várias contas a pagar</button>}<button className="primary-button" onClick={abrirNovo}>{btnNovo}</button></div></div>

    {erro && <div className="form-message error">{erro}</div>}
    {sucesso && <div className="form-message success">{sucesso} {reciboNovo && <button type="button" className="secondary-button" style={{marginLeft:12}} onClick={()=>gerarRecibo(reciboNovo.fluxo,reciboNovo.conta)}>Gerar recibo / salvar PDF</button>}</div>}
    {mostrarFornecedores && <section className="fin-full" style={{background:'#fff',border:'1px solid #ead5df',borderRadius:14,padding:16,margin:'14px 0'}}>
      <h3>Fornecedores do histórico financeiro ({fornecedoresHistorico.length})</h3>
      <p>Lista sem nomes duplicados, construída a partir das contas a pagar já registradas. Novos fornecedores aparecem após salvar a primeira conta em seu nome.</p>
      <div style={{maxHeight:320,overflowY:'auto'}}>{fornecedoresHistorico.length ? fornecedoresHistorico.map(f=><div key={f.nome} style={{padding:'9px 4px',borderBottom:'1px solid #eee',display:'flex',justifyContent:'space-between',gap:12}}><strong>{f.nome}</strong><span>{f.contas} conta(s) · {f.pagas} com pagamento</span></div>) : <p>Nenhum fornecedor encontrado no histórico de contas a pagar.</p>}</div>
    </section>}



    <section className="fin-notification-center">
      <div className="fin-notification-summary">
        <div><span>CONTAS EM ATRASO</span><strong>{notificacoesFinanceiras.atrasados.length}</strong><small>{moeda(notificacoesFinanceiras.totalAtrasado)} em aberto</small></div>
        <div><span>RECEBIMENTOS RECENTES</span><strong>{notificacoesFinanceiras.recebimentos.length}</strong><small>últimos lançamentos encontrados</small></div>
      </div>
      <div className="fin-notification-lists">
        <article><div className="fin-notification-title"><strong>⚠️ Atrasados</strong><span>{notificacoesFinanceiras.atrasados.length}</span></div>
          {notificacoesFinanceiras.atrasados.slice(0,6).map(c=><button key={idReceber(c)} onClick={()=>{setAba('receber');setBusca(c.cliente_nome||c.descricao||'')}}><span><b>{txt(c.cliente_nome||c.descricao)}</b><small>Venceu em {dataBR(c.data_vencimento)}</small></span><strong>{moeda(c.saldo_aberto??c.valor_final??c.valor)}</strong></button>)}
          {!notificacoesFinanceiras.atrasados.length&&<p>Nenhuma conta em atraso.</p>}
        </article>
        <article><div className="fin-notification-title"><strong>✅ Pagamentos recebidos</strong><span>{notificacoesFinanceiras.recebimentos.length}</span></div>
          {notificacoesFinanceiras.recebimentos.slice(0,6).map((x,i)=><div className="fin-received-item" key={x.fluxo_id||x.id||i}><span><b>{txt(x.descricao,'Recebimento')}</b><small>{dataBR(x.data||x.criado_em)} • {txt(x.forma_pagamento,'Forma não informada')}</small></span><strong>{moeda(x.valor||x.entrada)}</strong></div>)}
          {!notificacoesFinanceiras.recebimentos.length&&<p>Nenhum recebimento encontrado.</p>}
        </article>
      </div>
    </section>

    <div className="fin-kpis">
      <div className="fin-kpi"><span>A RECEBER EM ABERTO</span><strong>{moeda(resumo.rAberto)}</strong></div>
      <div className="fin-kpi"><span>RECEBIDO</span><strong>{moeda(resumo.rPago)}</strong></div>
      <div className="fin-kpi"><span>A PAGAR EM ABERTO</span><strong>{moeda(resumo.pAberto)}</strong></div>
      <div className="fin-kpi"><span>PAGO</span><strong>{moeda(resumo.pPago)}</strong></div>
      <div className="fin-kpi"><span>SALDO DO FLUXO</span><strong>{moeda(resumo.caixa)}</strong></div>
    </div>

    <div className="fin-panel">
      <div className="fin-tabs">
        <button className={aba==='receber'?'active':''} onClick={()=>{setAba('receber');setStatus('TODOS')}}>Contas a receber ({receber.length})</button>
        <button className={aba==='pagar'?'active':''} onClick={()=>{setAba('pagar');setStatus('TODOS')}}>Contas a pagar ({pagar.length})</button>
        <button className={aba==='fluxo'?'active':''} onClick={()=>{setAba('fluxo');setStatus('TODOS')}}>Fluxo de caixa ({fluxo.length})</button>
      </div>
      <div className="fin-filters">
        <input value={busca} onChange={e=>setBusca(e.target.value)} placeholder="Buscar descrição, cliente, fornecedor, categoria..." />
        {aba!=='fluxo'&&(
          <label className="fin-date-filter fin-status-filter">
            <span>Status</span>
            <select value={status} onChange={e=>setStatus(e.target.value)}>
              <option value="TODOS">Todos os status</option>
              <option value="PENDENTE">Pendente</option>
              <option value="PARCIAL">Parcial</option>
              <option value="PAGO">Pago</option>
              <option value="CANCELADO">Cancelado</option>
            </select>
          </label>
        )}
        <label className="fin-date-filter"><span>De</span><input type="date" value={dataInicio} onChange={e=>setDataInicio(e.target.value)} /></label>
        <label className="fin-date-filter"><span>Até</span><input type="date" value={dataFim} onChange={e=>setDataFim(e.target.value)} /></label>
        {(dataInicio||dataFim)&&<button type="button" className="fin-clear-filter" onClick={()=>{setDataInicio('');setDataFim('')}}>Limpar período</button>}
      </div>

      {aba!=='fluxo' && contasSelecionadas(aba).length>0 && (
        <div style={{
          display:'flex',alignItems:'center',justifyContent:'space-between',gap:12,
          padding:'12px 14px',margin:'0 0 12px',border:'1px solid #ead5df',
          borderRadius:12,background:'#fff8fb',flexWrap:'wrap'
        }}>
          <div>
            <strong>{contasSelecionadas(aba).length} conta(s) selecionada(s)</strong>
            <div style={{fontSize:12,opacity:.72}}>
              Total: {moeda(contasSelecionadas(aba).reduce((s,c)=>s+num(c.saldo_aberto??c.valor_final??c.valor),0))}
            </div>
          </div>
          <button
            type="button"
            className="primary-button"
            onClick={()=>abrirBaixaLote(aba)}
          >
            {aba==='receber'?'Receber selecionadas':'Pagar selecionadas'}
          </button>
        </div>
      )}

      {loading ? <div className="fin-empty">Carregando financeiro...</div> : aba==='receber' ? <div className="fin-table-wrap"><table className="fin-table"><thead><tr><th><input type="checkbox" aria-label="Selecionar todas as contas a receber" onChange={e=>selecionarTodosFiltrados('receber',e.target.checked)} /></th><th>Vencimento</th><th>Descrição / Cliente</th><th>Valor</th><th>Pago</th><th>Saldo</th><th>Status</th><th>Banco Inter</th><th></th></tr></thead><tbody>{filtrados.map(c=>{const st=String(c.status||'PENDENTE').toUpperCase();const temInter=!!c.inter_codigo_solicitacao;return <tr key={idReceber(c)}><td><input type="checkbox" disabled={!contaAberta(c)} checked={selecionadosReceber.includes(String(idReceber(c)))} onChange={e=>toggleSelecionado('receber',idReceber(c),e.target.checked)} aria-label="Selecionar conta a receber" /></td><td>{dataBR(c.data_vencimento)}</td><td><strong>{txt(c.descricao)}</strong><small>{txt(c.cliente_nome || c.id_cliente,'Sem cliente')}</small></td><td>{moeda(c.valor_final??c.valor)}</td><td>{moeda(c.valor_pago)}</td><td>{moeda(c.saldo_aberto)}</td><td><span className={classeStatus(st)}>{st}</span></td><td><small className={temInter?'fin-inter-on':'fin-muted'}>{temInter?txt(c.inter_status,'EMITIDA'):'Não emitida'}</small></td><td><div className="fin-actions"><button onClick={()=>editarReceber(c)}>Editar</button>{!['PAGO','CANCELADO'].includes(st)&&<button onClick={()=>abrirBaixa(c,'receber')}>Receber</button>}{!['PAGO','CANCELADO'].includes(st)&&<button onClick={()=>acaoInter(c,temInter?'sync':'gerar')}>{temInter?'Sincronizar Inter':'Gerar Inter'}</button>}{temInter&&!['PAGO','CANCELADO'].includes(st)&&<button type="button" disabled={!!avisosInter[String(idReceber(c))]?.busy} onClick={()=>avisoEmissaoInter(c)} title="Consultar situação sem enviar mensagem">Aviso WhatsApp</button>}{!['PAGO','CANCELADO'].includes(st)&&<button className="danger" onClick={()=>cancelar(c,'receber')}>Cancelar</button>}{['PAGO','CANCELADO'].includes(st)&&<button className="danger" onClick={()=>excluirContaFinanceira(c,'receber')}>Excluir</button>}</div>{avisosInter[String(idReceber(c))]&&<div role="status" aria-live="polite" style={{marginTop:8,maxWidth:340,whiteSpace:'normal',fontSize:12,lineHeight:1.4}}><strong>{avisosInter[String(idReceber(c))].text}</strong>{avisosInter[String(idReceber(c))].reason&&<small style={{display:'block'}}>Código: {avisosInter[String(idReceber(c))].reason}</small>}{avisosInter[String(idReceber(c))].ready&&<button type="button" className="secondary-button" onClick={()=>avisoEmissaoInter(c,true)}>Confirmar envio individual</button>}</div>}</td></tr>})}</tbody></table>{!filtrados.length&&<div className="fin-empty">Nenhuma conta encontrada.</div>}</div>
      : aba==='pagar' ? <div className="fin-table-wrap"><table className="fin-table"><thead><tr><th><input type="checkbox" aria-label="Selecionar todas as contas a pagar" onChange={e=>selecionarTodosFiltrados('pagar',e.target.checked)} /></th><th>Vencimento</th><th>Descrição / Fornecedor</th><th>Plano de conta</th><th>Valor</th><th>Pago</th><th>Saldo</th><th>Status</th><th></th></tr></thead><tbody>{filtrados.map(c=>{const st=String(c.status||'PENDENTE').toUpperCase();return <tr key={idPagar(c)}><td><input type="checkbox" disabled={!contaAberta(c)} checked={selecionadosPagar.includes(String(idPagar(c)))} onChange={e=>toggleSelecionado('pagar',idPagar(c),e.target.checked)} aria-label="Selecionar conta a pagar" /></td><td>{dataBR(c.data_vencimento)}</td><td><strong>{txt(c.descricao)}</strong><small>{txt(c.fornecedor,'Sem fornecedor')}</small></td><td>{txt(c.plano_conta || c.centro_custo)}</td><td>{moeda(c.valor_final??c.valor)}</td><td>{moeda(c.valor_pago)}</td><td>{moeda(c.saldo_aberto)}</td><td><span className={classeStatus(st)}>{st}</span></td><td><div className="fin-actions"><button onClick={()=>editarPagar(c)}>Editar</button>{!['PAGO','CANCELADO'].includes(st)&&<button onClick={()=>abrirBaixa(c,'pagar')}>Pagar</button>}{!['PAGO','CANCELADO'].includes(st)&&<button className="danger" onClick={()=>cancelar(c,'pagar')}>Cancelar</button>}{st==='PAGO'&&<button className="danger" onClick={()=>excluirContaFinanceira(c,'pagar')}>Excluir</button>}</div></td></tr>})}</tbody></table>{!filtrados.length&&<div className="fin-empty">Nenhuma conta encontrada.</div>}</div>
      : <div className="fin-table-wrap"><table className="fin-table"><thead><tr><th>Data</th><th>Tipo</th><th>Descrição</th><th>Cliente / Fornecedor</th><th>Categoria</th><th>Banco</th><th>Forma</th><th>Valor</th><th>Origem</th><th></th></tr></thead><tbody>{filtrados.map(c=>{const tipo=String(c.tipo||'').toUpperCase();const manual=String(c.origem||'').toUpperCase()==='LANCAMENTO_MANUAL';const podeRecibo=tipo==='ENTRADA'&&String(c.origem||'').toUpperCase()==='CONTAS_RECEBER';return <tr key={idFluxo(c)}><td>{dataBR(c.data)}</td><td><span className={`fin-badge ${tipo==='ENTRADA'?'fin-ok':'fin-danger'}`}>{tipo}</span></td><td><strong>{txt(c.descricao)}</strong></td><td>{txt(c.pessoa_nome)}</td><td>{txt(c.categoria)}</td><td>{nomeBancoId(c.banco_id)}</td><td>{txt(c.forma_pagamento)}</td><td className={tipo==='ENTRADA'?'fin-money-in':'fin-money-out'}>{tipo==='ENTRADA'?'+ ':'- '}{moeda(c.valor)}</td><td>{txt(c.origem)}</td><td><div className="fin-actions">{podeRecibo&&<button type="button" onClick={()=>gerarRecibo(c,receber.find(r=>String(idReceber(r))===String(c.referencia_id)))}>Gerar recibo</button>}{manual?<button onClick={()=>editarFluxo(c)}>Editar</button>:String(c.origem||'').toUpperCase()==='CONTAS_PAGAR'?<button onClick={()=>editarPagamentoOrigem(c)} title="Editar conta paga e sincronizar com o fluxo de caixa">Editar conta paga</button>:recebimentoInterCorrigivel(c)?<button type="button" onClick={()=>abrirCorrecaoRecebimento(c)} title="Corrigir valor efetivamente recebido sem duplicar o fluxo">Corrigir recebimento</button>:<small className="fin-muted">Automático</small>}</div></td></tr>})}</tbody></table>{!filtrados.length&&<div className="fin-empty">Nenhum lançamento encontrado.</div>}</div>}
    </div>

    {(modal==='receber'||modal==='pagar') && <Modal title={`${editId?'Editar':'Nova'} conta a ${modal==='receber'?'receber':'pagar'}`} onClose={()=>setModal('')} onSave={salvar} saving={saving}><div className="fin-form-grid">
      {modal==='receber' ? <><Field label="Cliente" full><select value={form.cliente_id||form.id_cliente||''} onChange={e=>{const c=clientes.find(x=>String(clienteId(x))===e.target.value);setForm({...form,cliente_id:e.target.value,id_cliente:e.target.value,cliente_nome:c?clienteNome(c):''})}}><option value="">Sem cliente vinculado</option>{clientes.map(c=><option key={clienteId(c)} value={clienteId(c)}>{clienteNome(c)}</option>)}</select></Field></> : <Field label="Fornecedor" full><input list="financeiro-fornecedores" placeholder="Selecione ou digite um novo fornecedor" value={form.fornecedor||''} onChange={e=>setForm({...form,fornecedor:e.target.value})}/><datalist id="financeiro-fornecedores">{fornecedoresHistorico.map(f=><option key={f.nome} value={f.nome}/>)}</datalist></Field>}
      <Field label="Descrição" full><input autoFocus value={form.descricao||''} onChange={e=>setForm({...form,descricao:e.target.value})}/></Field>
      <Field label="Data de emissão"><input type="date" value={String(form.data_emissao||'').slice(0,10)} onChange={e=>setForm({...form,data_emissao:e.target.value})}/></Field>
      <Field label="Vencimento"><input type="date" value={String(form.data_vencimento||'').slice(0,10)} onChange={e=>setForm({...form,data_vencimento:e.target.value})}/></Field>
       {modal==='pagar'&&editId&&String(form.status||'').toUpperCase()==='PAGO'&&<><Field label="Data do pagamento"><input type="date" value={String(form.data_pagamento||'').slice(0,10)} onChange={e=>setForm({...form,data_pagamento:e.target.value})}/></Field><div className="fin-full fin-inter-help">Esta conta já está paga. Ao salvar, o sistema mantém o status PAGO e sincroniza a correção com o fluxo de caixa. Contas com várias baixas têm restrições na edição de valor, data e banco.</div></>}
      <Field label="Valor"><input type="number" step="0.01" min="0" value={form.valor??''} onChange={e=>setForm({...form,valor:e.target.value})}/></Field>
      {modal==='receber'&&!editId&&<>
        <Field label="Multa por atraso"><input type="text" value="2%" readOnly disabled /></Field>
        <Field label="Juros de mora"><input type="text" value="1% ao mês" readOnly disabled /></Field>
        <div className="fin-full" style={{padding:'10px 12px',border:'1px solid #ead5df',borderRadius:10,background:'#fff8fb',fontSize:12}}>
          Estes encargos ficam fixos para novas parcelas e são enviados automaticamente ao Banco Inter ao gerar a cobrança. A incidência começa após o vencimento.
        </div>
      </>}
      {modal==='pagar' ? <>
        <Field label="Plano de conta">
          <select
            value={form.plano_conta||form.centro_custo||''}
            onChange={e=>{
              const plano=e.target.value
              setForm({...form,plano_conta:plano,centro_custo:plano,categoria:''})
            }}
          >
            <option value="">Selecione o plano de conta...</option>
            {Object.keys(PLANOS_CONTAS).map(plano=><option key={plano} value={plano}>{plano}</option>)}
          </select>
        </Field>
        <Field label="Categoria">
          <select
            value={form.categoria||''}
            disabled={!(form.plano_conta||form.centro_custo)}
            onChange={e=>setForm({...form,categoria:e.target.value})}
          >
            <option value="">
              {(form.plano_conta||form.centro_custo) ? 'Selecione a categoria...' : 'Selecione primeiro o plano de conta'}
            </option>
            {(PLANOS_CONTAS[form.plano_conta||form.centro_custo]||[]).map(categoria=><option key={categoria} value={categoria}>{categoria}</option>)}
          </select>
        </Field>
      </> : <Field label="Categoria"><input value={form.categoria||''} onChange={e=>setForm({...form,categoria:e.target.value})}/></Field>}
      <Field label="Competência"><input value={form.competencia||''} onChange={e=>setForm({...form,competencia:e.target.value})} placeholder="Ex.: 09/2026"/></Field>
      <Field label="Banco / Conta"><select value={form.banco_id||''} onChange={e=>setForm({...form,banco_id:e.target.value})}><option value="">Não informado</option>{bancos.filter(b=>b.ativo!==false).map(b=><option key={idBanco(b)} value={idBanco(b)}>{nomeBanco(b)}</option>)}</select></Field>
      <Field label="Forma de pagamento"><select value={form.forma_pagamento||''} onChange={e=>setForm({...form,forma_pagamento:e.target.value})}><option value="">Não informada</option><option>PIX</option><option>BOLETO</option><option>CARTAO</option><option>DINHEIRO</option><option>TRANSFERENCIA</option><option>DEBITO_AUTOMATICO</option></select></Field>
      {modal==='pagar'&&!editId&&<div className="fin-full" style={{padding:'12px 14px',border:'1px solid #ead5df',borderRadius:12,background:'#fff8fb'}}>
        <label style={{display:'flex',alignItems:'center',gap:10,fontWeight:700,cursor:'pointer'}}>
          <input
            type="checkbox"
            checked={!!form.lancar_pago}
            onChange={e=>setForm({...form,lancar_pago:e.target.checked,dataPagamento:e.target.checked?(form.dataPagamento||hoje()):''})}
          />
          Lançar esta conta como já paga
        </label>
        {form.lancar_pago&&<div style={{marginTop:10,maxWidth:280}}>
          <label className="fin-field">
            <span>Data do pagamento</span>
            <input type="date" value={form.dataPagamento||hoje()} onChange={e=>setForm({...form,dataPagamento:e.target.value})}/>
          </label>
          <small>Banco / Conta e Forma de pagamento acima serão usados para gerar a saída no fluxo de caixa.</small>
        </div>}
      </div>}
      <Field label="Documento"><input value={form.documento||''} onChange={e=>setForm({...form,documento:e.target.value})}/></Field>
      <Field label="Observações" full><textarea rows="3" value={form.observacoes||''} onChange={e=>setForm({...form,observacoes:e.target.value})}/></Field>
    </div></Modal>}

    {modal==='receber-lote' && <Modal title="Lançar várias parcelas" eyebrow="CONTAS A RECEBER" onClose={()=>{setModal('');setParcelasLote([])}} onSave={salvarLoteReceber} saving={saving} saveLabel={`Salvar ${parcelasLote.length || ''} parcelas`.trim()}><div className="fin-form-grid">
      <Field label="Cliente" full><select value={lote.cliente_id||''} onChange={e=>{const c=clientes.find(x=>String(clienteId(x))===e.target.value);setLote({...lote,cliente_id:e.target.value,cliente_nome:c?clienteNome(c):''});setParcelasLote([])}}><option value="">Selecione o cliente</option>{clientes.map(c=><option key={clienteId(c)} value={clienteId(c)}>{clienteNome(c)}</option>)}</select></Field>
      <Field label="Descrição base" full><input value={lote.descricao_base||''} onChange={e=>{setLote({...lote,descricao_base:e.target.value});setParcelasLote([])}} placeholder="Ex.: Mentoria Empresarial"/></Field>
      <Field label="Parcela inicial"><input type="number" min="1" value={lote.parcela_inicial} onChange={e=>{setLote({...lote,parcela_inicial:e.target.value});setParcelasLote([])}}/></Field>
      <Field label="Quantidade a lançar"><input type="number" min="1" max="60" value={lote.quantidade} onChange={e=>{setLote({...lote,quantidade:e.target.value});setParcelasLote([])}}/></Field>
      <Field label="Total de parcelas do contrato"><input type="number" min="1" value={lote.total_parcelas} onChange={e=>{setLote({...lote,total_parcelas:e.target.value});setParcelasLote([])}}/></Field>
      <Field label="Valor por parcela"><input type="number" step="0.01" min="0" value={lote.valor} onChange={e=>{setLote({...lote,valor:e.target.value});setParcelasLote([])}}/></Field>
      <Field label="Primeiro vencimento"><input type="date" value={lote.primeiro_vencimento} onChange={e=>{setLote({...lote,primeiro_vencimento:e.target.value});setParcelasLote([])}}/></Field>
      <Field label="Multa por atraso"><input type="text" value="2%" readOnly disabled /></Field>
      <Field label="Juros de mora"><input type="text" value="1% ao mês" readOnly disabled /></Field>
      <div className="fin-full" style={{padding:'10px 12px',border:'1px solid #ead5df',borderRadius:10,background:'#fff8fb',fontSize:12}}>
        Regra fixa para todas as novas parcelas: multa de 2% e juros de 1% ao mês, aplicados após o vencimento nas cobranças Banco Inter.
      </div>
      <Field label="Categoria"><input value={lote.categoria||''} onChange={e=>setLote({...lote,categoria:e.target.value})}/></Field>
      <Field label="Banco / Conta"><select value={lote.banco_id||''} onChange={e=>setLote({...lote,banco_id:e.target.value})}><option value="">Não informado</option>{bancos.filter(b=>b.ativo!==false).map(b=><option key={idBanco(b)} value={idBanco(b)}>{nomeBanco(b)}</option>)}</select></Field>
      <Field label="Forma de pagamento"><select value={lote.forma_pagamento||''} onChange={e=>setLote({...lote,forma_pagamento:e.target.value})}><option value="">Não informada</option><option>PIX</option><option>BOLETO</option><option>CARTAO</option><option>DINHEIRO</option><option>TRANSFERENCIA</option><option>DEBITO_AUTOMATICO</option></select></Field>
      <Field label="Documento"><input value={lote.documento||''} onChange={e=>setLote({...lote,documento:e.target.value})}/></Field>
      <Field label="Observações" full><textarea rows="2" value={lote.observacoes||''} onChange={e=>setLote({...lote,observacoes:e.target.value})}/></Field>
      <div className="fin-full fin-lote-actions"><button type="button" className="secondary-button" onClick={()=>{try{setErro('');gerarParcelasLote(lote)}catch(e){setErro(e.message)}}}>Gerar / atualizar prévia</button><small>As datas são geradas mês a mês e podem ser alteradas antes de salvar.</small></div>
      {parcelasLote.length>0&&<div className="fin-full fin-lote-preview"><div className="fin-lote-head"><strong>Prévia das parcelas</strong><span>{parcelasLote.length} lançamentos</span></div>{parcelasLote.map((p,i)=><div className="fin-lote-row" key={`${p.parcela_atual}-${i}`}><span className="fin-lote-num">{p.parcela_atual}/{p.total_parcelas}</span><input value={p.descricao} onChange={e=>atualizarParcelaLote(i,'descricao',e.target.value)} aria-label={`Descrição da parcela ${p.parcela_atual}`}/><input type="number" step="0.01" min="0" value={p.valor} onChange={e=>atualizarParcelaLote(i,'valor',e.target.value)} aria-label={`Valor da parcela ${p.parcela_atual}`}/><input type="date" value={p.data_vencimento} onChange={e=>atualizarParcelaLote(i,'data_vencimento',e.target.value)} aria-label={`Vencimento da parcela ${p.parcela_atual}`}/></div>)}</div>}
    </div></Modal>}



    {modal==='consulta-financeira' && <Modal
      title="Consulta e relatório financeiro"
      eyebrow="ANÁLISE DETALHADA"
      onClose={()=>setModal('')}
      onSave={exportarConsultaCSV}
      saving={false}
      saveLabel="Baixar CSV"
    >
      <div className="fin-form-grid">
        <Field label="Movimentação">
          <select value={consultaFinanceira.tipo} onChange={e=>setConsultaFinanceira({...consultaFinanceira,tipo:e.target.value,plano_conta:'TODOS',categoria:'TODAS',status:'TODOS'})}>
            <option value="PAGAR">Contas a pagar</option>
            <option value="RECEBIMENTOS">Contas a receber — recebimentos de clientes</option>
            <option value="RECEBER">Contas a receber — parcelas por vencimento</option>
            <option value="FLUXO">Fluxo de caixa</option>
          </select>
        </Field>
        <Field label="Status">
          <select value={consultaFinanceira.status} disabled={consultaFinanceira.tipo==='FLUXO'||consultaFinanceira.tipo==='RECEBIMENTOS'} onChange={e=>setConsultaFinanceira({...consultaFinanceira,status:e.target.value})}>
            <option value="TODOS">Todos</option><option value="PENDENTE">Pendente</option><option value="PARCIAL">Parcial</option><option value="PAGO">Pago</option><option value="CANCELADO">Cancelado</option>
          </select>
        </Field>
        <Field label="De"><input type="date" value={consultaFinanceira.inicio} onChange={e=>setConsultaFinanceira({...consultaFinanceira,inicio:e.target.value})}/></Field>
        <Field label="Até"><input type="date" value={consultaFinanceira.fim} onChange={e=>setConsultaFinanceira({...consultaFinanceira,fim:e.target.value})}/></Field>

        {consultaFinanceira.tipo==='PAGAR'&&<Field label="Plano de Conta">
          <select value={consultaFinanceira.plano_conta} onChange={e=>setConsultaFinanceira({...consultaFinanceira,plano_conta:e.target.value,categoria:'TODAS'})}>
            <option value="TODOS">Todos os planos de conta</option>
            {opcoesPlanoConta.map(v=><option key={v} value={v}>{v}</option>)}
          </select>
        </Field>}

        <Field label="Categoria">
          <select value={consultaFinanceira.categoria} onChange={e=>setConsultaFinanceira({...consultaFinanceira,categoria:e.target.value})}>
            <option value="TODAS">Todas as categorias</option>
            {opcoesCategoriaConsulta.map(v=><option key={v} value={v}>{v}</option>)}
          </select>
        </Field>

        <Field label="Banco / Conta">
          <select value={consultaFinanceira.banco_id} onChange={e=>setConsultaFinanceira({...consultaFinanceira,banco_id:e.target.value})}>
            <option value="TODOS">Todas as contas</option>
            {bancos.map(b=><option key={idBanco(b)} value={idBanco(b)}>{nomeBanco(b)}</option>)}
          </select>
        </Field>

        <Field label="Busca livre" full>
          <input value={consultaFinanceira.busca} onChange={e=>setConsultaFinanceira({...consultaFinanceira,busca:e.target.value})} placeholder="Descrição, fornecedor, cliente, documento..." />
        </Field>

        <div className="fin-full" style={{display:'grid',gridTemplateColumns:'repeat(3,minmax(0,1fr))',gap:12}}>
          <div className="fin-kpi"><span>REGISTROS</span><strong>{consultaFinanceiraResultado.itens.length}</strong><small>resultado dos filtros</small></div>
          <div className="fin-kpi"><span>{consultaFinanceira.tipo==='RECEBIMENTOS'?'TOTAL RECEBIDO':'TOTAL'}</span><strong>{moeda(consultaFinanceiraResultado.total)}</strong><small>{consultaFinanceira.tipo==='RECEBIMENTOS'?'baixas efetivas de clientes':'valor encontrado'}</small></div>
          <div className="fin-kpi"><span>{consultaFinanceira.tipo==='FLUXO'?'SALDO':'FILTRO PRINCIPAL'}</span><strong>{consultaFinanceira.tipo==='FLUXO'?moeda(consultaFinanceiraResultado.saldo):consultaFinanceira.plano_conta!=='TODOS'?consultaFinanceira.plano_conta:consultaFinanceira.categoria!=='TODAS'?consultaFinanceira.categoria:'Geral'}</strong><small>{consultaFinanceira.tipo==='PAGAR'?'plano de conta / categoria':'categoria / período'}</small></div>
        </div>

        {consultaFinanceira.tipo==='RECEBIMENTOS'&&<div className="fin-full fin-inter-help">
          Mostrando cada pagamento efetivamente recebido de clientes pela data da baixa, incluindo recebimentos parciais.
          Parcelas por vencer ficam na opção "parcelas por vencimento". Entradas manuais sem vínculo com cliente não são classificadas automaticamente.
        </div>}
        <div className="fin-full fin-inter-help">
          <strong>Filtros aplicados:</strong><br/>{descricaoFiltrosConsulta()}
        </div>

        <div className="fin-full" style={{display:'flex',justifyContent:'flex-end',gap:10,flexWrap:'wrap'}}>
          <button type="button" className="secondary-button" onClick={imprimirConsultaFinanceira}>Imprimir / salvar em PDF</button>
        </div>

        <div className="fin-full fin-bank-list">
          <div className="fin-lote-head"><strong>Prévia da consulta</strong><span>{consultaFinanceiraResultado.itens.length}</span></div>
          {consultaFinanceiraResultado.itens.slice(0,12).map((item,i)=><div className="fin-bank-row" key={item.receber_id||item.pagar_id||item.fluxo_id||item.id||i}>
            <div>
              <b>{txt(item.descricao,'Sem descrição')}</b>
              <small>
                {dataBR(dataFinanceiraConsulta(item,consultaFinanceira.tipo))}
                {consultaFinanceira.tipo==='PAGAR'&&<> • {txt(item.plano_conta,'Sem plano')} • {txt(item.categoria,'Sem categoria')}</>}
                {consultaFinanceira.tipo==='RECEBER'&&<> • {txt(item.categoria,'Sem categoria')}</>}
                {consultaFinanceira.tipo==='RECEBIMENTOS'&&<> • {txt(item.cliente_nome,'Cliente não identificado')} • RECEBIDO • {txt(item.categoria,'Sem categoria')}</>}
                {consultaFinanceira.tipo==='FLUXO'&&<> • {txt(item.categoria,'Sem categoria')}</>}
              </small>
            </div>
            <strong>{moeda(consultaFinanceira.tipo==='RECEBIMENTOS'?item.valor_recebido:consultaFinanceira.tipo==='FLUXO'?(item.valor||item.entrada||item.saida):valorConsulta(item,consultaFinanceira.tipo))}</strong>
          </div>)}
          {!consultaFinanceiraResultado.itens.length&&<p>Nenhum registro encontrado com os filtros selecionados.</p>}
        </div>
      </div>
    </Modal>}


    {modal==='previsao' && <Modal
      title="Relatório de previsão financeira"
      eyebrow="PREVISÃO POR PERÍODO"
      onClose={()=>setModal('')}
      onSave={exportarPrevisaoCSV}
      saving={false}
      saveLabel="Baixar CSV"
    >
      <div className="fin-form-grid">
        <Field label="De"><input type="date" value={relInicio} onChange={e=>setRelInicio(e.target.value)}/></Field>
        <Field label="Até"><input type="date" value={relFim} onChange={e=>setRelFim(e.target.value)}/></Field>

        <div className="fin-full" style={{display:'grid',gridTemplateColumns:'repeat(3,minmax(0,1fr))',gap:12,marginTop:4}}>
          <div className="fin-kpi"><span>PREVISÃO A RECEBER</span><strong>{moeda(previsaoPeriodo.totalReceber)}</strong><small>{previsaoPeriodo.aReceber.length} conta(s)</small></div>
          <div className="fin-kpi"><span>PREVISÃO A PAGAR</span><strong>{moeda(previsaoPeriodo.totalPagar)}</strong><small>{previsaoPeriodo.aPagar.length} conta(s)</small></div>
          <div className="fin-kpi"><span>SALDO PREVISTO</span><strong>{moeda(previsaoPeriodo.saldoPrevisto)}</strong><small>Receber − pagar</small></div>
        </div>

        <div className="fin-full fin-inter-help">
          O relatório considera contas em aberto ou parciais com vencimento dentro do período informado. Contas pagas e canceladas não entram na previsão.
        </div>

        <div className="fin-full" style={{display:'flex',justifyContent:'flex-end'}}>
          <button type="button" className="secondary-button" onClick={imprimirPrevisao}>Imprimir / salvar em PDF</button>
        </div>

        <div className="fin-full fin-bank-list">
          <div className="fin-lote-head"><strong>Próximos recebimentos</strong><span>{previsaoPeriodo.aReceber.length}</span></div>
          {previsaoPeriodo.aReceber.slice(0,8).map(c=><div className="fin-bank-row" key={idReceber(c)}>
            <div><b>{txt(c.descricao)}</b><small>{dataBR(c.data_vencimento)} • {txt(c.cliente_nome || c.id_cliente,'Sem cliente')}</small></div>
            <strong>{moeda(c.saldo_aberto ?? c.valor_final ?? c.valor)}</strong>
          </div>)}
          {!previsaoPeriodo.aReceber.length&&<p>Nenhum recebimento previsto no período.</p>}
        </div>

        <div className="fin-full fin-bank-list">
          <div className="fin-lote-head"><strong>Próximos pagamentos</strong><span>{previsaoPeriodo.aPagar.length}</span></div>
          {previsaoPeriodo.aPagar.slice(0,8).map(c=><div className="fin-bank-row" key={idPagar(c)}>
            <div><b>{txt(c.descricao)}</b><small>{dataBR(c.data_vencimento)} • {txt(c.fornecedor,'Sem fornecedor')}</small></div>
            <strong>{moeda(c.saldo_aberto ?? c.valor_final ?? c.valor)}</strong>
          </div>)}
          {!previsaoPeriodo.aPagar.length&&<p>Nenhum pagamento previsto no período.</p>}
        </div>
      </div>
    </Modal>}


    {modal==='backup' && <Modal
      title="Backup do Sistema"
      eyebrow="SEGURANÇA DE DADOS"
      onClose={()=>setModal('')}
      onSave={fazerBackupAgora}
      saving={executandoBackup || verificandoBackup}
      saveLabel="Fazer backup agora"
    >
      <div className="fin-form-grid">
        <div className="fin-full fin-inter-help">
          <strong>Backup automático diário às 18:00</strong><br/>
          Horário de Brasília • Google Drive • pasta BACKUP SISTEMA
        </div>

        <div className="fin-full fin-bank-list">
          <div className="fin-lote-head"><strong>Status</strong><span>{backupStatus?.em_execucao?'EM EXECUÇÃO':'ATIVO'}</span></div>
          {loadingBackup?<p>Carregando...</p>:
            <div className="fin-bank-row">
              <div><b>Agendamento</b><small>{backupStatus?.horario||'18:00'} • {backupStatus?.timezone||'America/Sao_Paulo'}</small></div>
              <div><small>Retenção</small><strong>{backupStatus?.retencao_dias||30} dias</strong></div>
              <span className={`fin-badge ${backupStatus?.configurado_google_drive?'fin-ok':'fin-warn'}`}>
                {backupStatus?.configurado_google_drive?'DRIVE CONECTADO':'CONFIGURAR DRIVE'}
              </span>
            </div>
          }
        </div>

        <div className="fin-full fin-inter-help">
          <button type="button" className="secondary-button" onClick={verificarBackupAgora} disabled={verificandoBackup || executandoBackup || loadingBackup || !backupStatus?.ultimo_backup?.google_drive_file_id}>
            {verificandoBackup ? "Verificando..." : "Verificar integridade do último backup"}
          </button>
          {resultadoVerificacaoBackup && <div role="status" style={{marginTop:12}}>
            <strong>Resultado: {resultadoVerificacaoBackup.status === "VERIFICADO" ? "VERIFICADO" : "FALHA"}</strong>
            <p>Checksum SHA-256: {resultadoVerificacaoBackup.checksum_verified ? "CONFIRMADO" : "FALHA"}</p>
            <p>Conteúdo: {resultadoVerificacaoBackup.payload_verified ? "VALIDADO" : "FALHA"} • Tabelas: {resultadoVerificacaoBackup.tables_verified ?? "—"} • Registros: {resultadoVerificacaoBackup.rows_verified ?? "—"}</p>
          </div>}
        </div>

        <div className="fin-full fin-bank-list">
          <div className="fin-lote-head"><strong>Últimos 5 backups</strong><span>{backupHistorico.length}</span></div>
          {backupHistorico.map(b=>
            <div className="fin-bank-row" key={b.backup_id}>
              <div>
                <b>{b.arquivo_nome||b.backup_id}</b>
                <small>{b.tipo||'BACKUP'} • {b.iniciado_em?new Date(b.iniciado_em).toLocaleString('pt-BR'):'—'}</small>
              </div>
              <div><small>Tamanho</small><strong>{b.tamanho_bytes?`${(Number(b.tamanho_bytes)/1024/1024).toFixed(2)} MB`:'—'}</strong></div>
              <span className={`fin-badge ${b.status==='SUCESSO'?'fin-ok':b.status==='FALHA'?'fin-danger':'fin-warn'}`}>{b.status}</span>
              {b.google_drive_url&&<a href={b.google_drive_url} target="_blank" rel="noreferrer">Abrir no Drive</a>}
            </div>
          )}
          {!loadingBackup&&!backupHistorico.length&&<p className="fin-empty">Nenhum backup registrado ainda.</p>}
        </div>
      </div>
    </Modal>}

    {modal==='transferencia' && <Modal
      title="Transferir entre contas"
      eyebrow="MOVIMENTAÇÃO BANCÁRIA"
      onClose={()=>setModal('')}
      onSave={salvarTransferencia}
      saving={savingTransfer}
      saveLabel="Confirmar transferência"
    >
      <div className="fin-form-grid">
        <Field label="Conta de origem" full>
          <select
            value={transferForm.banco_origem_id||''}
            onChange={e=>setTransferForm({...transferForm,banco_origem_id:e.target.value})}
          >
            <option value="">Selecione a conta de origem</option>
            {bancos.filter(b=>b.ativo!==false).map(b=>
              <option key={idBanco(b)} value={idBanco(b)}>
                {nomeBanco(b)} — saldo {moeda(saldoBancoAtual(idBanco(b)))}
              </option>
            )}
          </select>
        </Field>

        <Field label="Conta de destino" full>
          <select
            value={transferForm.banco_destino_id||''}
            onChange={e=>setTransferForm({...transferForm,banco_destino_id:e.target.value})}
          >
            <option value="">Selecione a conta de destino</option>
            {bancos.filter(b=>b.ativo!==false && String(idBanco(b))!==String(transferForm.banco_origem_id)).map(b=>
              <option key={idBanco(b)} value={idBanco(b)}>
                {nomeBanco(b)} — saldo {moeda(saldoBancoAtual(idBanco(b)))}
              </option>
            )}
          </select>
        </Field>

        <Field label="Valor">
          <input
            type="number"
            step="0.01"
            min="0"
            value={transferForm.valor||''}
            onChange={e=>setTransferForm({...transferForm,valor:e.target.value})}
            placeholder="0,00"
          />
        </Field>

        <Field label="Data">
          <input
            type="date"
            value={transferForm.data||hoje()}
            onChange={e=>setTransferForm({...transferForm,data:e.target.value})}
          />
        </Field>

        <Field label="Observações" full>
          <textarea
            rows="3"
            value={transferForm.observacoes||''}
            onChange={e=>setTransferForm({...transferForm,observacoes:e.target.value})}
            placeholder="Ex.: Transferência para reserva financeira"
          />
        </Field>

        {transferForm.banco_origem_id&&
          <div className="fin-full fin-inter-help">
            Saldo atual da origem: <strong>{moeda(saldoBancoAtual(transferForm.banco_origem_id))}</strong>.
            A transferência registrará uma saída na origem e uma entrada no destino, sem alterar o saldo geral do caixa.
          </div>
        }
      </div>
    </Modal>}

    {modal==='bancos' && <Modal
      title="Bancos e contas financeiras"
      eyebrow="FINANCEIRO V3.0"
      onClose={()=>setModal('')}
      onSave={salvarBanco}
      saving={savingBanco}
      saveLabel={bancoEditId?'Atualizar conta':'Cadastrar conta'}
    >
      <div className="fin-form-grid">
        <div className="fin-full fin-bank-manager-head">
          <div>
            <strong>{bancoEditId?'Editar banco / conta':'Novo banco / conta'}</strong>
            <small>Cadastre contas bancárias, carteiras e informe o saldo inicial.</small>
          </div>
          {bancoEditId&&<button type="button" className="secondary-button" onClick={novoBanco}>+ Novo banco</button>}
        </div>

        <Field label="Nome da conta" full>
          <input
            autoFocus
            value={bancoForm.nome||''}
            onChange={e=>setBancoForm({...bancoForm,nome:e.target.value})}
            placeholder="Ex.: Banco Inter PJ, Santander PJ, Caixa"
          />
        </Field>

        <Field label="Instituição">
          <input
            value={bancoForm.instituicao||''}
            onChange={e=>setBancoForm({...bancoForm,instituicao:e.target.value})}
            placeholder="Ex.: Banco Inter"
          />
        </Field>

        <Field label="Tipo de conta">
          <select
            value={bancoForm.tipo_conta||'CONTA_CORRENTE'}
            onChange={e=>setBancoForm({...bancoForm,tipo_conta:e.target.value})}
          >
            <option value="CONTA_CORRENTE">Conta corrente</option>
            <option value="CONTA_POUPANCA">Conta poupança</option>
            <option value="CONTA_PAGAMENTO">Conta de pagamento</option>
            <option value="CARTEIRA">Carteira / Dinheiro</option>
            <option value="OUTRA">Outra</option>
          </select>
        </Field>

        <Field label="Agência">
          <input
            value={bancoForm.agencia||''}
            onChange={e=>setBancoForm({...bancoForm,agencia:e.target.value})}
          />
        </Field>

        <Field label="Conta">
          <input
            value={bancoForm.conta||''}
            onChange={e=>setBancoForm({...bancoForm,conta:e.target.value})}
          />
        </Field>

        <Field label="Chave PIX">
          <input
            value={bancoForm.pix||''}
            onChange={e=>setBancoForm({...bancoForm,pix:e.target.value})}
          />
        </Field>

        <Field label="Saldo inicial">
          <input
            type="number"
            step="0.01"
            value={bancoForm.saldo_inicial??''}
            onChange={e=>setBancoForm({...bancoForm,saldo_inicial:e.target.value})}
            placeholder="0,00"
          />
        </Field>

        <Field label="Observações" full>
          <textarea
            rows="2"
            value={bancoForm.observacoes||''}
            onChange={e=>setBancoForm({...bancoForm,observacoes:e.target.value})}
          />
        </Field>

        <div className="fin-full fin-bank-list">
          <div className="fin-lote-head">
            <strong>Contas cadastradas</strong>
            <span>{bancos.length}</span>
          </div>

          {bancos.map(b=>
            <div className="fin-bank-row" key={idBanco(b)}>
              <div>
                <b>{nomeBanco(b)}</b>
                <small>{txt(b.instituicao,'Instituição não informada')} • {txt(b.tipo_conta,'Tipo não informado')}</small>
              </div>
              <div>
                <small>Saldo inicial</small>
                <strong>{moeda(b.saldo_inicial)}</strong>
              </div>
              <span className={`fin-badge ${b.ativo===false?'fin-danger':'fin-ok'}`}>
                {b.ativo===false?'INATIVO':'ATIVO'}
              </span>
              <button type="button" onClick={()=>editarBanco(b)}>Editar</button>
              <button type="button" className={b.ativo===false?'':'danger'} onClick={()=>alternarBanco(b)}>
                {b.ativo===false?'Reativar':'Inativar'}
              </button>
            </div>
          )}

          {!bancos.length&&<p className="fin-empty">Nenhum banco cadastrado.</p>}
        </div>
      </div>
    </Modal>}

    {modal==='pagar-lote' && <Modal
      title="Adicionar várias contas a pagar"
      eyebrow="CONTAS A PAGAR"
      onClose={()=>{setModal('');setContasPagarLote([])}}
      onSave={salvarLotePagar}
      saving={saving}
      saveLabel={`Salvar ${contasPagarLote.filter(x=>x.descricao?.trim()||x.fornecedor?.trim()||x.data_vencimento||String(x.valor||'').trim()).length || ''} contas`.trim()}
    >
      <div className="fin-form-grid">
        <Field label="Plano de conta">
          <select
            value={form.plano_conta||form.centro_custo||''}
            onChange={e=>{
              const plano=e.target.value
              setForm({...form,plano_conta:plano,centro_custo:plano,categoria:''})
            }}
          >
            <option value="">Selecione o plano de conta...</option>
            {Object.keys(PLANOS_CONTAS).map(plano=><option key={plano} value={plano}>{plano}</option>)}
          </select>
        </Field>

        <Field label="Categoria">
          <select
            value={form.categoria||''}
            disabled={!(form.plano_conta||form.centro_custo)}
            onChange={e=>setForm({...form,categoria:e.target.value})}
          >
            <option value="">
              {(form.plano_conta||form.centro_custo) ? 'Selecione a categoria...' : 'Selecione primeiro o plano de conta'}
            </option>
            {(PLANOS_CONTAS[form.plano_conta||form.centro_custo]||[]).map(categoria=><option key={categoria} value={categoria}>{categoria}</option>)}
          </select>
        </Field>

        <Field label="Competência">
          <input value={form.competencia||''} onChange={e=>setForm({...form,competencia:e.target.value})} placeholder="Ex.: 09/2026"/>
        </Field>

        <Field label="Banco / Conta">
          <select value={form.banco_id||''} onChange={e=>setForm({...form,banco_id:e.target.value})}>
            <option value="">Não informado</option>
            {bancos.filter(b=>b.ativo!==false).map(b=><option key={idBanco(b)} value={idBanco(b)}>{nomeBanco(b)}</option>)}
          </select>
        </Field>

        <Field label="Forma de pagamento">
          <select value={form.forma_pagamento||''} onChange={e=>setForm({...form,forma_pagamento:e.target.value})}>
            <option value="">Não informada</option>
            <option>PIX</option><option>BOLETO</option><option>CARTAO</option><option>DINHEIRO</option><option>TRANSFERENCIA</option><option>DEBITO_AUTOMATICO</option>
          </select>
        </Field>

        <Field label="Documento">
          <input value={form.documento||''} onChange={e=>setForm({...form,documento:e.target.value})}/>
        </Field>

        <Field label="Observações" full>
          <textarea rows="2" value={form.observacoes||''} onChange={e=>setForm({...form,observacoes:e.target.value})}/>
        </Field>

        <div className="fin-full fin-lote-actions">
          <button type="button" className="secondary-button" onClick={adicionarContaPagarLote}>+ Adicionar outra conta</button>
          <small>Plano, categoria, competência, banco e forma de pagamento serão aplicados às linhas abaixo.</small>
        </div>

        <div className="fin-full fin-lote-preview">
          <div className="fin-lote-head">
            <strong>Contas a pagar</strong>
            <span>{contasPagarLote.length} linhas</span>
          </div>

          <datalist id="financeiro-fornecedores-lote">{fornecedoresHistorico.map(f=><option key={f.nome} value={f.nome}/>)}</datalist>
        {contasPagarLote.map((item,i)=>
            <div className="fin-lote-row fin-pagar-lote-row" key={i}>
              <span className="fin-lote-num">{i+1}</span>
              <input
                value={item.fornecedor}
                onChange={e=>atualizarContaPagarLote(i,'fornecedor',e.target.value)}
                placeholder="Selecione ou digite um fornecedor"
                list="financeiro-fornecedores-lote"
                aria-label={`Fornecedor da conta ${i+1}`}
              />
              <input
                value={item.descricao}
                onChange={e=>atualizarContaPagarLote(i,'descricao',e.target.value)}
                placeholder="Descrição *"
                aria-label={`Descrição da conta ${i+1}`}
              />
              <input
                type="number"
                step="0.01"
                min="0"
                value={item.valor}
                onChange={e=>atualizarContaPagarLote(i,'valor',e.target.value)}
                placeholder="Valor *"
                aria-label={`Valor da conta ${i+1}`}
              />
              <input
                type="date"
                value={item.data_vencimento}
                onChange={e=>atualizarContaPagarLote(i,'data_vencimento',e.target.value)}
                aria-label={`Vencimento da conta ${i+1}`}
              />
              {contasPagarLote.length>1&&
                <button type="button" className="danger fin-remove-row" onClick={()=>removerContaPagarLote(i)}>×</button>
              }
            </div>
          )}
        </div>
      </div>
    </Modal>}

    {modal==='inter' && interConta && <Modal title="Dados do pagador — Banco Inter" eyebrow="GERAR BOLETO / PIX" onClose={()=>{setModal('');setInterConta(null)}} onSave={salvarInter} saving={saving} saveLabel="Gerar cobrança"><div className="fin-form-grid">
      <div className="fin-full fin-inter-help">Confira os dados do pagador. O CPF/CNPJ deve ter 11 ou 14 dígitos. Os dados informados ficarão vinculados a esta conta a receber após a emissão.</div>
      <Field label="CPF / CNPJ" full><input value={form.cpfCnpj||''} onChange={e=>setForm({...form,cpfCnpj:e.target.value})} placeholder="000.000.000-00 ou 00.000.000/0000-00"/></Field>
      <Field label="E-mail"><input type="email" value={form.email||''} onChange={e=>setForm({...form,email:e.target.value})}/></Field>
      <Field label="Telefone"><input value={form.telefone||''} onChange={e=>setForm({...form,telefone:e.target.value})} placeholder="(00) 00000-0000"/></Field>
      <Field label="CEP"><input value={form.cep||''} onChange={e=>setForm({...form,cep:e.target.value})} placeholder="00000-000"/></Field>
      <Field label="UF"><input maxLength="2" value={form.uf||''} onChange={e=>setForm({...form,uf:e.target.value.toUpperCase()})} placeholder="BA"/></Field>
      <Field label="Cidade"><input value={form.cidade||''} onChange={e=>setForm({...form,cidade:e.target.value})}/></Field>
      <Field label="Bairro"><input value={form.bairro||''} onChange={e=>setForm({...form,bairro:e.target.value})}/></Field>
      <Field label="Endereço" full><input value={form.endereco||''} onChange={e=>setForm({...form,endereco:e.target.value})}/></Field>
      <Field label="Número"><input value={form.numero||''} onChange={e=>setForm({...form,numero:e.target.value})}/></Field>
      <Field label="Complemento"><input value={form.complemento||''} onChange={e=>setForm({...form,complemento:e.target.value})}/></Field>
    </div></Modal>}


    {modal==='corrigir-recebimento' && <Modal title="Corrigir recebimento automático" eyebrow="CONCILIAÇÃO INTER" onClose={()=>{setModal('');setEditId('')}} onSave={salvarCorrecaoRecebimento} saving={saving} saveLabel="Confirmar correção"><div className="fin-form-grid">
      <div className="fin-full"><strong>{txt(form.descricao)}</strong><p>{txt(form.pessoa_nome)} · {dataBR(form.data)}</p></div>
      <Field label="Valor final da conta"><input readOnly value={moeda(form.valor_nominal)} /></Field>
      <Field label="Valor registrado"><input readOnly value={moeda(form.valor_anterior)} /></Field>
      {Number(form.valor_banco)>0&&<Field label="Total informado pelo Inter" full><input readOnly value={moeda(form.valor_banco)} /></Field>}
      <Field label="Valor efetivamente recebido"><input autoFocus type="number" min={form.valor_nominal} step="0.01" value={form.valor_recebido} onChange={e=>setForm({...form,valor_recebido:e.target.value})}/></Field>
      <Field label="Acréscimo total sobre a conta"><input readOnly value={moeda(Math.max(0,Number(form.valor_recebido||0)-Number(form.valor_nominal||0)))} /></Field>
      <Field label="Justificativa da correção" full><textarea rows="3" maxLength="500" value={form.motivo} onChange={e=>setForm({...form,motivo:e.target.value})}/></Field>
      <div className="fin-full fin-inter-help">Corrige apenas esta baixa e o valor pago da conta. Não altera o valor contratual, a data, o banco ou a cobrança emitida. O recibo usa o total corrigido. Multa e juros não são discriminados sem os valores específicos.</div>
      {erro&&<div role="alert" className="fin-full form-message error">{erro}</div>}
    </div></Modal>}

    {modal==='fluxo' && <Modal title={editId?'Editar lançamento no fluxo':'Novo lançamento no fluxo'} onClose={()=>{setModal('');setEditId('')}} onSave={salvar} saving={saving}><div className="fin-form-grid"><Field label="Tipo"><select value={form.tipo} onChange={e=>setForm({...form,tipo:e.target.value})}><option value="ENTRADA">Entrada</option><option value="SAIDA">Saída</option></select></Field><Field label="Data"><input type="date" value={form.data} onChange={e=>setForm({...form,data:e.target.value})}/></Field><Field label="Descrição" full><input autoFocus value={form.descricao} onChange={e=>setForm({...form,descricao:e.target.value})}/></Field><Field label="Valor"><input type="number" step="0.01" min="0" value={form.valor} onChange={e=>setForm({...form,valor:e.target.value})}/></Field><Field label="Categoria"><input value={form.categoria} onChange={e=>setForm({...form,categoria:e.target.value})}/></Field><Field label="Banco"><select value={form.banco_id} onChange={e=>setForm({...form,banco_id:e.target.value})}><option value="">Não informado</option>{bancos.filter(b=>b.ativo!==false).map(b=><option key={idBanco(b)} value={idBanco(b)}>{nomeBanco(b)}</option>)}</select></Field><Field label="Forma de pagamento"><input value={form.forma_pagamento} onChange={e=>setForm({...form,forma_pagamento:e.target.value})}/></Field><Field label="Observações" full><textarea rows="3" value={form.observacoes} onChange={e=>setForm({...form,observacoes:e.target.value})}/></Field></div></Modal>}

    {modal==='baixa-lote' && baixaLoteTipo && <Modal
      title={baixaLoteTipo==='receber'?'Receber contas selecionadas':'Pagar contas selecionadas'}
      eyebrow="BAIXA EM LOTE"
      onClose={()=>{setModal('');setBaixaLoteTipo('')}}
      onSave={salvarBaixaLoteFinanceiro}
      saving={saving}
      saveLabel={baixaLoteTipo==='receber'?'Confirmar recebimentos':'Confirmar pagamentos'}
    ><div className="fin-form-grid">
      <div className="fin-full" style={{padding:'12px 14px',borderRadius:12,background:'#fff8fb'}}>
        <strong>{contasSelecionadas(baixaLoteTipo).length} conta(s)</strong>
        <div>Total: {moeda(contasSelecionadas(baixaLoteTipo).reduce((s,c)=>s+num(c.saldo_aberto??c.valor_final??c.valor),0))}</div>
      </div>
      <Field label="Data"><input type="date" value={form.dataPagamento||hoje()} onChange={e=>setForm({...form,dataPagamento:e.target.value})}/></Field>
      <Field label="Banco / Conta"><select value={form.bancoId||''} onChange={e=>setForm({...form,bancoId:e.target.value})}><option value="">Selecione...</option>{bancos.filter(b=>b.ativo!==false).map(b=><option key={idBanco(b)} value={idBanco(b)}>{nomeBanco(b)}</option>)}</select></Field>
      <Field label="Forma de pagamento"><select value={form.formaPagamento||''} onChange={e=>setForm({...form,formaPagamento:e.target.value})}><option value="">Selecione...</option><option>PIX</option><option>BOLETO</option><option>CARTAO</option><option>DINHEIRO</option><option>TRANSFERENCIA</option><option>DEBITO_AUTOMATICO</option></select></Field>
      <Field label="Observações" full><textarea rows="3" value={form.observacoes||''} onChange={e=>setForm({...form,observacoes:e.target.value})}/></Field>
    </div></Modal>}

    {modal==='baixa' && baixaConta && <Modal title={baixaConta.tipo==='receber'?'Registrar recebimento':'Registrar pagamento'} onClose={()=>{setModal('');setBaixaConta(null)}} onSave={salvarBaixa} saving={saving} saveLabel={baixaConta.tipo==='receber'?'Confirmar recebimento':'Confirmar pagamento'}><div className="fin-form-grid"><Field label="Valor"><input type="number" min="0" step="0.01" value={form.valorPago} onChange={e=>setForm({...form,valorPago:e.target.value})}/></Field><Field label="Data"><input type="date" value={form.dataPagamento} onChange={e=>setForm({...form,dataPagamento:e.target.value})}/></Field><Field label="Banco"><select value={form.bancoId||''} onChange={e=>setForm({...form,bancoId:e.target.value})}><option value="">Não informado</option>{bancos.filter(b=>b.ativo!==false).map(b=><option key={idBanco(b)} value={idBanco(b)}>{nomeBanco(b)}</option>)}</select></Field><Field label="Forma de pagamento"><select value={form.formaPagamento||''} onChange={e=>setForm({...form,formaPagamento:e.target.value})}><option value="">Não informada</option><option>PIX</option><option>BOLETO</option><option>CARTAO</option><option>DINHEIRO</option><option>TRANSFERENCIA</option></select></Field><Field label="Observações" full><textarea rows="3" value={form.observacoes||''} onChange={e=>setForm({...form,observacoes:e.target.value})}/></Field></div></Modal>}
  </div>
}
