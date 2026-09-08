import { useEffect, useMemo, useState } from 'react'
import {
  listarContasReceber, criarContaReceber, atualizarContaReceber, cancelarContaReceber,
  registrarRecebimento, listarContasPagar, criarContaPagar, atualizarContaPagar,
  cancelarContaPagar, registrarPagamento, listarFluxoCaixa, criarLancamentoFluxo,
  listarBancosFinanceiro, listarClientes, gerarCobrancaInter, sincronizarCobrancaInter
} from '../services/api'

const hoje = () => new Date().toISOString().slice(0, 10)
const num = (v) => Number(v || 0)
const moeda = (v) => num(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
const dataBR = (v) => {
  const s = String(v || '').slice(0, 10)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return '—'
  const [a,m,d] = s.split('-'); return `${d}/${m}/${a}`
}
const txt = (v, f='—') => String(v ?? '').trim() || f
const idReceber = (c) => c?.receber_id || c?.RECEBER_ID || c?.id || ''
const idPagar = (c) => c?.pagar_id || c?.PAGAR_ID || c?.id || ''
const idBanco = (b) => b?.banco_id || b?.BANCO_ID || b?.id || ''
const nomeBanco = (b) => b?.nome || b?.NOME || b?.instituicao || b?.INSTITUICAO || idBanco(b)
const listaDo = (r, chave) => Array.isArray(r?.[chave]) ? r[chave] : []

function classeStatus(status) {
  const s = String(status || '').toUpperCase()
  if (s === 'PAGO') return 'fin-badge fin-ok'
  if (s === 'PARCIAL') return 'fin-badge fin-warn'
  if (s === 'CANCELADO') return 'fin-badge fin-danger'
  return 'fin-badge fin-pending'
}

const receberVazio = {
  cliente_id:'', cliente_nome:'', descricao:'', data_emissao:hoje(), data_vencimento:'', valor:'',
  categoria:'', competencia:'', forma_pagamento:'', banco_id:'', documento:'', observacoes:''
}
const pagarVazio = {
  fornecedor:'', descricao:'', data_emissao:hoje(), data_vencimento:'', valor:'', categoria:'',
  plano_conta:'', competencia:'', forma_pagamento:'', banco_id:'', documento:'', observacoes:''
}
const fluxoVazio = { tipo:'ENTRADA', data:hoje(), descricao:'', valor:'', categoria:'', banco_id:'', forma_pagamento:'', observacoes:'' }

function Modal({ title, eyebrow='FINANCEIRO V2.0', children, onClose, onSave, saving, saveLabel='Salvar' }) {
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
  const [busca, setBusca] = useState('')
  const [status, setStatus] = useState('TODOS')
  const [modal, setModal] = useState('')
  const [form, setForm] = useState({})
  const [editId, setEditId] = useState('')
  const [saving, setSaving] = useState(false)
  const [baixaConta, setBaixaConta] = useState(null)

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
    const entradas = fluxo.reduce((s,c)=>s+num(c.entrada || (String(c.tipo).toUpperCase()==='ENTRADA'?c.valor:0)),0)
    const saidas = fluxo.reduce((s,c)=>s+num(c.saida || (String(c.tipo).toUpperCase()==='SAIDA'?c.valor:0)),0)
    return {rAberto,rPago,pAberto,pPago,caixa:entradas-saidas}
  },[receber,pagar,fluxo])

  function clienteNome(c) { return c?.NOME_COMPLETO || c?.nome_completo || c?.nome || c?.RAZAO_SOCIAL || c?.razao_social || '' }
  function clienteId(c) { return c?.ID_CLIENTE || c?.id_cliente || c?.cliente_id || c?.id || '' }
  function nomeBancoId(id) { const b=bancos.find(x=>String(idBanco(x))===String(id)); return b?nomeBanco(b):'—' }

  const filtrados = useMemo(()=>{
    const q=busca.trim().toLowerCase(); const st=status.toUpperCase()
    const origem = aba==='receber'?receber:aba==='pagar'?pagar:fluxo
    return origem.filter(c=>{
      const cs=String(c.status||'').toUpperCase()
      if (aba!=='fluxo' && st!=='TODOS' && cs!==st) return false
      if (!q) return true
      return Object.values(c).map(v=>String(v??'').toLowerCase()).join(' ').includes(q)
    })
  },[aba,receber,pagar,fluxo,busca,status])

  function abrirNovo() {
    setEditId('')
    if (aba==='receber') { setForm({...receberVazio}); setModal('receber') }
    else if (aba==='pagar') { setForm({...pagarVazio}); setModal('pagar') }
    else { setForm({...fluxoVazio}); setModal('fluxo') }
  }
  function editarReceber(c) { setEditId(idReceber(c)); setForm({...c, data_emissao:String(c.data_emissao||'').slice(0,10), data_vencimento:String(c.data_vencimento||'').slice(0,10)}); setModal('receber') }
  function editarPagar(c) { setEditId(idPagar(c)); setForm({...c, data_emissao:String(c.data_emissao||'').slice(0,10), data_vencimento:String(c.data_vencimento||'').slice(0,10)}); setModal('pagar') }

  async function salvar() {
    setSaving(true); setErro(''); setSucesso('')
    try {
      if (modal==='receber') {
        if (!form.descricao || !form.data_vencimento || !(Number(form.valor)>0)) throw new Error('Preencha descrição, vencimento e valor.')
        editId ? await atualizarContaReceber(editId,form) : await criarContaReceber(form)
        setSucesso(editId?'Conta a receber atualizada.':'Conta a receber criada.')
      } else if (modal==='pagar') {
        if (!form.descricao || !form.data_vencimento || !(Number(form.valor)>0)) throw new Error('Preencha descrição, vencimento e valor.')
        editId ? await atualizarContaPagar(editId,form) : await criarContaPagar(form)
        setSucesso(editId?'Conta a pagar atualizada.':'Conta a pagar criada.')
      } else if (modal==='fluxo') {
        if (!form.descricao || !(Number(form.valor)>0)) throw new Error('Preencha descrição e valor.')
        await criarLancamentoFluxo(form); setSucesso('Lançamento criado no fluxo de caixa.')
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
  async function salvarBaixa() {
    setSaving(true); setErro('')
    try {
      if (!(Number(form.valorPago)>0)) throw new Error('Informe um valor maior que zero.')
      if (baixaConta.tipo==='receber') await registrarRecebimento(idReceber(baixaConta.conta),form)
      else await registrarPagamento(idPagar(baixaConta.conta),form)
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
  async function acaoInter(c,acao) {
    setErro(''); setSucesso('')
    try {
      if (acao==='gerar') { await gerarCobrancaInter(idReceber(c)); setSucesso('Cobrança enviada ao Banco Inter.') }
      else { await sincronizarCobrancaInter(idReceber(c)); setSucesso('Cobrança sincronizada com o Banco Inter.') }
      await carregar()
    } catch(e) { setErro(e?.data?.detalhe || e?.message || 'Falha na operação Banco Inter.') }
  }

  const btnNovo = aba==='receber'?'+ Nova conta a receber':aba==='pagar'?'+ Nova conta a pagar':'+ Novo lançamento'

  return <div className="page-shell fin-page">
    <div className="page-heading fin-heading"><div><p className="eyebrow pink">FINANCEIRO V2.0</p><h1>Financeiro</h1><p>Contas a receber, contas a pagar, fluxo de caixa e Banco Inter conectados à API Node/PostgreSQL.</p></div><div className="fin-head-actions"><button className="secondary-button" onClick={carregar}>Atualizar</button><button className="primary-button" onClick={abrirNovo}>{btnNovo}</button></div></div>

    {erro && <div className="form-message error">{erro}</div>}
    {sucesso && <div className="form-message success">{sucesso}</div>}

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
      <div className="fin-filters"><input value={busca} onChange={e=>setBusca(e.target.value)} placeholder="Buscar descrição, cliente, fornecedor, categoria..." />{aba!=='fluxo'&&<select value={status} onChange={e=>setStatus(e.target.value)}><option value="TODOS">Todos os status</option><option value="PENDENTE">Pendente</option><option value="PARCIAL">Parcial</option><option value="PAGO">Pago</option><option value="CANCELADO">Cancelado</option></select>}</div>

      {loading ? <div className="fin-empty">Carregando financeiro...</div> : aba==='receber' ? <div className="fin-table-wrap"><table className="fin-table"><thead><tr><th>Vencimento</th><th>Descrição / Cliente</th><th>Valor</th><th>Pago</th><th>Saldo</th><th>Status</th><th>Banco Inter</th><th></th></tr></thead><tbody>{filtrados.map(c=>{const st=String(c.status||'PENDENTE').toUpperCase();const temInter=!!c.inter_codigo_solicitacao;return <tr key={idReceber(c)}><td>{dataBR(c.data_vencimento)}</td><td><strong>{txt(c.descricao)}</strong><small>{txt(c.cliente_nome || c.id_cliente,'Sem cliente')}</small></td><td>{moeda(c.valor_final??c.valor)}</td><td>{moeda(c.valor_pago)}</td><td>{moeda(c.saldo_aberto)}</td><td><span className={classeStatus(st)}>{st}</span></td><td><small className={temInter?'fin-inter-on':'fin-muted'}>{temInter?txt(c.inter_status,'EMITIDA'):'Não emitida'}</small></td><td><div className="fin-actions"><button onClick={()=>editarReceber(c)}>Editar</button>{!['PAGO','CANCELADO'].includes(st)&&<button onClick={()=>abrirBaixa(c,'receber')}>Receber</button>}{!['PAGO','CANCELADO'].includes(st)&&<button onClick={()=>acaoInter(c,temInter?'sync':'gerar')}>{temInter?'Sincronizar Inter':'Gerar Inter'}</button>}{!['PAGO','CANCELADO'].includes(st)&&<button className="danger" onClick={()=>cancelar(c,'receber')}>Cancelar</button>}</div></td></tr>})}</tbody></table>{!filtrados.length&&<div className="fin-empty">Nenhuma conta encontrada.</div>}</div>
      : aba==='pagar' ? <div className="fin-table-wrap"><table className="fin-table"><thead><tr><th>Vencimento</th><th>Descrição / Fornecedor</th><th>Plano de conta</th><th>Valor</th><th>Pago</th><th>Saldo</th><th>Status</th><th></th></tr></thead><tbody>{filtrados.map(c=>{const st=String(c.status||'PENDENTE').toUpperCase();return <tr key={idPagar(c)}><td>{dataBR(c.data_vencimento)}</td><td><strong>{txt(c.descricao)}</strong><small>{txt(c.fornecedor,'Sem fornecedor')}</small></td><td>{txt(c.plano_conta || c.centro_custo)}</td><td>{moeda(c.valor_final??c.valor)}</td><td>{moeda(c.valor_pago)}</td><td>{moeda(c.saldo_aberto)}</td><td><span className={classeStatus(st)}>{st}</span></td><td><div className="fin-actions"><button onClick={()=>editarPagar(c)}>Editar</button>{!['PAGO','CANCELADO'].includes(st)&&<button onClick={()=>abrirBaixa(c,'pagar')}>Pagar</button>}{!['PAGO','CANCELADO'].includes(st)&&<button className="danger" onClick={()=>cancelar(c,'pagar')}>Cancelar</button>}</div></td></tr>})}</tbody></table>{!filtrados.length&&<div className="fin-empty">Nenhuma conta encontrada.</div>}</div>
      : <div className="fin-table-wrap"><table className="fin-table"><thead><tr><th>Data</th><th>Tipo</th><th>Descrição</th><th>Categoria</th><th>Banco</th><th>Forma</th><th>Valor</th><th>Origem</th></tr></thead><tbody>{filtrados.map(c=>{const tipo=String(c.tipo||'').toUpperCase();return <tr key={c.fluxo_id||c.id}><td>{dataBR(c.data)}</td><td><span className={`fin-badge ${tipo==='ENTRADA'?'fin-ok':'fin-danger'}`}>{tipo}</span></td><td><strong>{txt(c.descricao)}</strong></td><td>{txt(c.categoria)}</td><td>{nomeBancoId(c.banco_id)}</td><td>{txt(c.forma_pagamento)}</td><td className={tipo==='ENTRADA'?'fin-money-in':'fin-money-out'}>{tipo==='ENTRADA'?'+ ':'- '}{moeda(c.valor)}</td><td>{txt(c.origem)}</td></tr>})}</tbody></table>{!filtrados.length&&<div className="fin-empty">Nenhum lançamento encontrado.</div>}</div>}
    </div>

    {(modal==='receber'||modal==='pagar') && <Modal title={`${editId?'Editar':'Nova'} conta a ${modal==='receber'?'receber':'pagar'}`} onClose={()=>setModal('')} onSave={salvar} saving={saving}><div className="fin-form-grid">
      {modal==='receber' ? <><Field label="Cliente" full><select value={form.cliente_id||form.id_cliente||''} onChange={e=>{const c=clientes.find(x=>String(clienteId(x))===e.target.value);setForm({...form,cliente_id:e.target.value,id_cliente:e.target.value,cliente_nome:c?clienteNome(c):''})}}><option value="">Sem cliente vinculado</option>{clientes.map(c=><option key={clienteId(c)} value={clienteId(c)}>{clienteNome(c)}</option>)}</select></Field></> : <Field label="Fornecedor" full><input value={form.fornecedor||''} onChange={e=>setForm({...form,fornecedor:e.target.value})}/></Field>}
      <Field label="Descrição" full><input autoFocus value={form.descricao||''} onChange={e=>setForm({...form,descricao:e.target.value})}/></Field>
      <Field label="Data de emissão"><input type="date" value={String(form.data_emissao||'').slice(0,10)} onChange={e=>setForm({...form,data_emissao:e.target.value})}/></Field>
      <Field label="Vencimento"><input type="date" value={String(form.data_vencimento||'').slice(0,10)} onChange={e=>setForm({...form,data_vencimento:e.target.value})}/></Field>
      <Field label="Valor"><input type="number" step="0.01" min="0" value={form.valor??''} onChange={e=>setForm({...form,valor:e.target.value})}/></Field>
      <Field label="Categoria"><input value={form.categoria||''} onChange={e=>setForm({...form,categoria:e.target.value})}/></Field>
      {modal==='pagar'&&<Field label="Plano de conta"><input value={form.plano_conta||form.centro_custo||''} onChange={e=>setForm({...form,plano_conta:e.target.value,centro_custo:e.target.value})}/></Field>}
      <Field label="Competência"><input value={form.competencia||''} onChange={e=>setForm({...form,competencia:e.target.value})} placeholder="Ex.: 09/2026"/></Field>
      <Field label="Banco / Conta"><select value={form.banco_id||''} onChange={e=>setForm({...form,banco_id:e.target.value})}><option value="">Não informado</option>{bancos.filter(b=>b.ativo!==false).map(b=><option key={idBanco(b)} value={idBanco(b)}>{nomeBanco(b)}</option>)}</select></Field>
      <Field label="Forma de pagamento"><select value={form.forma_pagamento||''} onChange={e=>setForm({...form,forma_pagamento:e.target.value})}><option value="">Não informada</option><option>PIX</option><option>BOLETO</option><option>CARTAO</option><option>DINHEIRO</option><option>TRANSFERENCIA</option><option>DEBITO_AUTOMATICO</option></select></Field>
      <Field label="Documento"><input value={form.documento||''} onChange={e=>setForm({...form,documento:e.target.value})}/></Field>
      <Field label="Observações" full><textarea rows="3" value={form.observacoes||''} onChange={e=>setForm({...form,observacoes:e.target.value})}/></Field>
    </div></Modal>}

    {modal==='fluxo' && <Modal title="Novo lançamento no fluxo" onClose={()=>setModal('')} onSave={salvar} saving={saving}><div className="fin-form-grid"><Field label="Tipo"><select value={form.tipo} onChange={e=>setForm({...form,tipo:e.target.value})}><option value="ENTRADA">Entrada</option><option value="SAIDA">Saída</option></select></Field><Field label="Data"><input type="date" value={form.data} onChange={e=>setForm({...form,data:e.target.value})}/></Field><Field label="Descrição" full><input autoFocus value={form.descricao} onChange={e=>setForm({...form,descricao:e.target.value})}/></Field><Field label="Valor"><input type="number" step="0.01" min="0" value={form.valor} onChange={e=>setForm({...form,valor:e.target.value})}/></Field><Field label="Categoria"><input value={form.categoria} onChange={e=>setForm({...form,categoria:e.target.value})}/></Field><Field label="Banco"><select value={form.banco_id} onChange={e=>setForm({...form,banco_id:e.target.value})}><option value="">Não informado</option>{bancos.filter(b=>b.ativo!==false).map(b=><option key={idBanco(b)} value={idBanco(b)}>{nomeBanco(b)}</option>)}</select></Field><Field label="Forma de pagamento"><input value={form.forma_pagamento} onChange={e=>setForm({...form,forma_pagamento:e.target.value})}/></Field><Field label="Observações" full><textarea rows="3" value={form.observacoes} onChange={e=>setForm({...form,observacoes:e.target.value})}/></Field></div></Modal>}

    {modal==='baixa' && baixaConta && <Modal title={baixaConta.tipo==='receber'?'Registrar recebimento':'Registrar pagamento'} onClose={()=>{setModal('');setBaixaConta(null)}} onSave={salvarBaixa} saving={saving} saveLabel={baixaConta.tipo==='receber'?'Confirmar recebimento':'Confirmar pagamento'}><div className="fin-form-grid"><Field label="Valor"><input type="number" min="0" step="0.01" value={form.valorPago} onChange={e=>setForm({...form,valorPago:e.target.value})}/></Field><Field label="Data"><input type="date" value={form.dataPagamento} onChange={e=>setForm({...form,dataPagamento:e.target.value})}/></Field><Field label="Banco"><select value={form.bancoId||''} onChange={e=>setForm({...form,bancoId:e.target.value})}><option value="">Não informado</option>{bancos.filter(b=>b.ativo!==false).map(b=><option key={idBanco(b)} value={idBanco(b)}>{nomeBanco(b)}</option>)}</select></Field><Field label="Forma de pagamento"><select value={form.formaPagamento||''} onChange={e=>setForm({...form,formaPagamento:e.target.value})}><option value="">Não informada</option><option>PIX</option><option>BOLETO</option><option>CARTAO</option><option>DINHEIRO</option><option>TRANSFERENCIA</option></select></Field><Field label="Observações" full><textarea rows="3" value={form.observacoes||''} onChange={e=>setForm({...form,observacoes:e.target.value})}/></Field></div></Modal>}
  </div>
}
