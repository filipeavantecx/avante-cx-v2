import { useState } from 'react'
import { CheckCircle2, FlaskConical, LoaderCircle, Play, XCircle } from 'lucide-react'
import { apiFetch, listarClientes, carregarAgendaModulo, feedNotificacoesPlatform, listarContasReceber, listarFuncionarios } from '../services/api'

const testes=[
  {id:'health',label:'API /health',run:()=>apiFetch('/health')},
  {id:'clientes',label:'Clientes',run:()=>listarClientes()},
  {id:'agenda',label:'Agenda',run:()=>carregarAgendaModulo(30)},
  {id:'financeiro',label:'Financeiro',run:()=>listarContasReceber()},
  {id:'funcionarios',label:'Funcionários',run:()=>listarFuncionarios()},
  {id:'rh',label:'AVANTE RH',run:()=>apiFetch('/rh/candidatos')},
  {id:'notificacoes',label:'Notificações Platform',run:()=>feedNotificacoesPlatform()},
  {id:'platform',label:'Platform status',run:()=>apiFetch('/platform/status')}
]

export default function V4SmokeTestPage(){
  const [resultados,setResultados]=useState({})
  const [running,setRunning]=useState(false)
  async function executar(){
    setRunning(true);setResultados({})
    for(const t of testes){
      const ini=performance.now()
      try{
        await t.run()
        setResultados(v=>({...v,[t.id]:{ok:true,ms:Math.round(performance.now()-ini)}}))
      }catch(e){
        setResultados(v=>({...v,[t.id]:{ok:false,ms:Math.round(performance.now()-ini),erro:e?.message||'Falha'}}))
      }
    }
    setRunning(false)
  }
  const feitos=Object.keys(resultados).length
  const ok=Object.values(resultados).filter(x=>x.ok).length
  return <div className="v4-smoke-page">
    <section className="v4-smoke-hero">
      <div><span>HOMOLOGAÇÃO FUNCIONAL · V4</span><h1>Smoke Test do ambiente isolado</h1><p>Valida somente leitura dos principais módulos da V4 para identificar falhas de API ou schema sem gerar efeitos externos.</p></div>
      <button onClick={executar} disabled={running}>{running?<LoaderCircle size={17}/>:<Play size={17}/>} {running?'Executando...':'Executar testes'}</button>
    </section>
    <section className="v4-smoke-summary">
      <article><FlaskConical size={19}/><div><span>Executados</span><strong>{feitos}/{testes.length}</strong></div></article>
      <article><CheckCircle2 size={19}/><div><span>Sucesso</span><strong>{ok}</strong></div></article>
      <article><XCircle size={19}/><div><span>Falhas</span><strong>{feitos-ok}</strong></div></article>
    </section>
    <section className="v4-smoke-list">
      {testes.map(t=>{const r=resultados[t.id];return <article key={t.id} className={!r?'pending':r.ok?'ok':'bad'}>
        <span>{!r?<LoaderCircle size={17}/>:r.ok?<CheckCircle2 size={17}/>:<XCircle size={17}/>}</span>
        <div><strong>{t.label}</strong><small>{!r?'Aguardando execução':r.ok?`OK · ${r.ms} ms`:`${r.erro} · ${r.ms} ms`}</small></div>
      </article>})}
    </section>
  </div>
}
