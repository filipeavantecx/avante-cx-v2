import { useEffect, useMemo, useState } from 'react'
import { BadgeDollarSign, Download, Pencil, Plus, Search, Trash2, UserRound, WalletCards } from 'lucide-react'
import {
  listarRepresentantesComerciais,
  criarRepresentanteComercial,
  atualizarRepresentanteComercial,
  alterarStatusRepresentanteComercial,
  listarComissoesRepresentantes,
  criarComissaoRepresentante,
  atualizarComissaoRepresentante,
  excluirComissaoRepresentante,
  listarClientes,
  listarBancosFinanceiro,
  registrarPagamento
} from '../services/api'

const hoje=()=>new Date().toISOString().slice(0,10)
const mesAtual=()=>hoje().slice(0,7)
const num=v=>Number(v||0)
const moeda=v=>num(v).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})
const dataBR=v=>{const s=String(v||'').slice(0,10);if(!/^\d{4}-\d{2}-\d{2}$/.test(s))return '—';const[a,m,d]=s.split('-');return `${d}/${m}/${a}`}
const lista=(r,k)=>Array.isArray(r?.[k])?r[k]:[]
const status=v=>String(v||'PENDENTE').toUpperCase()
const clienteId=c=>c?.id_cliente||c?.cliente_id||c?.id||''
const clienteNome=c=>c?.nome_completo||c?.razao_social||c?.nome||''
const bancoId=b=>b?.banco_id||b?.id||''
const bancoNome=b=>b?.nome||b?.instituicao||bancoId(b)

const repNovo={nome:'',tipo_pessoa:'PF',cpf_cnpj:'',telefone:'',email:'',percentual_padrao:'',observacoes:'',pix_tipo:'CPF/CNPJ',pix_chave:'',banco:'',agencia:'',conta:'',favorecido:'',ativo:true}
const comNova={representante_id:'',cliente_id:'',cliente_nome:'',contrato_id:'',referencia_venda:'',origem:'VENDA',data_venda:hoje(),competencia:mesAtual(),valor_base:'',tipo_calculo:'PERCENTUAL',percentual:'',valor_comissao:'',data_vencimento:'',observacoes:''}
const pagNovo={valorPago:'',dataPagamento:hoje(),bancoId:'',formaPagamento:'PIX',observacoes:''}

function Modal({title,onClose,onSave,saving,children,saveLabel='Salvar'}){
  return <div className="modal-backdrop" onMouseDown={e=>e.target===e.currentTarget&&onClose()}>
    <div className="client-modal client-form-modal">
      <div className="client-modal-header"><div><p className="eyebrow pink">COMISSÕES</p><h2>{title}</h2></div><button className="modal-close" onClick={onClose}>×</button></div>
      {children}
      <div className="client-modal-footer"><button className="secondary-button" onClick={onClose}>Cancelar</button><button className="primary-button" disabled={saving} onClick={onSave}>{saving?'Salvando...':saveLabel}</button></div>
    </div>
  </div>
}
function Field({label,children,full=false}){return <label className={`fin-field ${full?'fin-full':''}`}><span>{label}</span>{children}</label>}

