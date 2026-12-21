import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  CalendarCheck2,
  CheckCircle2,
  Database,
  RefreshCw,
  ShieldCheck,
  Wrench,
  Server,
  UserRound,
  Palette,
  Landmark,
  Activity,
  LockKeyhole
} from 'lucide-react'
import BrandLogo from '../components/BrandLogo'
import ConnectThemeSelector from '../components/ConnectThemeSelector'
import '../pages/WhatsAppPage.css'
import {useAuth} from '../context/AuthContext'
import Avatar, { getPhotoSource } from '../components/Avatar'
import {
  statusConfiguracaoCrm,
  listarBancosFinanceiro,
  statusGoogleAgenda,
  meCrm,
  statusMfaCrm,
  alterarMfaCrm,
  apiFetch
} from '../services/api'

const rotulos={
  clientes:'Clientes',
  leads:'Leads',
  oportunidades:'Oportunidades',
  financeiro:'Financeiro',
  jornada:'Jornada',
  sessoes:'Sessões',
  agenda:'Agenda',
  funcionarios:'Funcionários',
  usuarios:'Usuários'
}

function InfoItem({label,value,accent=false}) {
  return (
    <div className="settings-info-item">
      <span>{label}</span>
      <strong className={accent ? 'accent' : ''}>{value}</strong>
    </div>
  )
}

