import { useEffect, useState } from 'react'
import { statusConfiguracaoCrm, listarBancosFinanceiro, statusGoogleAgenda, meCrm } from '../services/api'

const rotulos={clientes:'Clientes',leads:'Leads',oportunidades:'Oportunidades',financeiro:'Financeiro',jornada:'Jornada',sessoes:'Sessões',agenda:'Agenda',funcionarios:'Funcionários',usuarios:'Usuários'}

export default function ConfiguracoesPage(){
  const [d,setD]=useState({status:null,bancos:[],google:null,me:null})
  const [erro,setErro]=useState('')
  async function load(){
    try{
      setErro('')
      const [status,bancos,google,me]=await Promise.all([
        statusConfiguracaoCrm(),
        listarBancosFinanceiro().catch(()=>({bancos:[]})),
        statusGoogleAgenda().catch(()=>null),
        meCrm().catch(()=>null)
      ])
      setD({status,bancos:bancos.bancos||bancos.itens||[],google,me})
    }catch(e){setErro(e.message)}
  }
  useEffect(()=>{load()},[])
  const modulos=d.status?.modulos||{}
  return <>
    <div className="page-heading row-between"><div><span className="eyebrow">CONFIGURAÇÕES V2.0</span><h1>Configurações</h1><p>Status central, integrações e contas financeiras em leitura segura.</p></div><button className="btn-secondary" onClick={load}>Atualizar</button></div>
    {erro&&<div className="error-box">{erro}</div>}
    <div className="kpi-grid">
      <article className="kpi-card"><span>API / Sessão</span><strong>{d.me?.autenticado?'OK':'ATENÇÃO'}</strong></article>
      <article className="kpi-card"><span>Status do sistema</span><strong>{d.status?.status||'—'}</strong></article>
      <article className="kpi-card"><span>Contas financeiras</span><strong>{d.bancos.length}</strong></article>
      <article className="kpi-card"><span>Google Calendar</span><strong>{d.google?.conectado===true||d.google?.ok===true?'Conectado':'Verificar'}</strong></article>
    </div>
    <article className="panel"><h2>Status dos módulos</h2><div className="simple-list">{Object.entries(rotulos).map(([k,label])=>{const x=modulos[k]||d.status?.[k]||{};return <div key={k}><b>{label}</b><span>{x.online===false?'INDISPONÍVEL':`OK · ${Number(x.total??x.registros??0)} registro(s)`}</span></div>})}</div></article>
    <article className="panel"><h2>Contas financeiras</h2><div className="simple-list">{d.bancos.map((x,i)=><div key={x.id||x.banco_id||i}><b>{x.nome||x.banco||x.descricao||'Conta financeira'}</b><span>{x.status||((x.ativo===false)?'INATIVO':'ATIVO')}</span></div>)}{!d.bancos.length&&<p className="muted">Nenhuma conta financeira retornada pela API.</p>}</div></article>
    <article className="panel"><h2>Preservação da versão anterior</h2><p>Parâmetros administrativos e listas já existentes permanecem preservados no backend. Esta tela não sobrescreve nem apaga configurações legadas.</p></article>
  </>
}
