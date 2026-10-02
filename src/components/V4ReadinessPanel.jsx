import { CheckCircle2, CircleDashed, Database, LayoutDashboard, ShieldCheck, Waypoints } from 'lucide-react'

const phases=[
  {icon:ShieldCheck,title:'Isolamento e segurança',status:'Concluído',done:true},
  {icon:Database,title:'Banco e schema base V4',status:'Concluído',done:true},
  {icon:LayoutDashboard,title:'Navegação e Centro de Decisão',status:'Concluído',done:true},
  {icon:Waypoints,title:'Workspace Cliente + Jornada',status:'Em evolução',done:false},
  {icon:CircleDashed,title:'Intelligence e automações',status:'Próxima fase',done:false}
]

export default function V4ReadinessPanel(){
  const done=phases.filter(x=>x.done).length
  const pct=Math.round(done/phases.length*100)
  return <section className="v4-readiness">
    <div className="v4-readiness-head">
      <div><span>EVOLUÇÃO DA V4</span><h2>Prontidão da plataforma</h2><p>Visão interna do avanço estrutural do ambiente isolado.</p></div>
      <strong>{pct}%</strong>
    </div>
    <div className="v4-readiness-track"><i style={{width:pct+'%'}}/></div>
    <div className="v4-readiness-list">
      {phases.map(({icon:Icon,title,status,done})=><article key={title} className={done?'done':''}>
        <Icon size={17}/><div><strong>{title}</strong><small>{status}</small></div>{done&&<CheckCircle2 size={16}/>}
      </article>)}
    </div>
  </section>
}