export default function ConfiguracoesPage(){
  const nav=useNavigate()
  const {user}=useAuth()||{}
  const [d,setD]=useState({status:null,bancos:[],google:null,me:null,mfa:null,hotmart:null})
  const [erro,setErro]=useState('')
  const [teste,setTeste]=useState('')
  const [loading,setLoading]=useState(false)

  async function load(){
    try{
      setLoading(true)
      setErro('')
      const [status,bancos,google,me,mfa,hotmart]=await Promise.all([
        statusConfiguracaoCrm(),
        listarBancosFinanceiro().catch(()=>({bancos:[]})),
        statusGoogleAgenda().catch(()=>null),
        meCrm().catch(()=>null),
        statusMfaCrm().catch(()=>null),
        apiFetch('/integracoes/hotmart/status').catch(()=>null)
      ])
      setD({status,bancos:bancos.bancos||bancos.itens||[],google,me,mfa,hotmart})
    }catch(e){
      setErro(e.message)
    }finally{
      setLoading(false)
    }
  }

  async function testar(){
    try{
      setTeste('Testando conexões...')
      await load()
      setTeste('API, sessão e integrações consultadas com sucesso.')
    }catch{
      setTeste('Foi encontrada uma inconsistência. Consulte o aviso acima.')
    }
  }

  async function alternarMfa(){
    if (!d.mfa?.elegivel) return
    const novoEstado=!d.mfa.ativo
    const confirmado=window.confirm(
      novoEstado
        ? 'Deseja ativar a autenticação em dois fatores por código enviado ao e-mail?'
        : 'Deseja desativar a autenticação em dois fatores? O próximo login não exigirá o código de segurança.'
    )
    if(!confirmado) return

    try{
      setLoading(true)
      setErro('')
      setTeste('')
      await alterarMfaCrm(novoEstado)
      const mfa=await statusMfaCrm()
      setD(prev=>({...prev,mfa}))
      setTeste(`Autenticação em dois fatores ${novoEstado?'ativada':'desativada'} com sucesso.`)
    }catch(e){
      setErro(e.message)
    }finally{
      setLoading(false)
    }
  }

  useEffect(()=>{load()},[])

  const modulos=d.status?.modulos||{}
  const usuario=d.me?.usuario||d.me?.user||{}
  const googleOk=d.google?.conectado===true||d.google?.ok===true
  const apiOk=String(d.status?.status||'ONLINE').toUpperCase()!=='OFFLINE'

  return (
    <div className="settings-page-v3">
      <div className="settings-hero-v3">
        <div>
          <span className="eyebrow pink">CONFIGURAÇÕES</span>
          <h1>Central de Configurações</h1>
          <p>Gerencie sistema, identidade, segurança, integrações e recursos administrativos do AVANTE CX.</p>
        </div>
        <button className="btn-secondary settings-refresh" onClick={load} disabled={loading}>
          <RefreshCw size={16} className={loading?'spin':''}/>
          {loading?'Atualizando...':'Atualizar'}
        </button>
      </div>

      {erro&&<div className="error-box">{erro}</div>}

      <div className="settings-summary-grid">
        <article className="settings-summary-card">
          <span className="settings-summary-icon pink"><Server size={19}/></span>
          <div><small>API</small><strong>{apiOk?'Online':'Verificar'}</strong></div>
          <span className={apiOk?'settings-status-badge ok':'settings-status-badge warn'}>{apiOk?'Operacional':'Atenção'}</span>
        </article>

        <article className="settings-summary-card">
          <span className="settings-summary-icon purple"><CalendarCheck2 size={19}/></span>
          <div><small>Google Agenda</small><strong>{googleOk?'Conectada':'Verificar'}</strong></div>
          <span className={googleOk?'settings-status-badge ok':'settings-status-badge warn'}>{googleOk?'Sincronizada':'Pendente'}</span>
        </article>

        <article className="settings-summary-card">
          <span className="settings-summary-icon dark"><LockKeyhole size={19}/></span>
          <div><small>Segurança</small><strong>{d.mfa?.ativo?'2FA Ativa':'2FA Inativa'}</strong></div>
          <span className={d.mfa?.ativo?'settings-status-badge ok':'settings-status-badge neutral'}>{d.mfa?.ativo?'Protegida':'Opcional'}</span>
        </article>
      </div>

      <div className="settings-grid-v3">
        <article className="panel settings-card-v3">
          <div className="settings-card-heading">
            <span className="settings-icon-box"><Server size={20}/></span>
            <div><span className="eyebrow pink">SISTEMA</span><h2>Informações gerais</h2></div>
          </div>
          <div className="settings-info-grid">
            <InfoItem label="Projeto" value="AVANTE"/>
            <InfoItem label="Sistema" value="AVANTE CX"/>
            <InfoItem label="Versão" value="3.0" accent/>
            <InfoItem label="API" value={d.status?.status||'ONLINE'} accent/>
          </div>
        </article>

        <article className="panel settings-card-v3">
          <div className="settings-card-heading">
            <span className="settings-icon-box"><UserRound size={20}/></span>
            <div><span className="eyebrow pink">USUÁRIO CONECTADO</span><h2>Conta e perfil</h2></div>
          </div>

          <div className="connected-user-v3">
            <Avatar name={usuario.nome||usuario.NOME||'Usuário AVANTE CX'} src={getPhotoSource(usuario)} size="lg"/>
            <div className="connected-user-copy">
              <strong>{usuario.nome||usuario.NOME||'Usuário AVANTE CX'}</strong>
              <span>{usuario.email||usuario.EMAIL||'Sessão autenticada'}</span>
              <small>{usuario.login||usuario.LOGIN||'Usuário conectado'}</small>
            </div>
            <span className="settings-profile-badge">{usuario.perfil||usuario.PERFIL||'Perfil ativo'}</span>
          </div>
        </article>

        <article className="panel settings-card-v3">
          <div className="settings-card-heading">
            <span className="settings-icon-box"><Palette size={20}/></span>
            <div><span className="eyebrow pink">IDENTIDADE VISUAL</span><h2>Marca AVANTE CX</h2></div>
          </div>
          <div className="identity-preview-v3"><BrandLogo inverse={false}/></div>
          <p className="muted settings-card-copy">Identidade oficial aplicada ao ecossistema AVANTE CX e às telas administrativas.</p>
          <h3>Aparência da Central de Notificações</h3><ConnectThemeSelector userId={user?.id}/>
        </article>

        <article className="panel settings-card-v3">
          <div className="settings-card-heading">
            <span className="settings-icon-box"><CalendarCheck2 size={20}/></span>
            <div><span className="eyebrow pink">GOOGLE AGENDA</span><h2>Reuniões e sessões</h2></div>
          </div>

          <div className="integration-card-v3">
            <span className={googleOk?'integration-dot ok':'integration-dot warn'} />
            <div>
              <strong>{googleOk?'Conectado':'Verificar conexão'}</strong>
              <span>Calendário sincronizado com a Agenda AVANTE CX.</span>
            </div>
          </div>

          <button className="btn-secondary full settings-card-action" onClick={()=>nav('/agenda')}>
            Abrir Google Agenda no sistema
          </button>
        </article>

        <article className="panel settings-card-v3">
          <div className="settings-card-heading">
            <span className="settings-icon-box"><Activity size={20}/></span>
            <div><span className="eyebrow pink">HOTMART</span><h2>Vendas e clientes</h2></div>
          </div>
          <div className="integration-card-v3">
            <span className={d.hotmart?.conectado?'integration-dot ok':'integration-dot warn'} />
            <div>
              <strong>{d.hotmart?.conectado?'Conectada':'Aguardando credenciais'}</strong>
              <span>{d.hotmart?.conectado?'Webhook e API preparados para sincronização.':'Cadastre as credenciais Developers e o Hottok para ativar.'}</span>
            </div>
          </div>
          <div className="settings-info-grid" style={{marginTop:14}}>
            <InfoItem label="Eventos recebidos" value={String(d.hotmart?.eventos||0)}/>
            <InfoItem label="Vendas registradas" value={String(d.hotmart?.vendas||0)}/>
            <InfoItem label="Compras aprovadas" value={String(d.hotmart?.aprovadas||0)}/>
          </div>
          <div style={{display:'grid',gap:8,marginTop:14}}>
            <button className="btn-secondary full settings-card-action" onClick={async()=>{
              try{
                setTeste('Testando conexão com a Hotmart...')
                const r=await apiFetch('/integracoes/hotmart/testar',{method:'POST'})
                setTeste('Hotmart conectada. Token válido por '+String(r.expires_in||'—')+' segundos.')
                await load()
              }catch(e){setTeste(e.message)}
            }}>Testar conexão Hotmart</button>
            {d.hotmart?.webhook_url&&<button className="btn-secondary full settings-card-action" onClick={()=>navigator.clipboard.writeText(d.hotmart.webhook_url).then(()=>setTeste('URL do Webhook Hotmart copiada.')).catch(()=>setTeste('Não foi possível copiar a URL.'))}>Copiar URL do Webhook</button>}
          </div>
        </article>
      </div>

      <article className="panel settings-wide-card">
        <div className="settings-wide-header">
          <div className="settings-card-heading compact">
            <span className="settings-icon-box"><ShieldCheck size={20}/></span>
            <div><span className="eyebrow pink">SEGURANÇA</span><h2>Autenticação em dois fatores</h2></div>
          </div>
          <span className={d.mfa?.ativo?'settings-status-badge ok':'settings-status-badge neutral'}>
            {d.mfa?.ativo?'ATIVADA':'DESATIVADA'}
          </span>
        </div>

        <div className="settings-security-grid">
          <InfoItem label="Status" value={d.mfa?.ativo?'Ativada':'Desativada'}/>
          <InfoItem label="Método" value={d.mfa?.metodo==='EMAIL_OTP'?'Código por e-mail':'Não configurado'}/>
        </div>

        <p className="muted settings-card-copy">
          {d.mfa?.elegivel
            ? (d.mfa?.ativo
              ? 'Ao entrar no AVANTE CX, além da senha será solicitado um código de segurança enviado ao seu e-mail.'
              : 'A autenticação em dois fatores está desativada para a sua conta.')
            : 'Este recurso não está disponível para o seu perfil.'}
        </p>

        {d.mfa?.elegivel&&(
          <button className={d.mfa?.ativo?'btn-secondary':'btn-primary'} onClick={alternarMfa} disabled={loading}>
            <ShieldCheck size={15}/>
            {d.mfa?.ativo?'Desativar autenticação em 2 fatores':'Ativar autenticação em 2 fatores'}
          </button>
        )}
      </article>

      <article className="panel settings-wide-card">
        <div className="settings-wide-header">
          <div className="settings-card-heading compact">
            <span className="settings-icon-box"><Wrench size={20}/></span>
            <div><span className="eyebrow pink">FERRAMENTAS ADMINISTRATIVAS</span><h2>Ações rápidas</h2></div>
          </div>
        </div>

        <div className="safe-actions-v3">
          <button className="settings-action-button" onClick={load}><RefreshCw size={17}/><span><b>Atualizar informações</b><small>Recarrega status e integrações</small></span></button>
          <button className="settings-action-button" onClick={()=>nav('/')}><Database size={17}/><span><b>Atualizar dashboard</b><small>Volta para a visão principal</small></span></button>
          <button className="settings-action-button" onClick={testar}><ShieldCheck size={17}/><span><b>Testar módulos</b><small>Valida conexões principais</small></span></button>
        </div>

        {teste&&<div className="success-note settings-success-note"><CheckCircle2 size={16}/>{teste}</div>}
      </article>

      <article className="panel settings-wide-card">
        <div className="settings-wide-header">
          <div className="settings-card-heading compact">
            <span className="settings-icon-box"><Activity size={20}/></span>
            <div><span className="eyebrow pink">STATUS DO SISTEMA</span><h2>Principais recursos</h2></div>
          </div>
        </div>

        <div className="module-status-grid-v3">
          {Object.entries(rotulos).map(([k,label])=>{
            const x=modulos[k]||d.status?.[k]||{}
            const ok=x.online!==false
            return (
              <div key={k} className={ok?'module-status-v3 ok':'module-status-v3 warn'}>
                <span className="status-dot"/>
                <div><b>{label}</b><small>{ok?'Online · integração preservada':'Verificar módulo'}</small></div>
                <span>{ok?'OK':'!'}</span>
              </div>
            )
          })}
        </div>
      </article>

      <article className="panel settings-wide-card">
        <div className="settings-wide-header">
          <div className="settings-card-heading compact">
            <span className="settings-icon-box"><Landmark size={20}/></span>
            <div><span className="eyebrow pink">CONTAS FINANCEIRAS</span><h2>Contas configuradas</h2></div>
          </div>
        </div>

        <div className="finance-accounts-v3">
          {d.bancos.map((x,i)=>(
            <div key={x.id||x.banco_id||i}>
              <div><strong>{x.nome||x.banco||x.descricao||'Conta financeira'}</strong><small>Conta cadastrada no financeiro</small></div>
              <span className={(x.ativo===false||String(x.status||'').toUpperCase()==='INATIVO')?'settings-status-badge neutral':'settings-status-badge ok'}>
                {x.status||((x.ativo===false)?'INATIVO':'ATIVO')}
              </span>
            </div>
          ))}
          {!d.bancos.length&&<p className="muted">Nenhuma conta financeira retornada pela API.</p>}
        </div>
      </article>
    </div>
  )
}
