import { useMemo, useState } from 'react'
import { ArrowRight, CheckCircle2, ClipboardCheck, DatabaseBackup, GitBranch, LockKeyhole, RotateCcw, ShieldCheck } from 'lucide-react'

const etapas=[
  {id:'inventario',titulo:'Inventário da V3',texto:'Mapear dados, integrações, domínios, permissões e dependências antes de migrar.',icon:ClipboardCheck},
  {id:'ensaio',titulo:'Ensaio de migração',texto:'Executar cópia controlada em ambiente descartável e validar schema, volumes e fluxos.',icon:DatabaseBackup},
  {id:'validacao',titulo:'Validação funcional',texto:'Conferir clientes, jornada, financeiro, RH, portal, notificações e relatórios.',icon:ShieldCheck},
  {id:'janela',titulo:'Janela de mudança',texto:'Definir data, responsáveis, congelamento de escrita e critérios de go/no-go.',icon:GitBranch},
  {id:'rollback',titulo:'Plano de rollback',texto:'Manter V3 disponível e definir procedimento de retorno caso qualquer critério falhe.',icon:RotateCcw}
]

export default function V4MigracaoPage(){
  const [ok,setOk]=useState({})
  const total=etapas.length
  const concluidas=etapas.filter(e=>ok[e.id]).length
  const pct=useMemo(()=>Math.round((concluidas/total)*100),[concluidas,total])
  return <div className="v4-migration-page">
    <section className="v4-migration-hero">
      <div><span>AVANTE CX 4.0 · PLANO DE MIGRAÇÃO</span><h1>Migrar só depois de validar</h1><p>Este painel documenta o caminho seguro para uma futura promoção da V4. Nenhuma ação aqui altera a V3 ou move dados automaticamente.</p></div>
      <div className="v4-migration-lock"><LockKeyhole size={24}/><strong>SEM MIGRAÇÃO AUTOMÁTICA</strong><small>Planejamento apenas</small></div>
    </section>

    <section className="v4-migration-progress">
      <div><span>PRONTIDÃO DO PLANO</span><strong>{pct}%</strong><small>{concluidas} de {total} etapas marcadas</small></div>
      <div className="v4-migration-track"><i style={{width:pct+'%'}}/></div>
    </section>

    <section className="v4-migration-list">
      {etapas.map((e,i)=>{const Icon=e.icon;return <article key={e.id} className={ok[e.id]?'done':''}>
        <div className="v4-migration-step">0{i+1}</div>
        <span className="v4-migration-icon"><Icon size={20}/></span>
        <div><strong>{e.titulo}</strong><p>{e.texto}</p></div>
        <button onClick={()=>setOk(v=>({...v,[e.id]:!v[e.id]}))}>{ok[e.id]?<CheckCircle2 size={18}/>:<ArrowRight size={18}/>} {ok[e.id]?'Validado':'Marcar etapa'}</button>
      </article>})}
    </section>

    <section className="v4-migration-rehearsal">
      <div><span>ENSAIO TÉCNICO 01</span><h2>Ambiente descartável criado e migrations validadas</h2><p>Foi criado um projeto Railway separado com PostgreSQL e API próprios. O bootstrap da V4 executou em banco vazio e as 13 migrations governadas foram aplicadas com sucesso, sem copiar dados ou credenciais da V3.</p></div>
      <div className="v4-migration-rehearsal-status"><CheckCircle2 size={20}/><strong>VALIDADO</strong><small>Schema limpo + API isolada</small></div>
    </section>

    <section className="v4-migration-rules">
      <ShieldCheck size={22}/>
      <div><strong>Regra da V4</strong><p>Sem apagar ou sobrescrever a V3 durante a homologação. A promoção futura deverá preservar backup, janela de retorno e validação pós-migração.</p></div>
    </section>
  </div>
}
