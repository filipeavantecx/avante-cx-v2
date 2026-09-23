import { useEffect, useMemo, useState } from 'react'
import { BadgeDollarSign, Plus, Search, UserRound, WalletCards, Pencil, Power, CheckCircle2, Trash2, Download } from 'lucide-react'
import {
  listarRepresentantesComerciais,
  criarRepresentanteComercial,
  atualizarRepresentanteComercial,
  alterarStatusRepresentanteComercial,
  listarComissoesRepresentantes,
  buscarComissaoRepresentante,
  criarComissaoRepresentante,
  atualizarComissaoRepresentante,
  cancelarComissaoRepresentante,
  excluirComissaoRepresentante,
  listarClientes,
  listarBancosFinanceiro,
  registrarPagamento
} from '../services/api'

const hoje=()=>new Date().toISOString().slice(0,10)
const mesAtual=()=>hoje().slice(0,7)
const num=v=>Number(v||0)
const moeda=v=>num(v).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})
const dataBR=v=>{
  const s=String(v||'').slice(0,10)
  if(!/^\d{4}-\d{2}-\d{2}$/.test(s)) return '—'
  const [a,m,d]=s.split('-');return `${d}/${m}/${a}`
}
const lista=(r,k)=>Array.isArray(r?.[k])?r[k]:[]
const statusTxt=s=>String(s||'PENDENTE').toUpperCase()
const statusClass=s=>{
  const x=statusTxt(s)
  if(x==='PAGO') return 'fin-badge fin-ok'
  if(x==='PARCIAL') return 'fin-badge fin-warn'
  if(x==='CANCELADO') return 'fin-badge fin-danger'
  return 'fin-badge fin-pending'
}
const clienteId=c=>c?.id_cliente||c?.ID_CLIENTE||c?.cliente_id||c?.id||''
const clienteNome=c=>c?.nome_completo||c?.NOME_COMPLETO||c?.razao_social||c?.RAZAO_SOCIAL||c?.nome||''
const bancoId=b=>b?.banco_id||b?.BANCO_ID||b?.id||''
const bancoNome=b=>b?.nome||b?.NOME||b?.instituicao||b?.INSTITUICAO||bancoId(b)

const repVazio={
  nome:'',tipo_pessoa:'PF',cpf_cnpj:'',email:'',telefone:'',percentual_padrao:'',
  pix_tipo:'CPF/CNPJ',pix_chave:'',banco:'',agencia:'',conta:'',favorecido:'',
  ativo:true,observacoes:''
}
const comVazia={
  representante_id:'',cliente_id:'',cliente_nome:'',contrato_id:'',referencia_venda:'',
  origem:'VENDA',data_venda:hoje(),competencia:mesAtual(),valor_base:'',tipo_calculo:'PERCENTUAL',
  percentual:'',valor_comissao:'',data_vencimento:'',observacoes:''
}
const pagVazio={valorPago:'',dataPagamento:hoje(),bancoId:'',formaPagamento:'PIX',observacoes:''}

function Modal({title,eyebrow='COMISSÕES',children,onClose,onSave,saving,saveLabel='Salvar'}){
  return <div className="modal-backdrop" onMouseDown={e=>e.target===e.currentTarget&&onClose()}>
    <div className="client-modal client-form-modal fin-modal">
      <div className="client-modal-header">
        <div><p className="eyebrow pink">{eyebrow}</p><h2>{title}</h2></div>
        <button className="modal-close" onClick={onClose}>×</button>
      </div>
      {children}
      <div className="client-modal-footer">
        <button className="secondary-button" onClick={onClose} disabled={saving}>Cancelar</button>
        <button className="primary-button" onClick={onSave} disabled={saving}>{saving?'Salvando...':saveLabel}</button>
      </div>
    </div>
  </div>
}

function Field({label,children,full=false}){
  return <label className={`fin-field ${full?'fin-full':''}`}><span>{label}</span>{children}</label>
}

