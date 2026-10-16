import { normalizarBusca } from '../utils/normalizarBusca'
import { useEffect, useMemo, useState } from 'react'
import { CakeSlice, CalendarDays, MessageCircle, RefreshCw, Search } from 'lucide-react'
import { listarClientes, apiFetch } from '../services/api'

function listaClientes_(r){
  if(Array.isArray(r?.clientes)) return r.clientes
  if(Array.isArray(r?.itens)) return r.itens
  return Array.isArray(r) ? r : []
}
function nomeCliente_(c){return c?.nome_completo||c?.NOME_COMPLETO||c?.nome||c?.razao_social||c?.RAZAO_SOCIAL||'Cliente'}
function nascimento_(c){return String(c?.data_nascimento||c?.DATA_NASCIMENTO||'').slice(0,10)}
function telefone_(c){return c?.whatsapp||c?.WHATSAPP||c?.telefone||c?.TELEFONE||''}
function proximoAniversario_(iso){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null
  const [,mm,dd]=iso.split('-').map(Number)
  const hoje=new Date(); hoje.setHours(0,0,0,0)
  let d=new Date(hoje.getFullYear(),mm-1,dd)
  d.setHours(0,0,0,0)
  if(d<hoje) d=new Date(hoje.getFullYear()+1,mm-1,dd)
  return d
}
function diasAte_(d){const h=new Date();h.setHours(0,0,0,0);return Math.round((d-h)/86400000)}
function dataCurta_(d){return d?.toLocaleDateString('pt-BR',{day:'2-digit',month:'long'})||'—'}
function abrirWhatsapp_(numero,nome){
  const digitos=String(numero||'').replace(/\D/g,'')
  if(!digitos) return
  const n=digitos.startsWith('55')?digitos:`55${digitos}`
  const msg=encodeURIComponent(`Olá, ${nome}! Passando para desejar um feliz aniversário! 🎉`)
  window.open(`https://wa.me/${n}?text=${msg}`,'_blank','noopener,noreferrer')
}

