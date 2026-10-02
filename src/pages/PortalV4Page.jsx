import { ExternalLink, LockKeyhole, MonitorSmartphone, ShieldCheck, Waypoints } from 'lucide-react'

export default function PortalV4Page(){
  const apiBase=import.meta.env.VITE_AVANTE_API_BASE||''
  const url=apiBase.replace(/\/$/,'')+'/portal-v4-app/'
  return <div className="v4-portal-page">
    <section className="v4-portal-hero">
      <div><span>PORTAL DO CLIENTE · V4 LAB</span><h1>Experiência externa isolada</h1><p>O Portal V4 usa a própria API e o próprio banco da V4. Nenhum acesso desta área é direcionado ao Portal de produção.</p></div>
      <div className="v4-portal-lock"><LockKeyhole size={24}/><strong>PORTAL ISOLADO</strong><small>Banco e API exclusivos da V4</small></div>
    </section>
    <section className="v4-portal-grid">
      <article><MonitorSmartphone size={20}/><div><span>Frontend</span><strong>Portal V4</strong><small>Servido pela API isolada</small></div></article>
      <article><Waypoints size={20}/><div><span>Sincronização</span><strong>Jornada V4</strong><small>Metas, sessões e materiais no banco LAB</small></div></article>
      <article><ShieldCheck size={20}/><div><span>Produção</span><strong>Desconectada</strong><small>portal.avantecx.com.br não é utilizado</small></div></article>
    </section>
    <section className="panel v4-portal-action">
      <div><span className="eyebrow pink">AMBIENTE DE HOMOLOGAÇÃO</span><h2>Abrir Portal do Cliente V4</h2><p>Use apenas contas e clientes fictícios durante a validação. O endereço abaixo aponta para a API V4 isolada.</p></div>
      <a href={url} target="_blank" rel="noreferrer">Abrir Portal V4 <ExternalLink size={15}/></a>
    </section>
  </div>
}
