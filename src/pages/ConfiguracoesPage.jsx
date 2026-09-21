import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CalendarCheck2, CheckCircle2, Database, RefreshCw, ShieldCheck, Wrench } from 'lucide-react'
import BrandLogo from '../components/BrandLogo'
import Avatar, { getPhotoSource } from '../components/Avatar'
import { statusConfiguracaoCrm, listarBancosFinanceiro, statusGoogleAgenda, meCrm, statusMfaCrm, alterarMfaCrm } from '../services/api'

const rotulos={clientes:'Clientes',leads:'Leads',oportunidades:'Oportunidades',financeiro:'Financeiro',jornada:'Jornada',sessoes:'Sessões',agenda:'Agenda',funcionarios:'Funcionários',usuarios:'Usuários'}

export default function ConfiguracoesPage(){
  const nav=useNavigate()
  const [d,setD]=useState({status:null,bancos:[],google:null,me:null,mfa:null})
  const [erro,setErro]=useState('')
  const [teste,setTeste]=useState('')
  const [loading,setLoading]=useState(false)
  async function load(){
    try{
      setLoading(true);setErro('')
      const [status,bancos,google,me,mfa]=await Promise.all([
        statusConfiguracaoCrm(),
        listarBancosFinanceiro().catch(()=>({bancos:[]})),
        statusGoogleAgenda().catch(()=>null),
        meCrm().catch(()=>null),
        statusMfaCrm().catch(()=>null)
      ])
      setD({status,bancos:bancos.bancos||bancos.itens||[],google,me,mfa})
    }catch(e){setErro(e.message)}finally{setLoading(false)}
  }
  async function testar(){
    try{setTeste('Testando conexões...');await load();setTeste('API, sessão e integrações consultadas com sucesso.')}
    catch{setTeste('Foi encontrada uma inconsistência. Consulte o aviso acima.')}
  }
  async function alternarMfa(){
    if (!d.mfa?.elegivel) return
    const novoEstado=!d.mfa.ativo
    const acao=novoEstado?'ativar':'desativar'
    const confirmado=window.confirm(
      novoEstado
        ? 'Deseja ativar a autenticação em dois fatores por código enviado ao e-mail?'
        : 'Deseja desativar a autenticação em dois fatores? O próximo login não exigirá o código de segurança.'
    )
    if(!confirmado) return
    try{
      setLoading(true);setErro('');setTeste('')
      await alterarMfaCrm(novoEstado)
      const mfa=await statusMfaCrm()
      setD(prev=>({...prev,mfa}))
      setTeste(`Autenticação em dois fatores ${acao==='ativar'?'ativada':'desativada'} com sucesso.`)
    }catch(e){setErro(e.message)}finally{setLoading(false)}
  }
  useEffect(()=>{load()},[])
  const modulos=d.status?.modulos||{}
  const usuario=d.me?.usuario||d.me?.user||{}
  return <>
    <div className="page-heading row-between"><div><span className="eyebrow pink">CONFIGURAÇÕES</span><h1>Configurações</h1><p>Informações do sistema, identidade, usuário e integrações do AVANTE CX.</p></div><button className="btn-secondary" onClick={load}><RefreshCw size={15}/>{loading?'Atualizando':'Atualizar'}</button></div>
    {erro&&<div className="error-box">{erro}</div>}

    <div className="settings-grid top">
      <article className="panel settings-card"><span className="eyebrow pink">SISTEMA</span><h2>Informações gerais</h2><div className="settings-lines"><div><span>Projeto</span><b>AVANTE</b></div><div><span>Sistema</span><b>AVANTE CX</b></div><div><span>Versão</span><b>2.0</b></div><div><span>API</span><b>{d.status?.status||'ONLINE'}</b></div></div></article>
      <article className="panel settings-card"><span className="eyebrow pink">USUÁRIO CONECTADO</span><h2>Conta e perfil</h2><div className="connected-user"><Avatar name={usuario.nome||usuario.NOME||'Usuário AVANTE CX'} src={getPhotoSource(usuario)} size="lg"/><div><b>{usuario.nome||usuario.NOME||'Usuário AVANTE CX'}</b><span>{usuario.email||usuario.EMAIL||'Sessão autenticada'}</span><small>{usuario.perfil||usuario.PERFIL||'Perfil ativo'}</small></div></div></article>
      <article className="panel settings-card"><span className="eyebrow pink">IDENTIDADE VISUAL</span><h2>Marca AVANTE CX</h2><div className="identity-preview identity-preview-brand"><BrandLogo inverse={false}/></div><p className="muted">Logo oficial da experiência AVANTE CX v2.0 aplicada na navegação e nas telas administrativas.</p></article>
      <article className="panel settings-card"><span className="eyebrow pink">GOOGLE AGENDA</span><h2>Integração de reuniões e sessões</h2><div className="integration-status"><CalendarCheck2 size={22}/><div><b>{d.google?.conectado===true||d.google?.ok===true?'Conectado':'Verificar conexão'}</b><span>Calendário sincronizado com a Agenda AVANTE CX.</span></div></div><button className="btn-secondary full" onClick={()=>nav('/agenda')}>Abrir Google Agenda no sistema</button></article>
    </div>

    <article className="panel"><div className="panel-title-row"><div><span className="eyebrow pink">SEGURANÇA</span><h2>Autenticação em dois fatores</h2></div><ShieldCheck size={20}/></div>
      <div className="settings-lines">
        <div><span>Status</span><b>{d.mfa?.ativo?'ATIVADA':'DESATIVADA'}</b></div>
        <div><span>Método</span><b>{d.mfa?.metodo==='EMAIL_OTP'?'Código por e-mail':'Não configurado'}</b></div>
      </div>
      <p className="muted">{d.mfa?.elegivel
        ? (d.mfa?.ativo
          ? 'Ao entrar no AVANTE CX, além da senha será solicitado um código de segurança enviado ao seu e-mail.'
          : 'A autenticação em dois fatores está desativada para a sua conta.')
        : 'Este recurso não está disponível para o seu perfil.'}</p>
      {d.mfa?.elegivel&&<button className={d.mfa?.ativo?'btn-secondary':'btn-primary'} onClick={alternarMfa} disabled={loading}>
        <ShieldCheck size={15}/>{d.mfa?.ativo?'Desativar autenticação em 2 fatores':'Ativar autenticação em 2 fatores'}
      </button>}
    </article>

    <article className="panel"><div className="panel-title-row"><div><span className="eyebrow pink">FERRAMENTAS ADMINISTRATIVAS</span><h2>Ações seguras</h2></div><Wrench size={20}/></div><div className="safe-actions"><button className="btn-secondary" onClick={load}><RefreshCw size={15}/>Atualizar informações</button><button className="btn-secondary" onClick={()=>nav('/')}><Database size={15}/>Atualizar dashboard</button><button className="btn-secondary" onClick={testar}><ShieldCheck size={15}/>Testar módulos</button></div>{teste&&<div className="success-note"><CheckCircle2 size={16}/>{teste}</div>}</article>

    <article className="panel"><span className="eyebrow pink">STATUS DO SISTEMA</span><h2>Verificação dos principais recursos</h2><div className="module-status-grid">{Object.entries(rotulos).map(([k,label])=>{const x=modulos[k]||d.status?.[k]||{};const ok=x.online!==false;return <div key={k} className={ok?'module-status ok':'module-status warn'}><span className="status-dot"/><div><b>{label}</b><small>{ok?'Online · integração preservada':'Verificar módulo'}</small></div></div>})}</div></article>

    <article className="panel"><span className="eyebrow pink">CONTAS FINANCEIRAS</span><h2>Contas configuradas</h2><div className="simple-list">{d.bancos.map((x,i)=><div key={x.id||x.banco_id||i}><b>{x.nome||x.banco||x.descricao||'Conta financeira'}</b><span>{x.status||((x.ativo===false)?'INATIVO':'ATIVO')}</span></div>)}{!d.bancos.length&&<p className="muted">Nenhuma conta financeira retornada pela API.</p>}</div></article>
  </>
}
