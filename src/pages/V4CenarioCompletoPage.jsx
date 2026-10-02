import { useState } from 'react'
import { CheckCircle2, Circle, LoaderCircle, Play, ShieldCheck } from 'lucide-react'
import { criarCliente, criarMetaJornada, criarAtividadeJornada, criarSessaoJornada, criarContaReceber, criarNotificacaoPlatform } from '../services/api'

const iso=()=>new Date().toISOString().slice(0,10)
const plus=n=>{const d=new Date();d.setDate(d.getDate()+n);return d.toISOString().slice(0,10)}

export default function V4CenarioCompletoPage(){
  const [steps,setSteps]=useState([])
  const [running,setRunning]=useState(false)
  const [erro,setErro]=useState('')
  const [clienteId,setClienteId]=useState('')
  const lab=String(import.meta.env.VITE_AVANTE_LAB_MODE||'').toLowerCase()==='true'
  function mark(id,ok=true,msg=''){setSteps(v=>[...v.filter(x=>x.id!==id),{id,ok,msg}])}
  async function run(){
    if(!lab||running)return
    setRunning(true);setErro('');setSteps([]);setClienteId('')
    try{
      mark('cliente',false,'Criando cliente fictício...')
      const r=await criarCliente({
        nome_completo:'LAB · Empresa Ciclo Completo',
        empresa:'Empresa Ciclo Completo',
        nome_fantasia:'Empresa Ciclo Completo',
        segmento:'Serviços',
        cidade:'Ribeira do Pombal',
        estado:'BA',
        origem_lead:'V4_END_TO_END',
        data_entrada:iso(),
        produto_servico:'Mentoria Estratégica · Cenário V4',
        valor_contrato:5000,
        forma_pagamento:'TESTE',
        status_comercial:'CLIENTE',
        status_cliente:'ATIVO',
        etapa_jornada:'Onboarding',
        mentor_consultor:'Equipe AVANTE · LAB',
        objetivo_principal:'Validar o fluxo completo da V4',
        meta_principal:'Percorrer cliente, jornada, financeiro e notificação',
        data_inicio:iso(),
        data_previsao_conclusao:plus(90),
        ativo:true,
        observacoes:'CENÁRIO FICTÍCIO END-TO-END · AVANTE CX V4 LAB'
      })
      const c=r?.cliente||r?.dados||r
      const id=c?.id??c?.cliente_id??c?.id_cliente
      if(!id)throw new Error('Cliente criado sem identificador.')
      setClienteId(id);mark('cliente',true,'Cliente fictício criado.')

      mark('meta',false,'Criando meta...')
      await criarMetaJornada({ID_CLIENTE:id,TITULO:'Atingir 100% do plano de ação',CATEGORIA:'V4 LAB',DESCRICAO:'Meta fictícia de homologação completa.',VALOR_INICIAL:0,VALOR_ATUAL:20,VALOR_META:100,DATA_PREVISTA:plus(30),STATUS:'EM ANDAMENTO',OBSERVACOES:'Cenário end-to-end'})
      mark('meta',true,'Meta vinculada.')

      mark('atividade',false,'Criando atividade...')
      await criarAtividadeJornada({ID_CLIENTE:id,TITULO:'Executar primeira ação estratégica',CATEGORIA:'V4 LAB',DESCRICAO:'Atividade fictícia do cenário completo.',PRAZO:plus(7),PRIORIDADE:'ALTA',STATUS:'PENDENTE',RESPONSAVEL:'Equipe AVANTE · LAB'})
      mark('atividade',true,'Atividade criada.')

      mark('sessao',false,'Agendando sessão...')
      await criarSessaoJornada({ID_CLIENTE:id,DATA:plus(5),HORA_INICIO:'14:00',HORA_FIM:'15:00',TIPO_SESSAO:'Sessão de Homologação',MENTOR_CONSULTOR:'Equipe AVANTE · LAB',PAUTA:'Validar jornada completa',STATUS:'AGENDADA',OBSERVACOES:'Sessão fictícia'})
      mark('sessao',true,'Sessão agendada.')

      mark('financeiro',false,'Criando lançamento financeiro fictício...')
      await criarContaReceber({
        cliente_id:id,id_cliente:id,cliente_nome:'LAB · Empresa Ciclo Completo',
        descricao:'Parcela fictícia · Cenário End-to-End V4',
        data_emissao:iso(),data_vencimento:plus(15),valor:5000,
        categoria:'V4 LAB',status:'PENDENTE',multa_percentual:2,juros_mensal_percentual:1
      })
      mark('financeiro',true,'Conta a receber fictícia criada.')

      mark('notificacao',false,'Gerando notificação...')
      await criarNotificacaoPlatform({
        audience:'internal',category:'v4-e2e',severity:'info',
        title:'Cenário completo V4 concluído',
        body:'Cliente, jornada, sessão, atividade e financeiro fictícios foram criados no banco isolado.',
        link:'/workspace-cliente'
      })
      mark('notificacao',true,'Notificação interna criada.')
    }catch(e){setErro(e?.message||'Falha no cenário completo.')}finally{setRunning(false)}
  }
  const defs=[
    ['cliente','Cliente'],['meta','Meta'],['atividade','Atividade'],['sessao','Sessão'],['financeiro','Financeiro'],['notificacao','Notificação']
  ]
  return <div className="v4-e2e-page">
    <section className="v4-e2e-hero">
      <div><span>ETAPA 9 · HOMOLOGAÇÃO END-TO-END</span><h1>Cenário operacional completo</h1><p>Simula um fluxo real usando somente dados fictícios: cliente → jornada → meta → atividade → sessão → financeiro → notificação.</p></div>
      <div><ShieldCheck size={24}/><strong>LAB ISOLADO</strong><small>Nenhuma integração externa real</small></div>
    </section>
    <section className="panel v4-e2e-action">
      <div><span className="eyebrow pink">CENÁRIO CONTROLADO</span><h2>Executar ciclo completo</h2><p>O teste grava somente no PostgreSQL V4. Pode ser repetido para validar regressões futuras.</p></div>
      <button onClick={run} disabled={!lab||running}>{running?<LoaderCircle size={17}/>:<Play size={17}/>} {running?'Executando...':'Executar cenário'}</button>
    </section>
    {erro&&<div className="error-box">{erro}</div>}
    <section className="v4-e2e-steps">
      {defs.map(([id,label])=>{const r=steps.find(x=>x.id===id);return <article key={id} className={r?.ok?'ok':r?'running':'pending'}>
        <span>{r?.ok?<CheckCircle2 size={18}/>:<Circle size={18}/>}</span><div><strong>{label}</strong><small>{r?.msg||'Aguardando execução'}</small></div>
      </article>})}
    </section>
    {clienteId&&<div className="v4-e2e-result"><strong>Cenário criado com sucesso.</strong><span>ID do cliente de teste: {clienteId}</span></div>}
  </div>
}