export default function AniversariantesPage(){
  const [clientes,setClientes]=useState([])
  const [equipe,setEquipe]=useState([])
  const [tipo,setTipo]=useState('todos')
  const [loading,setLoading]=useState(true)
  const [erro,setErro]=useState('')
  const [filtro,setFiltro]=useState('7')
  const [busca,setBusca]=useState('')

  async function carregar(){
    setLoading(true);setErro('')
    try{
      const resultados=await Promise.allSettled([listarClientes(),apiFetch('/aniversariantes/equipe')])
      setClientes(resultados[0].status==='fulfilled'?listaClientes_(resultados[0].value):[])
      setEquipe(resultados[1].status==='fulfilled'?(resultados[1].value.aniversariantes||[]):[])
      if(resultados.some(x=>x.status==='rejected')) setErro('Parte dos aniversários não pôde ser carregada. Tente atualizar.')
    }
    finally{setLoading(false)}
  }
  useEffect(()=>{carregar()},[])

  const aniversariantes=useMemo(()=>[
    ...clientes.map(c=>({...c,_tipo:'Cliente',_id:'cliente-'+(c.id_cliente||c.ID_CLIENTE||c.id)})),
    ...equipe.map(c=>({...c,_tipo:c.tipo||'Colaborador',_id:c.id,_nome:c.nome,_telefone:c.telefone}))
  ].map(c=>{
    const nascimento=nascimento_(c);const proximo=proximoAniversario_(nascimento)
    return {...c,_nome:c._nome||nomeCliente_(c),_telefone:c._telefone??telefone_(c),_nascimento:nascimento,_proximo:proximo,_dias:proximo?diasAte_(proximo):9999}
  }).filter(x=>x._proximo).sort((a,b)=>a._proximo-b._proximo),[clientes,equipe])

  const hoje=aniversariantes.filter(x=>x._dias===0)
  const proximos7=aniversariantes.filter(x=>x._dias>=0&&x._dias<=7)
  const mesAtual=new Date().getMonth()+1
  const doMes=aniversariantes.filter(x=>Number(x._nascimento.slice(5,7))===mesAtual)

  const exibidos=useMemo(()=>{
    let base=filtro==='hoje'?hoje:filtro==='7'?proximos7:filtro==='mes'?doMes:aniversariantes
    if(tipo==='clientes') base=base.filter(x=>x._tipo==='Cliente')
    if(tipo==='equipe') base=base.filter(x=>x._tipo!=='Cliente')
    const q=normalizarBusca(busca)
    return q?base.filter(x=>normalizarBusca(`${x._nome} ${x._telefone} ${x._tipo}`).includes(q)):base
  },[filtro,tipo,busca,aniversariantes,hoje,proximos7,doMes])

  return <div className="birthday-page">
    <div className="page-heading-row birthday-heading">
      <div><span className="eyebrow pink">RELACIONAMENTO</span><h1>Aniversariantes</h1><p>Acompanhe os aniversários de clientes, usuários e colaboradores.</p></div>
      <button className="secondary-button" onClick={carregar} disabled={loading}><RefreshCw size={15}/>{loading?'Atualizando...':'Atualizar'}</button>
    </div>
    {erro&&<div className="error-box">{erro}</div>}
    <div className="birthday-kpis">
      <article><span>Hoje</span><strong>{hoje.length}</strong><small>aniversariante(s)</small></article>
      <article><span>Próximos 7 dias</span><strong>{proximos7.length}</strong><small>incluindo hoje</small></article>
      <article><span>Este mês</span><strong>{doMes.length}</strong><small>pessoas</small></article>
      <article><span>Com data cadastrada</span><strong>{aniversariantes.length}</strong><small>na base</small></article>
    </div>
    <section className="panel birthday-panel">
      <div className="birthday-toolbar">
        <div className="birthday-search"><Search size={15}/><input value={busca} onChange={e=>setBusca(e.target.value)} placeholder="Buscar nome, vínculo ou telefone..."/></div>
        <div className="birthday-tabs" aria-label="Tipo de aniversariante">
          <button className={tipo==='todos'?'active':''} onClick={()=>setTipo('todos')}>Todos</button>
          <button className={tipo==='clientes'?'active':''} onClick={()=>setTipo('clientes')}>Clientes</button>
          <button className={tipo==='equipe'?'active':''} onClick={()=>setTipo('equipe')}>Equipe e usuários</button>
        </div>
        <div className="birthday-tabs">
          <button className={filtro==='hoje'?'active':''} onClick={()=>setFiltro('hoje')}>Hoje</button>
          <button className={filtro==='7'?'active':''} onClick={()=>setFiltro('7')}>7 dias</button>
          <button className={filtro==='mes'?'active':''} onClick={()=>setFiltro('mes')}>Este mês</button>
          <button className={filtro==='todos'?'active':''} onClick={()=>setFiltro('todos')}>Próximos</button>
        </div>
      </div>
      <div className="birthday-list">
        {exibidos.map((c,i)=><div className={`birthday-row ${c._dias===0?'today':''}`} key={c._id||i}>
          <div className="birthday-icon"><CakeSlice size={18}/></div>
          <div className="birthday-person"><strong>{c._nome}</strong><small>{c._tipo} · {c._telefone||'Sem telefone/WhatsApp'}</small></div>
          <div className="birthday-date"><CalendarDays size={14}/><span>{dataCurta_(c._proximo)}</span><b>{c._dias===0?'Hoje':c._dias===1?'Amanhã':`Em ${c._dias} dias`}</b></div>
          <button className="birthday-whatsapp" disabled={!c._telefone} onClick={()=>abrirWhatsapp_(c._telefone,c._nome)}><MessageCircle size={15}/>WhatsApp</button>
        </div>)}
        {!loading&&!exibidos.length&&<div className="birthday-empty"><CakeSlice size={28}/><span>Nenhum aniversariante encontrado para este período.</span></div>}
      </div>
    </section>
  </div>
}
