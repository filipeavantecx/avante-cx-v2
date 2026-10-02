import { 
  BrainCircuit, CheckCircle2, Database, ExternalLink, FlaskConical, 
  LockKeyhole, Network, Server, ShieldCheck, Sparkles, UsersRound, Waypoints
} from 'lucide-react'
import V4ReadinessPanel from '../components/V4ReadinessPanel'
import '../styles-v4-readiness.css'

const modules=[
  {icon:UsersRound,title:'Clientes & Comercial',text:'Clientes, Cliente 360°, Funil, Portal e relacionamento.',status:'Base ativa'},
  {icon:Waypoints,title:'Jornada & Experiência',text:'Metas, atividades, sessões, materiais, observações e chat.',status:'Base ativa'},
  {icon:UsersRound,title:'Pessoas & AVANTE RH',text:'Equipe, talentos, recrutamento, ponto e desenvolvimento.',status:'Base ativa'},
  {icon:BrainCircuit,title:'AVANTE Intelligence',text:'Insights, prioridades, leitura operacional e copiloto de decisão.',status:'Em evolução'},
  {icon:Network,title:'Ecossistema AVANTE',text:'Eventos, integrações e futuros módulos conectados à mesma plataforma.',status:'Planejado'}
]

export default function V4LabPage(){
  return <div className="v4-lab-page">
    <section className="v4-lab-hero">
      <div>
        <span>AVANTE CX 4.0 · LAB</span>
        <h1>Ambiente isolado da próxima geração AVANTE</h1>
        <p>Este espaço existe para construir e validar a V4 sem gravar no banco, serviços ou integrações da produção atual.</p>
      </div>
      <div className="v4-lab-shield"><FlaskConical size={28}/><strong>LAB ISOLADO</strong><small>Seguro para testes e evolução</small></div>
    </section>

    <section className="v4-lab-status">
      <article><Database size={19}/><div><span>Banco</span><strong>PostgreSQL V4 exclusivo</strong><small>Volume persistente próprio</small></div><CheckCircle2 size={18}/></article>
      <article><Server size={19}/><div><span>API</span><strong>API V4 independente</strong><small>Branch e secrets próprios</small></div><CheckCircle2 size={18}/></article>
      <article><ShieldCheck size={19}/><div><span>Proteção</span><strong>Produção desconectada</strong><small>Sem dados reais importados</small></div><CheckCircle2 size={18}/></article>
      <article><LockKeyhole size={19}/><div><span>Integrações</span><strong>Externas desativadas</strong><small>Inter, WhatsApp, Clicksign e demais</small></div><CheckCircle2 size={18}/></article>
    </section>

    <section className="v4-lab-block">
      <div className="v4-lab-heading"><div><span>ARQUITETURA 4.0</span><h2>Uma plataforma, vários módulos</h2></div><Sparkles size={21}/></div>
      <div className="v4-lab-modules">
        {modules.map(({icon:Icon,title,text,status})=><article key={title}>
          <div className="v4-lab-module-icon"><Icon size={20}/></div>
          <div><strong>{title}</strong><p>{text}</p><span>{status}</span></div>
        </article>)}
      </div>
    </section>

    <V4ReadinessPanel />

    <div className="v4-lab-columns">
      <section className="v4-lab-block">
        <div className="v4-lab-heading"><div><span>REGRAS DO LAB</span><h2>Barreiras de segurança</h2></div></div>
        <ul className="v4-lab-rules">
          <li><CheckCircle2 size={17}/>Banco da V3 nunca é usado como fallback.</li>
          <li><CheckCircle2 size={17}/>Nenhuma credencial de produção é copiada.</li>
          <li><CheckCircle2 size={17}/>Nenhum disparo real de WhatsApp, banco ou contrato.</li>
          <li><CheckCircle2 size={17}/>Mudanças da V4 ficam nas branches próprias.</li>
          <li><CheckCircle2 size={17}/>Migração futura será controlada e reversível.</li>
        </ul>
      </section>

      <section className="v4-lab-block">
        <div className="v4-lab-heading"><div><span>PRÓXIMAS FASES</span><h2>Construção da V4</h2></div></div>
        <ol className="v4-lab-roadmap">
          <li><b>01</b><div><strong>Fundação</strong><small>Ambiente, banco, API, autenticação e segurança.</small></div></li>
          <li><b>02</b><div><strong>Experiência V4</strong><small>Navegação, central de decisão e módulos unificados.</small></div></li>
          <li><b>03</b><div><strong>Dados & Inteligência</strong><small>AVANTE Intelligence e automações assistidas.</small></div></li>
          <li><b>04</b><div><strong>Homologação</strong><small>Testes, auditoria, backup e plano de migração.</small></div></li>
        </ol>
      </section>
    </div>

    <section className="v4-lab-quick-actions">
      <a href="/dados-teste-v4"><Database size={18}/><div><strong>Dados de Teste</strong><small>Criar cenário fictício para validar a V4</small></div><ExternalLink size={14}/></a>
      <a href="/homologacao-v4"><ShieldCheck size={18}/><div><strong>Homologação V4</strong><small>Checklist antes de qualquer migração</small></div><ExternalLink size={14}/></a>
      <a href="/notificacoes"><Sparkles size={18}/><div><strong>Central de Notificações</strong><small>Validar alertas e feed unificado</small></div><ExternalLink size={14}/></a>
      <a href="/migracao-v4"><ShieldCheck size={18}/><div><strong>Migração & Rollback</strong><small>Planejar promoção futura sem tocar na V3</small></div><ExternalLink size={14}/></a>
    </section>

    <section className="v4-lab-links">
      <div><span>ENDEREÇOS DO LAB</span><strong>Ambiente técnico temporário</strong><small>Os domínios oficiais v4.avantecx.com.br e api-v4.avantecx.com.br já foram reservados no Railway e aguardam validação DNS.</small></div>
      <a href="https://avante-cx-api-v4-production.up.railway.app/health" target="_blank" rel="noreferrer">Ver saúde da API <ExternalLink size={14}/></a>
    </section>
  </div>
}