export default function ComissoesPage(){
  const [aba,setAba]=useState('comissoes')
  const [representantes,setRepresentantes]=useState([])
  const [comissoes,setComissoes]=useState([])
  const [clientes,setClientes]=useState([])
  const [bancos,setBancos]=useState([])
  const [loading,setLoading]=useState(true)
  const [saving,setSaving]=useState(false)
  const [erro,setErro]=useState('')
  const [sucesso,setSucesso]=useState('')
  const [busca,setBusca]=useState('')
  const [modal,setModal]=useState('')
  const [repForm,setRepForm]=useState(repNovo)
  const [repEdit,setRepEdit]=useState('')
  const [comForm,setComForm]=useState(comNova)
  const [comEdit,setComEdit]=useState('')
  const [pagItem,setPagItem]=useState(null)
  const [pagForm,setPagForm]=useState(pagNovo)

  async function carregar(){
    setLoading(true);setErro('')
    try{
      const [r,c,cl,b]=await Promise.all([
        listarRepresentantesComerciais(),listarComissoesRepresentantes(),listarClientes(),listarBancosFinanceiro()
      ])
      setRepresentantes(lista(r,'representantes'))
      setComissoes(lista(c,'comissoes'))
      setClientes(Array.isArray(cl?.clientes)?cl.clientes:Array.isArray(cl)?cl:[])
      setBancos(lista(b,'bancos_financeiro'))
    }catch(e){setErro(e?.message||'Não foi possível carregar Comissões.')}
    finally{setLoading(false)}
  }
  useEffect(()=>{carregar()},[])

  const resumo=useMemo(()=>{
    const validas=comissoes.filter(c=>status(c.pagamento_status)!=='CANCELADO')
    return {
      total:validas.reduce((s,c)=>s+num(c.valor_comissao),0),
      pago:validas.reduce((s,c)=>s+num(c.valor_pago),0),
      aberto:validas.reduce((s,c)=>s+num(c.saldo_aberto??c.valor_comissao),0),
      vencidas:validas.filter(c=>status(c.pagamento_status)!=='PAGO'&&String(c.data_vencimento||'').slice(0,10)<hoje()).length
    }
  },[comissoes])

  const filtradas=useMemo(()=>{
    const q=busca.trim().toLowerCase()
    return comissoes.filter(c=>!q||[c.comissao_id,c.representante_nome,c.cliente_nome,c.contrato_id,c.referencia_venda].some(v=>String(v||'').toLowerCase().includes(q)))
  },[comissoes,busca])

  function novaRep(){setRepEdit('');setRepForm(repNovo);setModal('rep')}
  function editarRep(r){setRepEdit(r.id);setRepForm({...repNovo,...r});setModal('rep')}
  async function salvarRep(){
    if(!repForm.nome.trim()){setErro('Informe o nome da representante.');return}
    setSaving(true);setErro('')
    try{
      repEdit?await atualizarRepresentanteComercial(repEdit,repForm):await criarRepresentanteComercial(repForm)
      setModal('');setSucesso('Representante salva com sucesso.');await carregar()
    }catch(e){setErro(e?.message||'Erro ao salvar representante.')}
    finally{setSaving(false)}
  }

  function novaCom(){
    const r=representantes.find(x=>x.ativo!==false)
    setComEdit('');setComForm({...comNova,representante_id:r?.id||'',percentual:r?.percentual_padrao||''});setModal('com')
  }
  function editarCom(c){
    setErro('')
    setComEdit(c.comissao_id)
    setComForm({
      ...comNova,...c,
      representante_id:c.representante_db_id||c.representante_id||'',
      data_venda:String(c.data_venda||'').slice(0,10),
      data_vencimento:String(c.data_vencimento||'').slice(0,10),
      valor_base:c.valor_base??'',
      percentual:c.percentual??'',
      valor_comissao:c.valor_comissao??''
    })
    setModal('com')
  }
  function mudarRep(id){
    const r=representantes.find(x=>String(x.id)===String(id))
    setComForm(f=>({...f,representante_id:id,percentual:r?.percentual_padrao??f.percentual}))
  }
  function mudarCliente(id){
    const c=clientes.find(x=>String(clienteId(x))===String(id))
    setComForm(f=>({...f,cliente_id:id,cliente_nome:c?clienteNome(c):''}))
  }
  const valorCalculado=useMemo(()=>comForm.tipo_calculo==='FIXO'
    ?num(comForm.valor_comissao)
    :Number((num(comForm.valor_base)*num(comForm.percentual)/100).toFixed(2)),
    [comForm]
  )

  async function salvarCom(){
    if(!comForm.representante_id){setErro('Selecione a representante comercial.');return}
    if(!comForm.data_vencimento){setErro('Informe o vencimento.');return}
    if(!(valorCalculado>0)){setErro('A comissão precisa ser maior que zero.');return}
    setSaving(true);setErro('')
    try{
      const payload={...comForm,valor_comissao:valorCalculado}
      comEdit?await atualizarComissaoRepresentante(comEdit,payload):await criarComissaoRepresentante(payload)
      setModal('');setSucesso(comEdit?'Comissão atualizada.':'Comissão cadastrada.');await carregar()
    }catch(e){setErro(e?.data?.erro||e?.message||'Erro ao salvar comissão.')}
    finally{setSaving(false)}
  }

  async function excluir(c){
    if(num(c.valor_pago)>0){setErro('Esta comissão já possui pagamento e não pode ser excluída.');return}
    if(!window.confirm(`Excluir definitivamente ${c.comissao_id}?`)) return
    setErro('')
    try{
      await excluirComissaoRepresentante(c.comissao_id)
      setSucesso('Comissão excluída com sucesso.');await carregar()
    }catch(e){setErro(e?.data?.erro||e?.message||'Erro ao excluir comissão.')}
  }

  function pagar(c){
    setPagItem(c)
    setPagForm({...pagNovo,valorPago:num(c.saldo_aberto??c.valor_comissao),bancoId:c.banco_id||''})
    setModal('pag')
  }
  async function salvarPag(){
    if(!pagItem?.pagar_id){setErro('Conta a pagar não localizada.');return}
    if(!pagForm.bancoId){setErro('Selecione a conta/caixa.');return}
    setSaving(true);setErro('')
    try{
      await registrarPagamento(pagItem.pagar_id,pagForm)
      setModal('');setPagItem(null);setSucesso('Pagamento registrado.');await carregar()
    }catch(e){setErro(e?.message||'Erro ao registrar pagamento.')}
    finally{setSaving(false)}
  }

  function exportar(){
    const rows=[['Comissão','Representante','Cliente','Vencimento','Valor','Pago','Status'],...filtradas.map(c=>[c.comissao_id,c.representante_nome,c.cliente_nome||'',dataBR(c.data_vencimento),num(c.valor_comissao).toFixed(2),num(c.valor_pago).toFixed(2),status(c.pagamento_status)])]
    const csv='\ufeff'+rows.map(r=>r.map(v=>`"${String(v??'').replace(/"/g,'""')}"`).join(';')).join('\n')
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download=`comissoes-${hoje()}.csv`;a.click()
  }

  return <div className="page-stack">
    <div className="page-header-row"><div><p className="eyebrow pink">COMERCIAL + FINANCEIRO</p><h1>Comissões</h1><p className="page-subtitle">Gestão de representantes, comissões e pagamentos integrados ao Financeiro.</p></div>
      <div className="page-actions"><button className="secondary-button" onClick={exportar}><Download size={16}/> Exportar</button><button className="secondary-button" onClick={novaRep}><UserRound size={16}/> Nova representante</button><button className="primary-button" onClick={novaCom}><Plus size={16}/> Nova comissão</button></div>
    </div>
    {erro&&<div className="error-box">{erro}</div>}{sucesso&&<div className="success-box">{sucesso}</div>}

    <div className="report-kpi-grid">
      <article className="report-kpi"><span>Comissões geradas</span><strong>{moeda(resumo.total)}</strong></article>
      <article className="report-kpi"><span>Comissões pagas</span><strong>{moeda(resumo.pago)}</strong></article>
      <article className="report-kpi"><span>A pagar</span><strong>{moeda(resumo.aberto)}</strong></article>
      <article className="report-kpi dark"><span>Vencidas</span><strong>{resumo.vencidas}</strong></article>
    </div>

    <div className="fin-tabs"><button className={aba==='comissoes'?'active':''} onClick={()=>setAba('comissoes')}><BadgeDollarSign size={16}/> Comissões</button><button className={aba==='representantes'?'active':''} onClick={()=>setAba('representantes')}><UserRound size={16}/> Representantes Comerciais</button></div>

    <div className="panel">
      <div className="fin-toolbar"><div className="search-box"><Search size={16}/><input value={busca} onChange={e=>setBusca(e.target.value)} placeholder="Buscar..."/></div></div>
      {loading?<div className="empty-state">Carregando...</div>:aba==='comissoes'?<div className="table-wrap"><table className="data-table">
        <thead><tr><th>Comissão</th><th>Representante</th><th>Cliente / Referência</th><th>Vencimento</th><th>Base</th><th>Regra</th><th>Comissão</th><th>Pago</th><th>Status</th><th>Ações</th></tr></thead>
        <tbody>{filtradas.map(c=><tr key={c.comissao_id}>
          <td><strong>{c.comissao_id}</strong></td><td>{c.representante_nome}</td><td>{c.cliente_nome||c.referencia_venda||'—'}</td><td>{dataBR(c.data_vencimento)}</td><td>{moeda(c.valor_base)}</td><td>{c.tipo_calculo==='FIXO'?'Valor fixo':`${num(c.percentual).toLocaleString('pt-BR')}%`}</td><td><strong>{moeda(c.valor_comissao)}</strong></td><td>{moeda(c.valor_pago)}</td><td><span className="fin-badge">{status(c.pagamento_status)}</span></td>
          <td><div className="table-actions">{status(c.pagamento_status)!=='PAGO'&&<button title="Pagar" onClick={()=>pagar(c)}><WalletCards size={16}/></button>}{num(c.valor_pago)<=0&&<button title="Editar" onClick={()=>editarCom(c)}><Pencil size={16}/></button>}{num(c.valor_pago)<=0&&<button title="Excluir" onClick={()=>excluir(c)}><Trash2 size={16}/></button>}</div></td>
        </tr>)}{!filtradas.length&&<tr><td colSpan="10"><div className="empty-state">Nenhuma comissão cadastrada.</div></td></tr>}</tbody>
      </table></div>:<div className="table-wrap"><table className="data-table">
        <thead><tr><th>Código</th><th>Representante</th><th>Contato</th><th>Comissão padrão</th><th>Status</th><th>Ações</th></tr></thead>
        <tbody>{representantes.map(r=><tr key={r.id}><td>{r.representante_id}</td><td>{r.nome}</td><td>{r.telefone||r.email||'—'}</td><td>{num(r.percentual_padrao).toLocaleString('pt-BR')}%</td><td>{r.ativo?'ATIVO':'INATIVO'}</td><td><div className="table-actions"><button onClick={()=>editarRep(r)}><Pencil size={16}/></button><button onClick={async()=>{await alterarStatusRepresentanteComercial(r.id,!r.ativo);await carregar()}}>{r.ativo?'Inativar':'Ativar'}</button></div></td></tr>)}</tbody>
      </table></div>}
    </div>

    {modal==='rep'&&<Modal title={repEdit?'Editar representante':'Nova representante'} onClose={()=>setModal('')} onSave={salvarRep} saving={saving}><div className="fin-form-grid">
      <Field label="Nome" full><input value={repForm.nome} onChange={e=>setRepForm(f=>({...f,nome:e.target.value}))}/></Field><Field label="Tipo"><select value={repForm.tipo_pessoa} onChange={e=>setRepForm(f=>({...f,tipo_pessoa:e.target.value}))}><option value="PF">PF</option><option value="PJ">PJ</option></select></Field><Field label="CPF / CNPJ"><input value={repForm.cpf_cnpj||''} onChange={e=>setRepForm(f=>({...f,cpf_cnpj:e.target.value}))}/></Field><Field label="Telefone"><input value={repForm.telefone||''} onChange={e=>setRepForm(f=>({...f,telefone:e.target.value}))}/></Field><Field label="E-mail"><input value={repForm.email||''} onChange={e=>setRepForm(f=>({...f,email:e.target.value}))}/></Field><Field label="% padrão"><input type="number" step="0.01" value={repForm.percentual_padrao||''} onChange={e=>setRepForm(f=>({...f,percentual_padrao:e.target.value}))}/></Field><Field label="Observações" full><textarea value={repForm.observacoes||''} onChange={e=>setRepForm(f=>({...f,observacoes:e.target.value}))}/></Field>
    </div></Modal>}

    {modal==='com'&&<Modal title={comEdit?'Editar comissão':'Nova comissão'} onClose={()=>setModal('')} onSave={salvarCom} saving={saving}><div className="fin-form-grid">
      <Field label="Representante" full><select value={comForm.representante_id} onChange={e=>mudarRep(e.target.value)}><option value="">Selecione...</option>{representantes.filter(r=>r.ativo!==false||String(r.id)===String(comForm.representante_id)).map(r=><option key={r.id} value={r.id}>{r.nome}</option>)}</select></Field>
      <Field label="Cliente"><select value={comForm.cliente_id||''} onChange={e=>mudarCliente(e.target.value)}><option value="">Sem cliente</option>{clientes.map(c=><option key={clienteId(c)} value={clienteId(c)}>{clienteNome(c)}</option>)}</select></Field><Field label="Contrato / ID"><input value={comForm.contrato_id||''} onChange={e=>setComForm(f=>({...f,contrato_id:e.target.value}))}/></Field><Field label="Referência"><input value={comForm.referencia_venda||''} onChange={e=>setComForm(f=>({...f,referencia_venda:e.target.value}))}/></Field><Field label="Origem"><select value={comForm.origem} onChange={e=>setComForm(f=>({...f,origem:e.target.value}))}><option value="VENDA">Venda</option><option value="RENOVACAO">Renovação</option><option value="MENSALIDADE">Mensalidade</option><option value="INDICACAO">Indicação</option><option value="OUTRO">Outro</option></select></Field><Field label="Data da venda"><input type="date" value={comForm.data_venda||''} onChange={e=>setComForm(f=>({...f,data_venda:e.target.value}))}/></Field><Field label="Competência"><input type="month" value={comForm.competencia||''} onChange={e=>setComForm(f=>({...f,competencia:e.target.value}))}/></Field><Field label="Valor base"><input type="number" step="0.01" value={comForm.valor_base} onChange={e=>setComForm(f=>({...f,valor_base:e.target.value}))}/></Field><Field label="Tipo"><select value={comForm.tipo_calculo} onChange={e=>setComForm(f=>({...f,tipo_calculo:e.target.value}))}><option value="PERCENTUAL">Percentual</option><option value="FIXO">Valor fixo</option></select></Field>
      {comForm.tipo_calculo==='PERCENTUAL'?<Field label="Percentual"><input type="number" step="0.01" value={comForm.percentual} onChange={e=>setComForm(f=>({...f,percentual:e.target.value}))}/></Field>:<Field label="Valor fixo"><input type="number" step="0.01" value={comForm.valor_comissao} onChange={e=>setComForm(f=>({...f,valor_comissao:e.target.value}))}/></Field>}<Field label="Valor calculado"><input readOnly value={moeda(valorCalculado)}/></Field><Field label="Vencimento"><input type="date" value={comForm.data_vencimento||''} onChange={e=>setComForm(f=>({...f,data_vencimento:e.target.value}))}/></Field><Field label="Observações" full><textarea value={comForm.observacoes||''} onChange={e=>setComForm(f=>({...f,observacoes:e.target.value}))}/></Field>
    </div></Modal>}

    {modal==='pag'&&pagItem&&<Modal title="Registrar pagamento" onClose={()=>setModal('')} onSave={salvarPag} saving={saving} saveLabel="Confirmar pagamento"><div className="fin-form-grid">
      <Field label="Valor"><input type="number" step="0.01" value={pagForm.valorPago} onChange={e=>setPagForm(f=>({...f,valorPago:e.target.value}))}/></Field><Field label="Data"><input type="date" value={pagForm.dataPagamento} onChange={e=>setPagForm(f=>({...f,dataPagamento:e.target.value}))}/></Field><Field label="Conta / Caixa"><select value={pagForm.bancoId} onChange={e=>setPagForm(f=>({...f,bancoId:e.target.value}))}><option value="">Selecione...</option>{bancos.map(b=><option key={bancoId(b)} value={bancoId(b)}>{bancoNome(b)}</option>)}</select></Field><Field label="Forma"><select value={pagForm.formaPagamento} onChange={e=>setPagForm(f=>({...f,formaPagamento:e.target.value}))}><option>PIX</option><option>Transferência</option><option>Dinheiro</option><option>Outro</option></select></Field><Field label="Observações" full><textarea value={pagForm.observacoes} onChange={e=>setPagForm(f=>({...f,observacoes:e.target.value}))}/></Field>
    </div></Modal>}
  </div>
}
