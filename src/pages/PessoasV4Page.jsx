import { useEffect, useMemo, useState } from 'react'
import { BriefcaseBusiness, RefreshCw, UserRoundCheck, UsersRound } from 'lucide-react'
import { apiFetch, listarFuncionarios } from '../services/api'

export default function PessoasV4Page(){
  const [func,setFunc]=useState([]),[cand,setCand]=useState([]),[vagas,setVagas]=useState([]),[loading,setLoading]=useState(false),[erro,setErro]=useState('')
  async function load(){try{setLoading(true);setErro('');const [f,c,v]=await Promise.all([listarFuncionarios(),apiFetch('/rh/candidatos').catch(()=>({})),apiFetch('/rh/vagas').catch(()=>({}))]);setFunc(f?.funcionarios||f?.itens||[]);setCand(c?.candidatos||[]);setVagas(v?.vagas||[])}catch(e){setErro(e.message)}finally{setLoading(false)}}
  useEffect(()=>{load()},[])
  const k=useMemo(()=>({ativos:func.filter(x=>x.ativo!==false&&String(x.status||'ATIVO').toUpperCase()!=='INATIVO').length,disponiveis:cand.filter(x=>x.status==='DISPONIVEL').length,selecao:cand.filter(x=>x.status==='EM_SELECAO').length,vagas:vagas.filter(x=>x.status==='ABERTA').length}),[func,cand,vagas])
  return <div className="v4-people-page">
    <section className="v3-heading"><div><span className="eyebrow pink">PESSOAS & TALENTOS · V4</span><h1>People Hub</h1><p>Colaboradores, banco de talentos e vagas em uma leitura única.</p></div><button className="btn-secondary" onClick={load}><RefreshCw size={15}/>{loading?'Atualizando...':'Atualizar'}</button></section>
    {erro&&<div className="error-box">{erro}</div>}
    <section className="v4-people-kpis">
      <article><UsersRound/><span>Colaboradores ativos</span><strong>{k.ativos}</strong><small>{func.length} cadastrados</small></article>
      <article><UserRoundCheck/><span>Talentos disponíveis</span><strong>{k.disponiveis}</strong><small>{cand.length} candidatos na base</small></article>
      <article><BriefcaseBusiness/><span>Em seleção</span><strong>{k.selecao}</strong><small>candidatos em processo</small></article>
      <article><BriefcaseBusiness/><span>Vagas abertas</span><strong>{k.vagas}</strong><small>{vagas.length} vagas cadastradas</small></article>
    </section>
    <section className="v4-people-grid">
      <article className="panel"><span className="eyebrow pink">EQUIPE</span><h2>Visão da operação interna</h2><p>A V4 passa a concentrar pessoas da equipe e recrutamento no mesmo contexto, mantendo o AVANTE RH como módulo operacional detalhado.</p></article>
      <article className="panel"><span className="eyebrow pink">TALENTOS</span><h2>Próxima evolução</h2><p>A base fica preparada para compatibilidade entre vagas, habilidades, experiência e disponibilidade, sem substituir a decisão humana do recrutamento.</p></article>
    </section>
  </div>
}
