import { useEffect, useMemo, useState } from 'react'
import { CheckCircle2, Circle, ClipboardCheck, Database, ExternalLink, LockKeyhole, Server, ShieldCheck, Sparkles } from 'lucide-react'

const KEY='avante_v4_homologacao'
const grupos=[
  {titulo:'Fundação e Segurança',icon:ShieldCheck,itens:[
    'Frontend V4 identificado como ambiente LAB',
    'API V4 utiliza banco PostgreSQL exclusivo',
    'Volume persistente e backups do banco configurados',
    'Credenciais da V3 não foram copiadas',
    'Integrações externas permanecem bloqueadas'
  ]},
  {titulo:'Experiência Principal',icon:Sparkles,itens:[
    'Centro de Decisão abre sem erros',
    'Menu contextual funciona em desktop e mobile',
    'Workspace do Cliente carrega os dados do cenário',
    'Cliente 360° abre diretamente pelo Workspace',
    'Jornada abre diretamente pelo Workspace'
  ]},
  {titulo:'Operação e Dados',icon:Database,itens:[
    'Cadastro de cliente fictício funciona',
    'Metas e atividades da Jornada são gravadas',
    'Central de Notificações lista e marca itens como lidos',
    'Financeiro não dispara cobrança bancária real',
    'WhatsApp e Clicksign não executam ações reais'
  ]},
  {titulo:'Pronto para próxima fase',icon:Server,itens:[
    'Erros de console e deploy foram revisados',
    'Fluxos críticos foram testados com base fictícia',
    'Permissões de Administrador/Gestor foram verificadas',
    'Plano de migração continua separado da produção'
  ]}
]

export default function V4HomologacaoPage(){
  const [checks,setChecks]=useState(()=>{try{return JSON.parse(localStorage.getItem(KEY)||'{}')}catch{return {}}})
  useEffect(()=>{try{localStorage.setItem(KEY,JSON.stringify(checks))}catch{}},[checks])
  const all=useMemo(()=>grupos.flatMap(g=>g.itens),[])
  const done=all.filter(x=>checks[x]).length
  const pct=Math.round(done/all.length*100)
  const toggle=x=>setChecks(v=>({...v,[x]:!v[x]}))

  return <div className="v4-homolog-page">
    <section className="v4-homolog-hero">
      <div><span>AVANTE CX 4.0 · HOMOLOGAÇÃO</span><h1>Checklist de validação da V4</h1><p>Controle visual das etapas que precisam ser validadas antes de qualquer plano de migração para produção.</p></div>
      <div className="v4-homolog-score"><strong>{pct}%</strong><small>{done} de {all.length} itens validados</small><div><i style={{width:pct+'%'}}/></div></div>
    </section>

    <section className="v4-homolog-groups">
      {grupos.map(g=><article className="panel" key={g.titulo}>
        <div className="v4-homolog-title"><g.icon size={20}/><div><span>VALIDAÇÃO</span><h2>{g.titulo}</h2></div></div>
        <div className="v4-homolog-list">
          {g.itens.map(item=><button key={item} className={checks[item]?'done':''} onClick={()=>toggle(item)}>{checks[item]?<CheckCircle2 size={18}/>:<Circle size={18}/>}<span>{item}</span></button>)}
        </div>
      </article>)}
    </section>

    <section className="v4-homolog-footer">
      <LockKeyhole size={20}/><div><strong>A homologação não promove a V4 para produção.</strong><small>A V3 continua sendo o ambiente oficial até existir um plano formal de migração, testes e rollback.</small></div>
      <a href="/v4-lab"><ClipboardCheck size={15}/> Central V4.0</a>
    </section>
  </div>
}
