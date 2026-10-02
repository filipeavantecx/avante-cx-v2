import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { BriefcaseBusiness, FileText, PenTool, RefreshCw, Search, UserRoundCheck, WalletCards } from 'lucide-react'
import { listarClientes, obterCliente, listarAnexosCliente, listarClicksignCliente, resumoJornadaCliente, listarContasReceber } from '../services/api'

const pickList = (r, keys) => { for (const k of keys) if (Array.isArray(r?.[k])) return r[k]; return [] }
const money = v => Number(v || 0).toLocaleString('pt-BR', { style:'currency', currency:'BRL' })
const dataBR = v => {
  if (!v) return ''
  const d = new Date(String(v).length <= 10 ? String(v)+'T12:00:00' : v)
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('pt-BR')
}

function nomeCliente(c = {}) {
  return String(
    c.nome_completo ??
    c.nome ??
    c.NOME_COMPLETO ??
    c.NOME ??
    c.razao_social ??
    c.RAZAO_SOCIAL ??
    c.nome_fantasia ??
    ''
  ).trim() || 'Cliente sem nome'
}

function statusCliente(c = {}) {
  if (c.ativo === false) return 'INATIVO'
  return String(
    c.status_cliente ??
    c.status_comercial ??
    c.status ??
    c.STATUS_CLIENTE ??
    c.STATUS_COMERCIAL ??
    c.STATUS ??
    (c.ativo ? 'ATIVO' : '')
  ).trim().toUpperCase() || 'SEM STATUS'
}

function idCliente(c = {}) {
  return c.id ?? c.cliente_id ?? c.CLIENTE_ID ?? c.id_cliente ?? c.ID_CLIENTE ?? ''
}

export default function Cliente360Page(){
  const [searchParams]=useSearchParams()
  const clienteQuery=searchParams.get('cliente')||''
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
      setErro('')
      const r=await listarClientes()
      const lista=pickList(r,['clientes','itens'])
      setClientes(lista)
      if(!selecionado){
        const alvo=clienteQuery && lista.find(c=>String(idCliente(c))===String(clienteQuery))
        setSelecionado(alvo?idCliente(alvo):(lista[0]?idCliente(lista[0]):''))
      }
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
      const cliente=cli?.cliente||cli||null
      setDados(cliente)
      setAnexos(pickList(files,['anexos','itens']))
      setAssinaturas(pickList(click,['integracoes','assinaturas','itens']))
      setJornada(jorn?.resumo||jorn||null)

      const contas=pickList(rec,['contas_receber','contasReceber','itens'])
      const legado=cliente?.id_cliente ?? cliente?.ID_CLIENTE
      setReceber(contas.filter(x=>{
        const contaId=x.cliente_id ?? x.CLIENTE_ID ?? x.clienteId ?? x.id_cliente
        return String(contaId||'')===String(id) || (!!legado && String(contaId||'')===String(legado))
      }))
    }catch(e){setErro(e.message)}finally{setCarregando(false)}
  }

  useEffect(()=>{carregarLista()},[])
  useEffect(()=>{if(selecionado)carregarCliente(selecionado)},[selecionado])

  const filtrados=useMemo(()=>{
    const q=busca.toLowerCase().trim()
    if(!q)return clientes
    return clientes.filter(c=>{
      const texto=[
        nomeCliente(c),
        c.empresa,
        c.nome_fantasia,
        c.telefone,
        c.whatsapp,
        c.email
      ].filter(Boolean).join(' ').toLowerCase()
      return texto.includes(q)
    })
  },[clientes,busca])

  const totalAberto=receber.reduce((s,x)=>{
    const st=String(x.status||x.STATUS||'').toUpperCase()
    if(['PAGO','CANCELADO','RECEBIDO'].includes(st)) return s
    return s+Number(x.saldo_aberto??x.saldo??x.valor_final??x.valor??0)
  },0)

  const nome=nomeCliente(dados||{})
  const status=statusCliente(dados||{})
  const telefone=dados?.whatsapp||dados?.telefone||dados?.WHATSAPP||dados?.TELEFONE||'—'
  const documento=dados?.cnpj||dados?.CNPJ||dados?.cpf||dados?.CPF||'—'
  const jornadaDados=jornada?.jornada||jornada||{}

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
            const id=idCliente(c)
            return <button key={id} className={String(id)===String(selecionado)?'active':''} onClick={()=>setSelecionado(id)}>
              <b>{nomeCliente(c)}</b>
              <small>{statusCliente(c)}</small>
            </button>
          })}
        </div>
      </aside>

      <div className="v3-360-content">
        <article className="panel v3-profile-card">
          <div className="v3-profile-avatar">{String(nome).slice(0,2).toUpperCase()}</div>
          <div>
            <span className="eyebrow pink">CLIENTE</span>
            <h2>{nome}</h2>
            <p>{dados?.email||dados?.EMAIL||dados?.empresa||'Sem e-mail cadastrado'}</p>
            {(dados?.data_inicio_contrato||dados?.DATA_INICIO_CONTRATO) && <small style={{display:'block',marginTop:5,color:'#6f7480',fontWeight:700}}>Cliente desde {dataBR(dados?.data_inicio_contrato||dados?.DATA_INICIO_CONTRATO)}</small>}
          </div>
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
              <span><small>Telefone</small><b>{telefone}</b></span>
              <span><small>CPF/CNPJ</small><b>{documento}</b></span>
              <span><small>Cidade</small><b>{dados?.cidade||dados?.CIDADE||'—'}</b></span>
              <span><small>Bairro</small><b>{dados?.bairro||dados?.BAIRRO||'—'}</b></span>
              <span><small>Empresa</small><b>{dados?.empresa||dados?.nome_fantasia||'—'}</b></span>
              <span><small>Responsável</small><b>{dados?.responsavel||dados?.mentor_consultor||'—'}</b></span>
            </div>
          </article>

          <article className="panel">
            <div className="panel-title-row"><div><span className="eyebrow pink">JORNADA</span><h2>Resumo da jornada</h2></div></div>
            <div className="v3-detail-grid">
              <span><small>Metas</small><b>{jornada?.metas?.length??jornadaDados?.totalMetas??0}</b></span>
              <span><small>Atividades</small><b>{jornada?.atividades?.length??jornadaDados?.totalAtividades??0}</b></span>
              <span><small>Sessões</small><b>{jornada?.sessoes?.length??jornadaDados?.totalSessoes??0}</b></span>
              <span><small>Etapa atual</small><b>{jornadaDados?.ETAPA_JORNADA||jornadaDados?.etapaAtual||jornadaDados?.etapa||dados?.etapa_jornada||'—'}</b></span>
            </div>
          </article>
        </div>
      </div>
    </div>
  </>
}
