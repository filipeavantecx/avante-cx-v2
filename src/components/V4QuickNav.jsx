import { BrainCircuit, CalendarDays, ContactRound, Gauge, UsersRound, WalletCards, Waypoints } from 'lucide-react'
import { useNavigate } from 'react-router-dom'

const items=[
  {to:'/',label:'Centro de Decisão',group:'Visão geral',icon:Gauge},
  {to:'/workspace-cliente',label:'Workspace do Cliente',group:'Clientes & Jornada',icon:ContactRound},
  {to:'/jornada',label:'Jornada',group:'Clientes & Jornada',icon:Waypoints},
  {to:'/agenda',label:'Agenda',group:'Operação',icon:CalendarDays},
  {to:'/rh',label:'AVANTE RH',group:'Pessoas & Talentos',icon:UsersRound},
  {to:'/financeiro',label:'Financeiro',group:'Gestão & Resultados',icon:WalletCards},
  {to:'/avante-ia',label:'AVANTE Intelligence',group:'Inteligência',icon:BrainCircuit},
  {to:'/v4-lab',label:'Central V4.0',group:'Plataforma',icon:Gauge}
]

export default function V4QuickNav(){
  const nav=useNavigate()
  return <section className="v4-quick-nav">
    <div><span>ACESSO RÁPIDO V4</span><strong>Ir direto ao que importa</strong></div>
    <nav>
      {items.map(({to,label,group,icon:Icon})=><button key={to} onClick={()=>nav(to)} title={group}><Icon size={15}/><span>{label}</span></button>)}
    </nav>
  </section>
}
