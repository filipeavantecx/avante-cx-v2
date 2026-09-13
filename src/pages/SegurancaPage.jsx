import { Fingerprint, KeyRound, LockKeyhole, ShieldCheck, Smartphone } from 'lucide-react'

export default function SegurancaPage(){
  return <>
    <section className="v3-heading"><div><span className="eyebrow pink">SEGURANÇA</span><h1>Central de segurança</h1><p>Preparação da AVANTE CX 3.0 para uma camada de acesso mais robusta.</p></div></section>
    <div className="v3-security-grid">
      <Security icon={<LockKeyhole/>} title="Senha forte" text="Planejado: migração de hash de senha para Argon2id." status="PLANEJADO"/>
      <Security icon={<Fingerprint/>} title="Autenticação em 2 etapas" text="Estrutura visual pronta para futura ativação de 2FA." status="PLANEJADO"/>
      <Security icon={<Smartphone/>} title="Dispositivos" text="Planejado: visualizar sessões e encerrar dispositivos conectados." status="PLANEJADO"/>
      <Security icon={<KeyRound/>} title="Permissões granulares" text="Planejado: visualizar, cadastrar, editar e excluir por módulo." status="PLANEJADO"/>
    </div>
    <article className="panel">
      <div className="panel-title-row"><div><span className="eyebrow pink">BASE ATUAL</span><h2>Proteções já existentes</h2></div><ShieldCheck size={22}/></div>
      <div className="v3-checklist"><span>✓ Sessão autenticada para módulos protegidos</span><span>✓ CORS restrito às origens autorizadas</span><span>✓ Headers de segurança na API</span><span>✓ Apps Script legado bloqueado</span></div>
    </article>
  </>
}

function Security({icon,title,text,status}){
  return <article className="panel v3-security-card"><span>{icon}</span><div><b>{title}</b><p>{text}</p><small>{status}</small></div></article>
}
