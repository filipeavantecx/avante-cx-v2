import { useMemo, useState } from 'react'
import { Beaker, BellRing, CheckCircle2, Database, FlaskConical, LoaderCircle, ShieldCheck, Sparkles, UsersRound } from 'lucide-react'
import { criarCliente, criarMetaJornada, criarAtividadeJornada, criarSessaoJornada, criarNotificacaoPlatform } from '../services/api'

const hoje=()=>new Date().toISOString().slice(0,10)
const addDias=n=>{const d=new Date();d.setDate(d.getDate()+n);return d.toISOString().slice(0,10)}

export default function V4DadosTestePage(){
  const labMode=String(import.meta.env.VITE_AVANTE_LAB_MODE||'').toLowerCase()==='true'
  const [running,setRunning]=useState(false)
  const [log,setLog]=useState([])
  const [feito,setFeito]=useState(false)
  const [erro,setErro]=useState('')

  const cenarios=useMemo(()=>[
    {nome:'LAB · Clínica Horizonte',empresa:'Clínica Horizonte',segmento:'Saúde',status:'ATIVO',etapa:'Execução',valor:4500},
    {nome:'LAB · Studio Aurora',empresa:'Studio Aurora',segmento:'Beleza',status:'ATIVO',etapa:'Planejamento',valor:2500},
    {nome:'LAB · Mercado Primavera',empresa:'Mercado Primavera',segmento:'Varejo',status:'INATIVO',etapa:'Acompanhamento',valor:3200}
  ],[])

  function push(msg){setLog(v=>[...v,msg])}

  async function criarCenario(){
    if(!labMode){setErro('Operação permitida somente no AVANTE CX 4.0 LAB.');return}
    if(running||feito)return
    setRunning(true);setErro('');setLog([])
    try{
      const criados=[]
      for(const [i,c] of cenarios.entries()){
        push('Criando '+c.nome+'...')
        const r=await criarCliente({
          nome_completo:c.nome,
          empresa:c.empresa,
          nome_fantasia:c.empresa,
          segmento:c.segmento,
          cidade:'Ribeira do Pombal',
          estado:'BA',
          origem_lead:'V4_LAB',
          data_entrada:hoje(),
          produto_servico:'Cenário demonstrativo V4',
          valor_contrato:c.valor,
          forma_pagamento:'TESTE',
          status_comercial:'CLIENTE',
          status_cliente:c.status,
          etapa_jornada:c.etapa,
          mentor_consultor:'Equipe AVANTE · LAB',
          objetivo_principal:'Validar experiência e fluxos da AVANTE CX 4.0',
          meta_principal:'Cenário fictício para homologação',
          data_inicio:hoje(),
          data_previsao_conclusao:addDias(90),
          ativo:c.status==='ATIVO',
          observacoes:'DADO FICTÍCIO · AVANTE CX V4 LAB · NÃO REPRESENTA CLIENTE REAL'
        })
        const cli=r?.cliente||r?.dados||r
        const id=cli?.id??cli?.cliente_id??cli?.id_cliente
        if(!id)throw new Error('Cliente de teste criado sem identificador retornado.')
        criados.push({id,nome:c.nome})
        push(c.nome+' criado.')
        await criarMetaJornada({
          ID_CLIENTE:id,TITULO:i===0?'Organizar indicadores da operação':'Validar plano de execução',
          CATEGORIA:'V4 LAB',DESCRICAO:'Meta fictícia criada automaticamente para homologação.',
          VALOR_INICIAL:0,VALOR_ATUAL:i===0?35:60,VALOR_META:100,
          DATA_PREVISTA:addDias(30+i*10),STATUS:'EM ANDAMENTO',OBSERVACOES:'Dado demonstrativo V4'
        }).catch(()=>null)
        await criarAtividadeJornada({
          ID_CLIENTE:id,TITULO:'Atividade demonstrativa da V4',CATEGORIA:'V4 LAB',
          DESCRICAO:'Validar navegação, status e experiência do Workspace do Cliente.',
          PRAZO:addDias(7+i),PRIORIDADE:i===0?'ALTA':'MEDIA',STATUS:'PENDENTE',RESPONSAVEL:'Equipe AVANTE · LAB'
        }).catch(()=>null)
        if(i===0){
          await criarSessaoJornada({
            ID_CLIENTE:id,DATA:addDias(5),HORA_INICIO:'14:00',HORA_FIM:'15:00',
            TIPO_SESSAO:'Homologação V4',MENTOR_CONSULTOR:'Equipe AVANTE · LAB',
            PAUTA:'Validar experiência integrada do cliente',RESUMO:'',STATUS:'AGENDADA',OBSERVACOES:'Sessão fictícia'
          }).catch(()=>null)
        }
      }
      await criarNotificacaoPlatform({
        audience:'internal',category:'v4-lab',severity:'info',
        title:'Cenário demonstrativo V4 criado',
        body:'Clientes, metas e atividades fictícias foram criados somente no banco isolado da V4.',
        link:'/workspace-cliente'
      }).catch(()=>null)
      await criarNotificacaoPlatform({
        audience:'role:administrador',category:'v4-lab',severity:'warning',
        title:'Lembrete de homologação',
        body:'Use apenas dados fictícios enquanto o ambiente estiver identificado como LAB.',
        link:'/homologacao-v4'
      }).catch(()=>null)
      push('Notificações de teste geradas.')
      push('Cenário concluído com sucesso.')
      setFeito(true)
    }catch(e){setErro(e?.message||'Falha ao criar cenário de teste.')}finally{setRunning(false)}
  }

  return <div className="v4-testdata-page">
    <section className="v4-testdata-hero">
      <div><span>V4 LAB · DADOS FICTÍCIOS</span><h1>Laboratório de Testes</h1><p>Crie um cenário demonstrativo completo para testar Dashboard, Workspace do Cliente, Jornada e Central de Notificações sem usar dados reais.</p></div>
      <div className="v4-testdata-lock"><ShieldCheck size={24}/><strong>Somente LAB</strong><small>Produção não é acessada</small></div>
    </section>

    <section className="v4-testdata-grid">
      <article><UsersRound size={20}/><div><span>Clientes fictícios</span><strong>3 cenários</strong><small>Saúde, beleza e varejo</small></div></article>
      <article><Database size={20}/><div><span>Jornada</span><strong>Metas + atividades</strong><small>Dados para testar o Workspace</small></div></article>
      <article><BellRing size={20}/><div><span>Notificações</span><strong>Feed de homologação</strong><small>Alertas internos da V4</small></div></article>
      <article><FlaskConical size={20}/><div><span>Integrações reais</span><strong>Bloqueadas</strong><small>Sem disparos externos</small></div></article>
    </section>

    <section className="panel v4-testdata-action">
      <div><span className="eyebrow pink">CENÁRIO DEMONSTRATIVO</span><h2>Popular a base isolada para homologação</h2><p>Todos os registros recebem identificação LAB e foram desenhados para serem reconhecidos como fictícios.</p></div>
      <button onClick={criarCenario} disabled={running||feito||!labMode}>
        {running?<LoaderCircle size={17}/>:feito?<CheckCircle2 size={17}/>:<Sparkles size={17}/>}
        {running?'Criando cenário...':feito?'Cenário criado':'Criar dados de teste'}
      </button>
    </section>

    {erro&&<div className="error-box">{erro}</div>}
    {!!log.length&&<section className="panel v4-testdata-log"><div className="panel-title-row"><div><span className="eyebrow pink">EXECUÇÃO</span><h2>Registro da preparação</h2></div><Beaker size={19}/></div>{log.map((x,i)=><div key={i}><CheckCircle2 size={14}/><span>{x}</span></div>)}</section>}
  </div>
}
