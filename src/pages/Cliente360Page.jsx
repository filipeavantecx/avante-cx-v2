import { useEffect, useMemo, useState } from 'react'
import { BriefcaseBusiness, FileText, PenTool, RefreshCw, Search, UserRoundCheck, WalletCards } from 'lucide-react'
import { listarClientes, obterCliente, listarAnexosCliente, listarClicksignCliente, resumoJornadaCliente, listarContasReceber } from '../services/api'

const pickList = (r, keys) => { for (const k of keys) if (Array.isArray(r?.[k])) return r[k]; return [] }
const money = v => Number(v || 0).toLocaleString('pt-BR', { style:'currency', currency:'BRL' })

export default function Cliente360Page(){
  const [clientes,setClientes]=useState([])
  const [busca,setBusca]=useState('')
  const [selecionado,setSelecionado]=useState('')
  const [dados,setDados]=useState(null)
  const [anexos,setAnexos]=useState([])
  const [assinaturas,setAssinaturas]=useState([])
  const [jornada,setJornada]=useState(null)
  const [receber,setReceber]=useState([])
  const [carregando,setCarregando]=useState(false)
  const [erro,setErro]=useState('')

  async function carregarLista(){
    try{
      const r=await listarClientes()
      const lista=pickList(r,['clientes','itens'])
      setClientes(lista)
      if(!selecionado && lista[0]) setSelecionado(lista[0].id||lista[0].cliente_id||lista[0].CLIENTE_ID||'')
    }catch(e){setErro(e.message)}
  }

  async function carregarCliente(id=selecionado){
    if(!id) return
    try{
      setCarregando(true);setErro('')
      const [cli,files,click,jorn,rec]=await Promise.all([
        obterCliente(id),
        listarAnexosCliente(id).catch(()=>({})),
        listarClicksignCliente(id).catch(()=>({})),
        resumoJornadaCliente(id).catch(()=>({})),
        listarContasReceber().catch(()=>({}))
      ])
      setDados(cli?.cliente||cli||null)
      setAnexos(pickList(files,['anexos','itens']))
      setAssinaturas(pickList(click,['integracoes','assinaturas','itens']))
      setJornada(jorn?.resumo||jorn||null)
      const contas=pickList(rec,['contas_receber','contasReceber','itens'])
      setReceber(contas.filter(x=>String(x.cliente_id||x.CLIENTE_ID||x.clienteId||'')===String(id)))
    }catch(e){setErro(e.message)}finally{setCarregando(false)}
  }

  useEffect(()=>{carregarLista()},[])
  useEffect(()=>{if(selecionado)carregarCliente(selecionado)},[selecionado])

  const filtrados=useMemo(()=>{
    const q=busca.toLowerCase().trim()
    if(!q)return clientes
    return clientes.filter(c=>String(c.nome||c.NOME||c.razao_social||c.RAZAO_SOCIAL||'').toLowerCase().includes(q))
  },[clientes,busca])

  const totalAberto=receber.reduce((s,x)=>{
    const st=String(x.status||x.STATUS||'').toUpperCase()
    if(['PAGO','CANCELADO'].includes(st)) return s
    return s+Number(x.saldo_aberto??x.saldo??x.valor_final??x.valor??0)
  },0)

  const nome=dados?.nome||dados?.NOME||dados?.razao_social||dados?.RAZAO_SOCIAL||'Cliente'
  const status=dados?.status||dados?.STATUS||'—'

  return <>
    <section className="v3-heading">
      <div><span className="eyebrow pink">CLIENTE 360°</span><h1>Visão completa do cliente</h1><p>Cadastro, financeiro, contratos, jornada e documentos em um único lugar.</p></div>
      <button className="btn-secondary" onClick={()=>carregarCliente()} disabled={!selecionado||carregando}><RefreshCw size={15}/>{carregando?'Atualizando...':'Atualizar'}</button>
    </section>
    {erro&&<div className="error-box">{erro}</div>}
    <div className="v3-client360-grid">
      <aside className="panel v3-client-picker">
        <div className="search-box"><Search size={15}/><input placeholder="Buscar cliente..." value={busca} onChange={e=>setBusca(e.target.value)}/></div>
        <div className="v3-client-list">
          {filtrados.map(c=>{
            const id=c.id||c.cliente_id||c.CLIENTE_ID
            const n=c.nome||c.NOME||c.razao_social||c.RAZAO_SOCIAL||'Sem nome'
            return <button key={id} className={String(id)===String(selecionado)?'active':''} onClick={()=>setSelecionado(id)}><b>{n}</b><small>{c.status||c.STATUS||'Sem status'}</small></button>
          })}
        </div>
      </aside>
      <div className="v3-360-content">
        <article className="panel v3-profile-card">
          <div className="v3-profile-avatar">{String(nome).slice(0,2).toUpperCase()}</div>
          <div><span className="eyebrow pink">CLIENTE</span><h2>{nome}</h2><p>{dados?.email||dados?.EMAIL||'Sem e-mail cadastrado'}</p></div>
          <span className="status-pill">{status}</span>
        </article>
        <div className="v3-mini-kpis">
          <article><UserRoundCheck/><span>Status</span><strong>{status}</strong></article>
          <article><WalletCards/><span>A receber</span><strong>{money(totalAberto)}</strong></article>
          <article><FileText/><span>Anexos</span><strong>{anexos.length}</strong></article>
          <article><PenTool/><span>Assinaturas</span><strong>{assinaturas.length}</strong></article>
        </div>
        <div className="v3-two-cols">
          <article className="panel">
            <div className="panel-title-row"><div><span className="eyebrow pink">DADOS</span><h2>Informações principais</h2></div><BriefcaseBusiness size={20}/></div>
            <div className="v3-detail-grid">
              <span><small>Telefone</small><b>{dados?.telefone||dados?.TELEFONE||'—'}</b></span>
              <span><small>CPF/CNPJ</small><b>{dados?.cpf||dados?.CPF||dados?.cnpj||dados?.CNPJ||'—'}</b></span>
              <span><small>Cidade</small><b>{dados?.cidade||dados?.CIDADE||'—'}</b></span>
              <span><small>Bairro</small><b>{dados?.bairro||dados?.BAIRRO||'—'}</b></span>
            </div>
          </article>
          <article className="panel">
            <div className="panel-title-row"><div><span className="eyebrow pink">JORNADA</span><h2>Resumo da jornada</h2></div></div>
            <div className="v3-detail-grid">
              <span><small>Metas</small><b>{jornada?.metas?.length??jornada?.totalMetas??0}</b></span>
              <span><small>Atividades</small><b>{jornada?.atividades?.length??jornada?.totalAtividades??0}</b></span>
              <span><small>Sessões</small><b>{jornada?.sessoes?.length??jornada?.totalSessoes??0}</b></span>
              <span><small>Etapa atual</small><b>{jornada?.etapaAtual||jornada?.etapa||'—'}</b></span>
            </div>
          </article>
        </div>
      </div>
    </div>
  </>
}
