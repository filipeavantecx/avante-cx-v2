import { useEffect, useMemo, useState } from 'react'
import { ClipboardList, Target, Activity, Plus, Pencil, Trash2, RefreshCw, Users, UserRound, BarChart3, MessageSquareText } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import {
  equipeUsuarios,equipeAtividades,equipeResumo,equipeCriar,equipeAtualizar,equipeExcluir,
  equipeQuestionario,equipeMeuPerfil,equipePerfilSalvar,equipePerfilGeral,equipeFeedbacks,equipeCriarFeedback
} from '../services/equipe'
import './EquipePage.css'

const tipos = { TAREFA:'Tarefa', META:'Meta', ATIVIDADE:'Atividade' }
const estados = { PENDENTE:'Pendente', EM_ANDAMENTO:'Em andamento', CONCLUIDA:'Concluída', CANCELADA:'Cancelada' }
const niveis = { BAIXA:'Baixa', MEDIA:'Média', ALTA:'Alta', URGENTE:'Urgente' }
const dimensoes = { EXECUTOR:'Executor', COMUNICADOR:'Comunicador', ORGANIZADOR:'Organizador', COLABORADOR:'Colaborador' }
const feedbackTipos = { RECONHECIMENTO:'Reconhecimento', ORIENTACAO:'Orientação', DESENVOLVIMENTO:'Desenvolvimento' }
const feedbackInicial = {colaboradorId:'',tipo:'RECONHECIMENTO',mensagem:''}
const formInicial = {titulo:'',descricao:'',tipo:'TAREFA',status:'PENDENTE',prioridade:'MEDIA',percentual:0,responsavelId:'',prazo:''}
function dia(v){if(!v)return 'Sem prazo';return new Date(String(v).slice(0,10)+'T12:00:00').toLocaleDateString('pt-BR')}
function Barrinha({valor}){return <div className="eq-bar" aria-label={valor==null?'Sem dados':valor+'%'}><i style={{width:(valor??0)+'%'}}/></div>}
function GraficoPerfil({scores,compacto=false}){
  return <div className={compacto?'eq-perfil-barras compact':'eq-perfil-barras'}>
    {Object.entries(dimensoes).map(([key,nome])=><div className="eq-perfil-linha" key={key}>
      <div><span>{nome}</span><b>{scores?.[key]==null?'—':scores[key]+'%'}</b></div>
      <Barrinha valor={scores?.[key]}/>
    </div>)}
  </div>
}
export default function EquipePage(){
  const {user}=useAuth()
  const gestor=['ADMINISTRADOR','GESTOR'].includes(String(user?.perfil||'').toUpperCase())
  const [aba,setAba]=useState('atividades')
  const [atividades,setAtividades]=useState([])
  const [usuarios,setUsuarios]=useState([])
  const [resumo,setResumo]=useState({})
  const [questionario,setQuestionario]=useState(null)
  const [meu,setMeu]=useState(null)
  const [geral,setGeral]=useState(null)
  const [respostas,setRespostas]=useState({})
  const [consentimento,setConsentimento]=useState(false)
  const [modal,setModal]=useState(null)
  const [form,setForm]=useState(formInicial)
  const [filtro,setFiltro]=useState('TODOS')
  const [feedbackForm,setFeedbackForm]=useState(feedbackInicial)
  const [feedbackSelecionado,setFeedbackSelecionado]=useState('')
  const [feedbacks,setFeedbacks]=useState([])
  const [feedbackCarregando,setFeedbackCarregando]=useState(false)
  const [ocupado,setOcupado]=useState(false)
  const [erro,setErro]=useState('')
  const [sucesso,setSucesso]=useState('')

  async function carregar(){
    setOcupado(true);setErro('')
    const [a,u,r,q,m,g]=await Promise.allSettled([
      equipeAtividades(),equipeUsuarios(),equipeResumo(),equipeQuestionario(),equipeMeuPerfil(),
      gestor?equipePerfilGeral():Promise.resolve(null)
    ])
    const falhas=[a,u,r,q,m,g].filter(x=>x.status==='rejected')
    if(falhas.length)setErro(falhas[0].reason?.message||'Não foi possível carregar todos os dados.')
    if(a.status==='fulfilled')setAtividades(a.value.atividades||[])
    if(u.status==='fulfilled')setUsuarios(u.value.usuarios||[])
    if(r.status==='fulfilled')setResumo(r.value.resumo||{})
    if(q.status==='fulfilled')setQuestionario(q.value)
    if(m.status==='fulfilled')setMeu(m.value.resultado)
    if(g.status==='fulfilled')setGeral(g.value)
    setOcupado(false)
  }
  useEffect(()=>{carregar()},[])

  useEffect(()=>{
    if(filtro!=='FEEDBACK')return
    if(gestor && !feedbackSelecionado){setFeedbacks([]);return}
    let ativo=true
    setFeedbackCarregando(true)
    equipeFeedbacks(gestor?feedbackSelecionado:null)
      .then(r=>{if(ativo)setFeedbacks(r.feedbacks||[])})
      .catch(e=>{if(ativo)setErro(e.message)})
      .finally(()=>{if(ativo)setFeedbackCarregando(false)})
    return()=>{ativo=false}
  },[filtro,feedbackSelecionado,gestor])
  async function enviarFeedback(e){
    e.preventDefault()
    if(!gestor)return
    setOcupado(true);setErro('');setSucesso('')
    try {
      await equipeCriarFeedback(feedbackForm)
      setFeedbackSelecionado(feedbackForm.colaboradorId)
      const r=await equipeFeedbacks(feedbackForm.colaboradorId)
      setFeedbacks(r.feedbacks||[])
      setFeedbackForm(p=>({...p,mensagem:''}))
      setSucesso('Feedback individual registrado com sucesso.')
    }catch(e){setErro(e.message)}finally{setOcupado(false)}
  }
  const filtradas=useMemo(()=>atividades.filter(a=>filtro==='TODOS'||a.tipo===filtro),[atividades,filtro])
  function abrir(a){setForm(a?{
    titulo:a.titulo,descricao:a.descricao||'',tipo:a.tipo,status:a.status,prioridade:a.prioridade,
    percentual:a.percentual,responsavelId:a.responsavel_id||'',prazo:a.prazo?String(a.prazo).slice(0,10):''
  }:{...formInicial});setModal(a||{novo:true});setErro('')}
  async function salvar(e){
    e.preventDefault();setOcupado(true);setErro('');setSucesso('')
    try{
      if(modal?.novo)await equipeCriar(form)
      else await equipeAtualizar(modal.id,form)
      setModal(null);setSucesso('Registro salvo com sucesso.');await carregar()
    }catch(e){setErro(e.message)}finally{setOcupado(false)}
  }
  async function excluir(a){
    if(!window.confirm('Excluir definitivamente "'+a.titulo+'"?'))return
    setOcupado(true);setErro('')
    try{await equipeExcluir(a.id);setSucesso('Registro excluído.');await carregar()}catch(e){setErro(e.message)}finally{setOcupado(false)}
  }
  async function responder(e){
    e.preventDefault();setErro('');setSucesso('')
    if(!consentimento)return setErro('Confirme seu consentimento para enviar o questionário.')
    setOcupado(true)
    try{
      await equipePerfilSalvar({respostas:Object.fromEntries(Object.entries(respostas).map(([k,v])=>[k,Number(v)])),consentimento:true})
      setSucesso('Respostas registradas. Seu dashboard individual foi atualizado.')
      setRespostas({});setConsentimento(false);await carregar()
    }catch(e){setErro(e.message)}finally{setOcupado(false)}
  }
  const podeEditar=a=>gestor||[a.criado_por,a.responsavel_id].includes(String(user?.id||''))
  return <div className="eq-page">
    <div className="eq-top"><div><span className="eyebrow pink">AVANTE CX · GESTÃO INTERNA</span><h1>Espaço da Equipe</h1><p>Organize suas atividades, acompanhe metas e conheça seu perfil profissional.</p></div><button className="eq-light-btn" disabled={ocupado} onClick={carregar}><RefreshCw size={16}/> Atualizar</button></div>
    {erro&&<div className="eq-alert danger">{erro}</div>}
    {sucesso&&<div className="eq-alert success">{sucesso}</div>}
    <div className="eq-tabs" role="tablist">
      <button className={aba==='atividades'?'active':''} onClick={()=>setAba('atividades')}><ClipboardList size={17}/> Tarefas e metas</button>
      <button className={aba==='perfil'?'active':''} onClick={()=>setAba('perfil')}><UserRound size={17}/> Meu perfil</button>
      {gestor&&<button className={aba==='geral'?'active':''} onClick={()=>setAba('geral')}><BarChart3 size={17}/> Dashboard da equipe</button>}
    </div>
    {aba==='atividades'&&<>
      <div className="eq-stats">
        <article><ClipboardList size={18}/><span>Total</span><strong>{resumo.total??0}</strong></article>
        <article><Target size={18}/><span>Concluídas</span><strong>{resumo.concluidas??0}</strong></article>
        <article><Activity size={18}/><span>Em andamento</span><strong>{resumo.andamento??0}</strong></article>
        <article><span>Progresso médio</span><strong>{resumo.progresso_medio==null?'—':resumo.progresso_medio+'%'}</strong><Barrinha valor={Number(resumo.progresso_medio)||0}/></article>
      </div>
      <div className="eq-section-title"><div><span>ACOMPANHAMENTO</span><h2>Atividades da equipe</h2><p>{gestor?'Visualize e administre tarefas, metas e entregas de toda a equipe.':'Visualize e gerencie somente suas próprias tarefas, metas e entregas.'}</p></div><button className="eq-primary" onClick={()=>abrir(null)}><Plus size={17}/> Nova atividade</button></div>
      <div className="eq-filters">{[['TODOS','Todos'],...Object.entries(tipos),['FEEDBACK','Feedback da gestão']].map(([v,l])=><button key={v} className={filtro===v?'active':''} onClick={()=>{setFiltro(v);setErro('')}}>{l}</button>)}</div>
      {filtro==='FEEDBACK'&&<div className="eq-feedback-area">
        {gestor&&<section className="eq-card"><span className="eyebrow pink">GESTÃO DE PESSOAS</span><h2>Registrar feedback individual</h2>
          <p>O registro será exibido apenas para a gestão e para o colaborador selecionado.</p>
          <form className="eq-feedback-form" onSubmit={enviarFeedback}>
            <label>Colaborador
              <select required value={feedbackForm.colaboradorId} onChange={e=>setFeedbackForm(p=>({...p,colaboradorId:e.target.value}))}>
                <option value="">Selecione um colaborador</option>
                {usuarios.map(u=><option key={u.id} value={u.id}>{u.nome}</option>)}
              </select>
            </label>
            <label>Tipo de feedback
              <select value={feedbackForm.tipo} onChange={e=>setFeedbackForm(p=>({...p,tipo:e.target.value}))}>
                {Object.entries(feedbackTipos).map(([v,l])=><option key={v} value={v}>{l}</option>)}
              </select>
            </label>
            <label className="wide">Feedback da gestão
              <textarea required minLength={10} maxLength={4000} rows={5} placeholder="Descreva pontos positivos, orientações ou oportunidades de desenvolvimento..." value={feedbackForm.mensagem} onChange={e=>setFeedbackForm(p=>({...p,mensagem:e.target.value}))}/>
              <small>Entre 10 e 4.000 caracteres. Use uma linguagem profissional e objetiva.</small>
            </label>
            <button type="submit" disabled={ocupado||!feedbackForm.colaboradorId||feedbackForm.mensagem.trim().length<10} className="eq-primary">Registrar feedback</button>
          </form>
        </section>}
        <section className="eq-card">
          <span className="eyebrow pink">ACOMPANHAMENTO</span>
          <h2>{gestor?'Histórico por colaborador':'Meus feedbacks'}</h2>
          {gestor&&<label className="eq-feedback-select">Selecionar colaborador para consultar o histórico
            <select value={feedbackSelecionado} onChange={e=>setFeedbackSelecionado(e.target.value)}>
              <option value="">Selecione um colaborador</option>
              {usuarios.map(u=><option key={u.id} value={u.id}>{u.nome}</option>)}
            </select>
          </label>}
          {feedbackCarregando?<div className="eq-empty">Carregando feedbacks...</div>
          :gestor&&!feedbackSelecionado?<div className="eq-empty">Selecione um colaborador para visualizar seu histórico.</div>
          :feedbacks.length? <div className="eq-feedback-list">{feedbacks.map(f=><article key={f.id}>
            <div><strong>{feedbackTipos[f.tipo]||f.tipo}</strong><span>{new Date(f.criado_em).toLocaleString('pt-BR')}</span></div>
            <p>{f.mensagem}</p><small>Registrado por: {f.gestor_nome}</small>
          </article>)}</div>
          :<div className="eq-empty">Nenhum feedback registrado para este colaborador.</div>}
        </section>
      </div>}
      {filtro!=='FEEDBACK'&&
      <div className="eq-list">
        {filtradas.map(a=><article className="eq-item" key={a.id}>
          <div className="eq-item-main">
            <div className="eq-item-top"><span className={'eq-type '+a.tipo.toLowerCase()}>{tipos[a.tipo]}</span><span className={'eq-status '+a.status.toLowerCase()}>{estados[a.status]}</span><span className={'eq-priority '+a.prioridade.toLowerCase()}>{niveis[a.prioridade]}</span></div>
            <h3>{a.titulo}</h3>{a.descricao&&<p>{a.descricao}</p>}
            <small>{gestor?'Responsável: '+a.responsavel_nome+' · Criado por '+a.criador_nome+' · ':''}Prazo: {dia(a.prazo)}</small>
          </div>
          <div className="eq-item-side"><strong>{a.percentual}%</strong><Barrinha valor={a.percentual}/>{podeEditar(a)&&<div className="eq-item-actions"><button onClick={()=>abrir(a)} aria-label={'Editar '+a.titulo}><Pencil size={15}/></button><button onClick={()=>excluir(a)} aria-label={'Excluir '+a.titulo}><Trash2 size={15}/></button></div>}</div>
        </article>)}
        {!filtradas.length&&<div className="eq-empty">Nenhum registro encontrado. Use “Nova atividade” para começar.</div>}
      </div>}
    </>}
    {aba==='perfil'&&<div className="eq-profile-grid">
      <section className="eq-card"><span className="eyebrow pink">PERFIL COMPORTAMENTAL</span><h2>Meu dashboard</h2><p>Veja suas preferências de trabalho a partir das suas próprias respostas.</p>{meu?<><GraficoPerfil scores={meu.pontuacoes}/><small className="eq-caption">Respondido em {new Date(meu.respondido_em).toLocaleDateString('pt-BR')}. Você pode responder novamente para atualizar o resultado.</small></>:<div className="eq-empty">Você ainda não respondeu ao questionário.</div>}</section>
      <section className="eq-card"><span className="eyebrow pink">AUTOAVALIAÇÃO</span><h2>Questionário interno</h2><p>{questionario?.descricao||'Carregando questionário...'}</p><form onSubmit={responder}>{questionario?.perguntas?.map(q=><fieldset key={q.id} className="eq-question"><legend><b>{q.id}.</b> {q.texto}</legend><div className="eq-scale">{[1,2,3,4,5].map(n=><label key={n} className={respostas[q.id]===n?'selected':''}><input type="radio" name={'q'+q.id} value={n} checked={respostas[q.id]===n} onChange={()=>setRespostas(prev=>({...prev,[q.id]:n}))}/>{n}</label>)}</div></fieldset>)}<p className="eq-caption">1 = Discordo totalmente · 5 = Concordo totalmente. O resultado é descritivo, não diagnóstico e não deve ser utilizado isoladamente em decisões de RH.</p><label className="eq-consent"><input type="checkbox" checked={consentimento} onChange={e=>setConsentimento(e.target.checked)}/> Concordo em compartilhar meus resultados individuais com a gestão e em compor o dashboard agregado da equipe.</label><button type="submit" className="eq-primary" disabled={ocupado||!consentimento||Object.keys(respostas).length!==12}>Enviar respostas</button></form></section>
    </div>}
    {aba==='geral'&&gestor&&<><div className="eq-section-title"><div><span>GESTÃO DE PESSOAS</span><h2>Perfil da equipe</h2><p>Médias dos colaboradores que aceitaram compartilhar seus resultados.</p></div><span className="eq-count"><Users size={16}/> {geral?.respondentes??0} respondente(s)</span></div><div className="eq-profile-grid"><section className="eq-card"><h3>Média geral da equipe</h3>{geral?.respondentes?<GraficoPerfil scores={geral.medias}/>:<div className="eq-empty">Ainda não há respostas consentidas.</div>}</section><section className="eq-card"><h3>Dashboards individuais</h3>{geral?.individuais?.map(p=><div className="eq-person" key={p.usuario_id}><div><b>{p.nome}</b><small>Respondido em {new Date(p.respondido_em).toLocaleDateString('pt-BR')}</small></div><GraficoPerfil scores={p.pontuacoes} compacto/></div>)}{!geral?.individuais?.length&&<div className="eq-empty">Os resultados individuais aparecerão aqui após as respostas.</div>}</section></div></>}
    {modal&&<div className="eq-backdrop" onMouseDown={e=>e.target===e.currentTarget&&setModal(null)}><form className="eq-dialog" onSubmit={salvar}><div className="eq-dialog-head"><div><span className="eyebrow pink">EQUIPE AVANTE</span><h2>{modal.novo?'Novo registro':'Editar registro'}</h2></div><button type="button" aria-label="Fechar" onClick={()=>setModal(null)}>×</button></div><div className="eq-form-grid"><label className="wide">Título<input required maxLength={180} value={form.titulo} onChange={e=>setForm({...form,titulo:e.target.value})}/></label><label>Tipo<select value={form.tipo} onChange={e=>setForm({...form,tipo:e.target.value})}>{Object.entries(tipos).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label><label>Responsável<select value={form.responsavelId} onChange={e=>setForm({...form,responsavelId:e.target.value})}><option value="">Não atribuído</option>{usuarios.map(u=><option key={u.id} value={u.id}>{u.nome}</option>)}</select></label><label>Prioridade<select value={form.prioridade} onChange={e=>setForm({...form,prioridade:e.target.value})}>{Object.entries(niveis).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label><label>Status<select value={form.status} onChange={e=>setForm({...form,status:e.target.value,percentual:e.target.value==='CONCLUIDA'?100:form.percentual})}>{Object.entries(estados).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label><label>Progresso (%)<input type="number" min="0" max="100" value={form.status==='CONCLUIDA'?100:form.percentual} disabled={form.status==='CONCLUIDA'} onChange={e=>setForm({...form,percentual:Number(e.target.value)})}/></label><label>Prazo<input type="date" value={form.prazo} onChange={e=>setForm({...form,prazo:e.target.value})}/></label><label className="wide">Descrição<textarea rows="4" maxLength={4000} value={form.descricao} onChange={e=>setForm({...form,descricao:e.target.value})}/></label></div><div className="eq-dialog-footer"><button type="button" className="eq-light-btn" onClick={()=>setModal(null)}>Cancelar</button><button disabled={ocupado} className="eq-primary" type="submit">{ocupado?'Salvando...':'Salvar registro'}</button></div></form></div>}
  </div>
}