export default function ComissoesPage(){
  const [aba,setAba]=useState('comissoes')
  const [representantes,setRepresentantes]=useState([])
  const [comissoes,setComissoes]=useState([])
  const [clientes,setClientes]=useState([])
  const [bancos,setBancos]=useState([])
  const [loading,setLoading]=useState(true)
  const [erro,setErro]=useState('')
  const [sucesso,setSucesso]=useState('')
  const [busca,setBusca]=useState('')
  const [filtroStatus,setFiltroStatus]=useState('TODOS')
  const [filtroRep,setFiltroRep]=useState('')
  const [modal,setModal]=useState('')
  const [saving,setSaving]=useState(false)
  const [repForm,setRepForm]=useState(repVazio)
  const [repEditId,setRepEditId]=useState('')
  const [comForm,setComForm]=useState(comVazia)
  const [comEditId,setComEditId]=useState('')
  const [pagConta,setPagConta]=useState(null)
  const [pagForm,setPagForm]=useState(pagVazio)

  async function carregar(){
    setLoading(true);setErro('')
    try{
      const [rr,cc,cl,bb]=await Promise.all([
        listarRepresentantesComerciais(),
        listarComissoesRepresentantes(),
        listarClientes(),
        listarBancosFinanceiro()
      ])
      setRepresentantes(lista(rr,'representantes'))
      setComissoes(lista(cc,'comissoes'))
      setClientes(Array.isArray(cl?.clientes)?cl.clientes:Array.isArray(cl)?cl:[])
      setBancos(lista(bb,'bancos_financeiro'))
    }catch(e){setErro(e?.message||'Não foi possível carregar o módulo de Comissões.')}
    finally{setLoading(false)}
  }

  useEffect(()=>{carregar()},[])

  const resumo=useMemo(()=>{
    const validas=comissoes.filter(c=>statusTxt(c.pagamento_status)!=='CANCELADO')
    const total=validas.reduce((s,c)=>s+num(c.valor_comissao),0)
    const pago=validas.reduce((s,c)=>s+num(c.valor_pago),0)
    const aberto=validas.reduce((s,c)=>s+num(c.saldo_aberto??c.valor_comissao),0)
    const vencidas=validas.filter(c=>statusTxt(c.pagamento_status)!=='PAGO'&&String(c.data_vencimento||'').slice(0,10)<hoje())
    return {total,pago,aberto,vencidas:vencidas.length}
  },[comissoes])

  const comFiltradas=useMemo(()=>{
    const q=busca.trim().toLowerCase()
    return comissoes.filter(c=>{
      if(filtroStatus!=='TODOS'&&statusTxt(c.pagamento_status)!==filtroStatus) return false
      if(filtroRep&&String(c.representante_id)!==String(filtroRep)) return false
      if(!q) return true
      return [
        c.comissao_id,c.representante_nome,c.cliente_nome,c.contrato_id,c.referencia_venda,
        c.origem,c.pagamento_status,c.pagar_id
      ].map(v=>String(v||'').toLowerCase()).join(' ').includes(q)
    })
  },[comissoes,busca,filtroStatus,filtroRep])

  const repsFiltrados=useMemo(()=>{
    const q=busca.trim().toLowerCase()
    if(!q) return representantes
    return representantes.filter(r=>[
      r.representante_id,r.nome,r.cpf_cnpj,r.email,r.telefone,r.pix_chave,r.banco
    ].map(v=>String(v||'').toLowerCase()).join(' ').includes(q))
  },[representantes,busca])

  function abrirNovoRep(){
    setRepEditId('');setRepForm(repVazio);setModal('rep')
  }
  function editarRep(r){
    setRepEditId(r.id||r.representante_id)
    setRepForm({...repVazio,...r,percentual_padrao:r.percentual_padrao??''})
    setModal('rep')
  }
  async function salvarRep(){
    if(!String(repForm.nome||'').trim()){setErro('Informe o nome do representante.');return}
    setSaving(true);setErro('');setSucesso('')
    try{
      if(repEditId) await atualizarRepresentanteComercial(repEditId,repForm)
      else await criarRepresentanteComercial(repForm)
      setSucesso(repEditId?'Representante atualizado com sucesso.':'Representante cadastrado com sucesso.')
      setModal('');await carregar()
    }catch(e){setErro(e?.message||'Não foi possível salvar o representante.')}
    finally{setSaving(false)}
  }
  async function alternarRep(r){
    try{
      await alterarStatusRepresentanteComercial(r.id||r.representante_id,!r.ativo)
      setSucesso(r.ativo?'Representante inativado.':'Representante reativado.')
      await carregar()
    }catch(e){setErro(e?.message||'Falha ao alterar status do representante.')}
  }

  function abrirNovaComissao(){
    const ativo=representantes.find(r=>r.ativo!==false)
    setComEditId('')
    setComForm({...comVazia,representante_id:ativo?.id||'',percentual:ativo?.percentual_padrao||''})
    setModal('comissao')
  }
  async function editarComissao(c){
    if(num(c.valor_pago)>0){setErro('Comissão com pagamento iniciado não pode ter a regra/valor alterados.');return}
    setLoading(true);setErro('');setSucesso('')
    try{
      let detalhe=null
      try{ detalhe=await buscarComissaoRepresentante(c.comissao_id) }catch{}
      const atual=detalhe?.comissao||c
      const repAtual=representantes.find(r=>
        String(r.id)===String(atual.representante_db_id??atual.representante_id??'') ||
        String(r.representante_id||'')===String(atual.representante_codigo||'') ||
        String(r.nome||'').trim().toLowerCase()===String(atual.representante_nome||'').trim().toLowerCase()
      )

      const base=num(atual.valor_base)
      const percentual=num(atual.percentual)
      const valorAtual=num(atual.valor_comissao)
      const percentualIncompleto=String(atual.tipo_calculo||'PERCENTUAL').toUpperCase()==='PERCENTUAL' &&
        valorAtual>0 && (!(base>0) || !(percentual>0))

      setComEditId(atual.id||atual.comissao_id)
      setComForm({
        ...comVazia,
        ...atual,
        representante_id:repAtual?.id??atual.representante_db_id??atual.representante_id??'',
        tipo_calculo:percentualIncompleto?'FIXO':(atual.tipo_calculo||'PERCENTUAL'),
        valor_comissao:valorAtual||'',
        valor_base:atual.valor_base??'',
        percentual:atual.percentual??repAtual?.percentual_padrao??'',
        data_venda:String(atual.data_venda||'').slice(0,10),
        data_vencimento:String(atual.data_vencimento||'').slice(0,10)
      })
      if(percentualIncompleto){
        setErro('Esta comissão possui dados antigos/incompletos de cálculo. O valor existente foi preservado como valor fixo para edição.')
      }
      setModal('comissao')
    }catch(e){
      setErro(e?.message||'Não foi possível carregar os dados da comissão para edição.')
    }finally{
      setLoading(false)
    }
  }
  function mudarRepComissao(id){
    const r=representantes.find(x=>String(x.id)===String(id))
    setComForm(f=>({...f,representante_id:id,percentual:r?.percentual_padrao??f.percentual}))
  }
  function mudarCliente(id){
    const c=clientes.find(x=>String(clienteId(x))===String(id))
    setComForm(f=>({...f,cliente_id:id,cliente_nome:c?clienteNome(c):''}))
  }
  const valorCalculado=useMemo(()=>{
    if(comForm.tipo_calculo==='FIXO') return num(comForm.valor_comissao)
    return Number((num(comForm.valor_base)*num(comForm.percentual)/100).toFixed(2))
  },[comForm.valor_base,comForm.percentual,comForm.valor_comissao,comForm.tipo_calculo])

  async function salvarComissao(){
    if(!comForm.representante_id){setErro('Selecione o representante comercial.');return}
    if(!comForm.data_vencimento){setErro('Informe o vencimento da comissão.');return}
    if(!(valorCalculado>0)){setErro('O valor da comissão precisa ser maior que zero.');return}
    setSaving(true);setErro('');setSucesso('')
    try{
      const payload={...comForm,valor_comissao:valorCalculado}
      if(comEditId) await atualizarComissaoRepresentante(comEditId,payload)
      else await criarComissaoRepresentante(payload)
      setSucesso(comEditId?'Comissão atualizada.':'Comissão criada e lançada automaticamente em Contas a Pagar.')
      setModal('');await carregar()
    }catch(e){setErro(e?.message||'Não foi possível salvar a comissão.')}
    finally{setSaving(false)}
  }

  function abrirPagamento(c){
    const saldo=num(c.saldo_aberto??c.valor_comissao)
    setPagConta(c)
    setPagForm({...pagVazio,valorPago:saldo||'',bancoId:c.banco_id||''})
    setModal('pagamento')
  }
  async function salvarPagamento(){
    if(!pagConta?.pagar_id){setErro('Esta comissão não possui Conta a Pagar vinculada.');return}
    if(!(num(pagForm.valorPago)>0)){setErro('Informe o valor pago.');return}
    if(!pagForm.bancoId){setErro('Selecione a conta bancária/caixa usada no pagamento.');return}
    setSaving(true);setErro('');setSucesso('')
    try{
      await registrarPagamento(pagConta.pagar_id,pagForm)
      setSucesso('Pagamento da comissão registrado no Financeiro e no Fluxo de Caixa.')
      setModal('');setPagConta(null);await carregar()
    }catch(e){setErro(e?.message||'Não foi possível registrar o pagamento.')}
    finally{setSaving(false)}
  }

  async function excluirComissao(c){
    if(num(c.valor_pago)>0){
      setErro('Comissão com pagamento registrado não pode ser excluída. Faça o estorno financeiro primeiro.')
      return
    }
    if(!window.confirm(`Excluir definitivamente a comissão ${c.comissao_id}? A Conta a Pagar vinculada também será removida.`)) return
    setLoading(true);setErro('');setSucesso('')
    try{
      await excluirComissaoRepresentante(c.comissao_id)
      setSucesso('Comissão excluída com sucesso.')
      await carregar()
    }catch(e){
      setErro(e?.data?.erro||e?.message||'Não foi possível excluir a comissão.')
    }finally{
      setLoading(false)
    }
  }

  function exportarCSV(){
    const linhas=[
      ['Comissão','Representante','Cliente','Origem','Data venda','Vencimento','Valor base','Percentual','Valor comissão','Pago','Saldo','Status','Conta a pagar'],
      ...comFiltradas.map(c=>[
        c.comissao_id,c.representante_nome,c.cliente_nome||'',c.origem,dataBR(c.data_venda),dataBR(c.data_vencimento),
        num(c.valor_base).toFixed(2),num(c.percentual).toFixed(2),num(c.valor_comissao).toFixed(2),
        num(c.valor_pago).toFixed(2),num(c.saldo_aberto??c.valor_comissao).toFixed(2),statusTxt(c.pagamento_status),c.pagar_id||''
      ])
    ]
    const csv='\ufeff'+linhas.map(l=>l.map(v=>`"${String(v??'').replace(/"/g,'""')}"`).join(';')).join('\n')
    const blob=new Blob([csv],{type:'text/csv;charset=utf-8;'})
    const url=URL.createObjectURL(blob)
    const a=document.createElement('a');a.href=url;a.download=`comissoes-${hoje()}.csv`;document.body.appendChild(a);a.click();a.remove();URL.revokeObjectURL(url)
  }

  return <div className="page-stack">
    <div className="page-header-row">
      <div>
        <p className="eyebrow pink">COMERCIAL + FINANCEIRO</p>
        <h1>Comissões</h1>
        <p className="page-subtitle">Controle de representantes comerciais, cálculo das comissões e pagamentos integrados ao Financeiro.</p>
      </div>
      <div className="page-actions">
        <button className="secondary-button" onClick={exportarCSV}><Download size={16}/> Exportar</button>
        {aba==='representantes'
          ? <button className="primary-button" onClick={abrirNovoRep}><Plus size={17}/> Nova representante</button>
          : <>
              <button className="secondary-button" onClick={abrirNovoRep}><UserRound size={16}/> Nova representante</button>
              <button className="primary-button" onClick={abrirNovaComissao}><Plus size={17}/> Nova comissão</button>
            </>}
      </div>
    </div>

    {erro&&<div className="error-box">{erro}</div>}
    {sucesso&&<div className="success-box">{sucesso}</div>}

    <div className="report-kpi-grid">
      <article className="report-kpi"><span>Comissões geradas</span><strong>{moeda(resumo.total)}</strong><small>Total válido cadastrado</small></article>
      <article className="report-kpi"><span>Comissões pagas</span><strong>{moeda(resumo.pago)}</strong><small>Baixadas no Financeiro</small></article>
      <article className="report-kpi"><span>A pagar</span><strong>{moeda(resumo.aberto)}</strong><small>Saldo em aberto</small></article>
      <article className="report-kpi dark"><span>Vencidas</span><strong>{resumo.vencidas}</strong><small>Comissões aguardando pagamento</small></article>
    </div>

    <div className="fin-tabs">
      <button className={aba==='comissoes'?'active':''} onClick={()=>setAba('comissoes')}><BadgeDollarSign size={16}/> Comissões</button>
      <button className={aba==='representantes'?'active':''} onClick={()=>setAba('representantes')}><UserRound size={16}/> Representantes Comerciais</button>
    </div>

    <div className="panel">
      <div className="fin-toolbar">
        <div className="search-box"><Search size={16}/><input value={busca} onChange={e=>setBusca(e.target.value)} placeholder="Buscar..."/></div>
        {aba==='comissoes'&&<>
          <select value={filtroStatus} onChange={e=>setFiltroStatus(e.target.value)}>
            <option value="TODOS">Todos os status</option><option value="PENDENTE">Pendente</option>
            <option value="PARCIAL">Parcial</option><option value="PAGO">Pago</option><option value="CANCELADO">Cancelado</option>
          </select>
          <select value={filtroRep} onChange={e=>setFiltroRep(e.target.value)}>
            <option value="">Todos os representantes</option>
            {representantes.map(r=><option key={r.id} value={r.id}>{r.nome}</option>)}
          </select>
        </>}
      </div>

      {loading?<div className="empty-state">Carregando...</div>:aba==='comissoes'?(
        <div className="table-wrap">
          <table className="data-table">
            <thead><tr>
              <th>Comissão</th><th>Representante</th><th>Cliente / Referência</th><th>Vencimento</th>
              <th>Base</th><th>Regra</th><th>Comissão</th><th>Pago</th><th>Status</th><th>Ações</th>
            </tr></thead>
            <tbody>
              {comFiltradas.map(c=><tr key={c.id}>
                <td><strong>{c.comissao_id}</strong><div className="table-sub">{c.pagar_id||'—'}</div></td>
                <td>{c.representante_nome}<div className="table-sub">{c.representante_codigo}</div></td>
                <td>{c.cliente_nome||c.referencia_venda||'—'}<div className="table-sub">{c.contrato_id||c.origem||''}</div></td>
                <td>{dataBR(c.data_vencimento)}</td>
                <td>{moeda(c.valor_base)}</td>
                <td>{c.tipo_calculo==='FIXO'?'Valor fixo':`${num(c.percentual).toLocaleString('pt-BR')}%`}</td>
                <td><strong>{moeda(c.valor_comissao)}</strong></td>
                <td>{moeda(c.valor_pago)}</td>
                <td><span className={statusClass(c.pagamento_status)}>{statusTxt(c.pagamento_status)}</span></td>
                <td>
                  <div className="table-actions">
                    {statusTxt(c.pagamento_status)!=='PAGO'&&statusTxt(c.pagamento_status)!=='CANCELADO'&&
                      <button title="Registrar pagamento" onClick={()=>abrirPagamento(c)}><WalletCards size={16}/></button>}
                    {num(c.valor_pago)<=0&&statusTxt(c.pagamento_status)!=='CANCELADO'&&
                      <button title="Editar" onClick={()=>editarComissao(c)}><Pencil size={16}/></button>}
                    {num(c.valor_pago)<=0&&
                      <button title="Excluir comissão" aria-label="Excluir comissão" onClick={()=>excluirComissao(c)}><Trash2 size={16}/></button>}
                  </div>
                </td>
              </tr>)}
              {!comFiltradas.length&&<tr><td colSpan="10"><div className="empty-state">Nenhuma comissão encontrada.</div></td></tr>}
            </tbody>
          </table>
        </div>
      ):(
        <div className="table-wrap">
          <table className="data-table">
            <thead><tr><th>Código</th><th>Representante</th><th>Contato</th><th>Comissão padrão</th><th>Pagamento</th><th>Status</th><th>Ações</th></tr></thead>
            <tbody>
              {repsFiltrados.map(r=><tr key={r.id}>
                <td><strong>{r.representante_id}</strong></td>
                <td>{r.nome}<div className="table-sub">{r.cpf_cnpj||r.tipo_pessoa}</div></td>
                <td>{r.telefone||'—'}<div className="table-sub">{r.email||''}</div></td>
                <td>{num(r.percentual_padrao).toLocaleString('pt-BR')}%</td>
                <td>{r.pix_chave||[r.banco,r.agencia,r.conta].filter(Boolean).join(' / ')||'—'}<div className="table-sub">{r.pix_tipo||''}</div></td>
                <td><span className={r.ativo?'fin-badge fin-ok':'fin-badge fin-danger'}>{r.ativo?'ATIVO':'INATIVO'}</span></td>
                <td><div className="table-actions">
                  <button title="Editar" onClick={()=>editarRep(r)}><Pencil size={16}/></button>
                  <button title={r.ativo?'Inativar':'Reativar'} onClick={()=>alternarRep(r)}>{r.ativo?<Power size={16}/>:<CheckCircle2 size={16}/>}</button>
                </div></td>
              </tr>)}
              {!repsFiltrados.length&&<tr><td colSpan="7"><div className="empty-state">Nenhum representante cadastrado.</div></td></tr>}
            </tbody>
          </table>
        </div>
      )}
    </div>

    {modal==='rep'&&<Modal title={repEditId?'Editar representante':'Nova representante comercial'} onClose={()=>setModal('')} onSave={salvarRep} saving={saving}>
      <div className="fin-form-grid">
        <Field label="Nome completo / Razão social" full><input value={repForm.nome} onChange={e=>setRepForm(f=>({...f,nome:e.target.value}))}/></Field>
        <Field label="Tipo"><select value={repForm.tipo_pessoa} onChange={e=>setRepForm(f=>({...f,tipo_pessoa:e.target.value}))}><option value="PF">Pessoa Física</option><option value="PJ">Pessoa Jurídica</option></select></Field>
        <Field label="CPF / CNPJ"><input value={repForm.cpf_cnpj||''} onChange={e=>setRepForm(f=>({...f,cpf_cnpj:e.target.value}))}/></Field>
        <Field label="Telefone"><input value={repForm.telefone||''} onChange={e=>setRepForm(f=>({...f,telefone:e.target.value}))}/></Field>
        <Field label="E-mail"><input type="email" value={repForm.email||''} onChange={e=>setRepForm(f=>({...f,email:e.target.value}))}/></Field>
        <Field label="% padrão de comissão"><input type="number" step="0.01" min="0" value={repForm.percentual_padrao??''} onChange={e=>setRepForm(f=>({...f,percentual_padrao:e.target.value}))}/></Field>
        <Field label="Observações" full><textarea rows="3" value={repForm.observacoes||''} onChange={e=>setRepForm(f=>({...f,observacoes:e.target.value}))}/></Field>
      </div>
      <details style={{marginTop:16}}>
        <summary style={{cursor:'pointer',fontWeight:800}}>Dados de pagamento (opcional)</summary>
        <div className="fin-form-grid" style={{marginTop:14}}>
          <Field label="Tipo da chave Pix"><select value={repForm.pix_tipo||''} onChange={e=>setRepForm(f=>({...f,pix_tipo:e.target.value}))}><option>CPF/CNPJ</option><option>Telefone</option><option>E-mail</option><option>Chave aleatória</option></select></Field>
          <Field label="Chave Pix"><input value={repForm.pix_chave||''} onChange={e=>setRepForm(f=>({...f,pix_chave:e.target.value}))}/></Field>
          <Field label="Banco"><input value={repForm.banco||''} onChange={e=>setRepForm(f=>({...f,banco:e.target.value}))}/></Field>
          <Field label="Agência"><input value={repForm.agencia||''} onChange={e=>setRepForm(f=>({...f,agencia:e.target.value}))}/></Field>
          <Field label="Conta"><input value={repForm.conta||''} onChange={e=>setRepForm(f=>({...f,conta:e.target.value}))}/></Field>
          <Field label="Favorecido"><input value={repForm.favorecido||''} onChange={e=>setRepForm(f=>({...f,favorecido:e.target.value}))}/></Field>
        </div>
      </details>
    </Modal>}

    {modal==='comissao'&&<Modal title={comEditId?'Editar comissão':'Nova comissão'} onClose={()=>setModal('')} onSave={salvarComissao} saving={saving}>
      <div className="fin-form-grid">
        <Field label="Representante comercial" full><select value={comForm.representante_id} onChange={e=>mudarRepComissao(e.target.value)}>
          <option value="">Selecione...</option>
          {representantes.filter(r=>r.ativo!==false||String(r.id)===String(comForm.representante_id)).map(r=><option key={r.id} value={r.id}>{r.nome} — {r.representante_id}</option>)}
        </select></Field>
        <Field label="Cliente"><select value={comForm.cliente_id||''} onChange={e=>mudarCliente(e.target.value)}><option value="">Sem cliente vinculado</option>{clientes.map(c=><option key={clienteId(c)} value={clienteId(c)}>{clienteNome(c)}</option>)}</select></Field>
        <Field label="Contrato / ID"><input value={comForm.contrato_id||''} onChange={e=>setComForm(f=>({...f,contrato_id:e.target.value}))}/></Field>
        <Field label="Referência da venda"><input placeholder="Ex.: Mentoria Premium - 6 meses" value={comForm.referencia_venda||''} onChange={e=>setComForm(f=>({...f,referencia_venda:e.target.value}))}/></Field>
        <Field label="Origem"><select value={comForm.origem} onChange={e=>setComForm(f=>({...f,origem:e.target.value}))}><option value="VENDA">Venda</option><option value="RENOVACAO">Renovação</option><option value="MENSALIDADE">Mensalidade</option><option value="INDICACAO">Indicação</option><option value="OUTRO">Outro</option></select></Field>
        <Field label="Data da venda"><input type="date" value={comForm.data_venda||''} onChange={e=>setComForm(f=>({...f,data_venda:e.target.value}))}/></Field>
        <Field label="Competência"><input type="month" value={comForm.competencia||''} onChange={e=>setComForm(f=>({...f,competencia:e.target.value}))}/></Field>
        <Field label="Valor base da venda"><input type="number" step="0.01" min="0" value={comForm.valor_base} onChange={e=>setComForm(f=>({...f,valor_base:e.target.value}))}/></Field>
        <Field label="Tipo de cálculo"><select value={comForm.tipo_calculo} onChange={e=>setComForm(f=>({...f,tipo_calculo:e.target.value}))}><option value="PERCENTUAL">Percentual</option><option value="FIXO">Valor fixo</option></select></Field>
        {comForm.tipo_calculo==='PERCENTUAL'
          ?<Field label="Percentual (%)"><input type="number" step="0.01" min="0" value={comForm.percentual} onChange={e=>setComForm(f=>({...f,percentual:e.target.value}))}/></Field>
          :<Field label="Valor fixo da comissão"><input type="number" step="0.01" min="0" value={comForm.valor_comissao} onChange={e=>setComForm(f=>({...f,valor_comissao:e.target.value}))}/></Field>}
        <Field label="Valor calculado"><input value={moeda(valorCalculado)} readOnly/></Field>
        <Field label="Vencimento"><input type="date" value={comForm.data_vencimento||''} onChange={e=>setComForm(f=>({...f,data_vencimento:e.target.value}))}/></Field>
        <Field label="Observações" full><textarea rows="3" value={comForm.observacoes||''} onChange={e=>setComForm(f=>({...f,observacoes:e.target.value}))}/></Field>
      </div>
    </Modal>}

    {modal==='pagamento'&&pagConta&&<Modal title="Registrar pagamento da comissão" eyebrow={pagConta.comissao_id} onClose={()=>setModal('')} onSave={salvarPagamento} saving={saving} saveLabel="Confirmar pagamento">
      <div className="metric-box-grid two">
        <div><span>Representante</span><b>{pagConta.representante_nome}</b></div>
        <div><span>Saldo em aberto</span><b>{moeda(pagConta.saldo_aberto??pagConta.valor_comissao)}</b></div>
      </div>
      <div className="fin-form-grid">
        <Field label="Valor pago"><input type="number" step="0.01" min="0.01" max={num(pagConta.saldo_aberto??pagConta.valor_comissao)} value={pagForm.valorPago} onChange={e=>setPagForm(f=>({...f,valorPago:e.target.value}))}/></Field>
        <Field label="Data do pagamento"><input type="date" value={pagForm.dataPagamento} onChange={e=>setPagForm(f=>({...f,dataPagamento:e.target.value}))}/></Field>
        <Field label="Conta / Caixa"><select value={pagForm.bancoId} onChange={e=>setPagForm(f=>({...f,bancoId:e.target.value}))}><option value="">Selecione...</option>{bancos.filter(b=>b.ativo!==false).map(b=><option key={bancoId(b)} value={bancoId(b)}>{bancoNome(b)}</option>)}</select></Field>
        <Field label="Forma de pagamento"><select value={pagForm.formaPagamento} onChange={e=>setPagForm(f=>({...f,formaPagamento:e.target.value}))}><option>PIX</option><option>Transferência</option><option>TED</option><option>Dinheiro</option><option>Outro</option></select></Field>
        <Field label="Observações" full><textarea rows="3" value={pagForm.observacoes} onChange={e=>setPagForm(f=>({...f,observacoes:e.target.value}))}/></Field>
      </div>
    </Modal>}
  </div>
}
