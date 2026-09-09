import { useEffect, useMemo, useState } from 'react'
import { listarProdutos, listarPlanos, listarMentores, criarProduto, atualizarProduto, alternarProduto, criarPlano, atualizarPlano, alternarPlano, criarMentor, atualizarMentor, alternarMentor } from '../services/api'

const novos={
 produto:{nome:'',tipo:'SERVICO',status:'ATIVO',categoria:'',subcategoria:'',codigo:'',sku:'',unidade:'UNIDADE',duracao:'',responsavel:'',mentor_id:'',publico_alvo:'',descricao:'',valor:'',frequencia:'',custo:'',margem:'',preco_venda:'',preco_promocional:'',margem_referencia:'',comissao_percentual:'',parcelamento_max:'',recorrente:'NAO',periodicidade:'',estoque_controla:'NAO',estoque_atual:'',estoque_minimo:'',fornecedor:'',formas_pagamento:'',link:'',observacoes:''},
 plano:{produto_id:'',nome:'',status:'ATIVO',duracao:'',valor:'',periodicidade:'',parcelamento_max:'',grupo:'',materiais:'',bonus:'',descricao:'',observacoes:''},
 mentor:{nome:'',status:'ATIVO',especialidade:'',email:'',telefone:'',valor_hora:'',comissao:'',comissao_percentual:'',meta:'',observacoes:''}
}
const money=v=>Number(v||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})

function Campo({label,children}){return <label>{label}{children}</label>}
function Input({obj,setObj,k,type='text'}){return <input type={type} value={obj[k]??''} onChange={e=>setObj({...obj,[k]:e.target.value})}/>}
function Textarea({obj,setObj,k}){return <textarea value={obj[k]??''} onChange={e=>setObj({...obj,[k]:e.target.value})}/>} 

export default function CatalogoPage(){
 const [aba,setAba]=useState('produtos'),[dados,setDados]=useState({produtos:[],planos:[],mentores:[]}),[q,setQ]=useState(''),[ed,setEd]=useState(null),[erro,setErro]=useState('')
 async function carregar(){try{setErro('');const [p,pl,m]=await Promise.all([listarProdutos(),listarPlanos(),listarMentores()]);setDados({produtos:p.produtos||[],planos:pl.planos||[],mentores:m.mentores||[]})}catch(e){setErro(e.message)}}
 useEffect(()=>{carregar()},[])
 const lista=useMemo(()=>dados[aba].filter(x=>JSON.stringify(x).toLowerCase().includes(q.toLowerCase())),[dados,aba,q])
 const tipo=aba==='produtos'?'produto':aba==='planos'?'plano':'mentor'
 async function salvar(){try{const v=ed.valor,id=v.produto_id||v.plano_id||v.mentor_id||v.id;if(tipo==='produto')id?await atualizarProduto(id,v):await criarProduto(v);if(tipo==='plano')id?await atualizarPlano(id,v):await criarPlano(v);if(tipo==='mentor')id?await atualizarMentor(id,v):await criarMentor(v);setEd(null);await carregar()}catch(e){setErro(e.message)}}
 async function toggle(x){try{const id=x.produto_id||x.plano_id||x.mentor_id||x.id;const ativo=String(x.status||'ATIVO').toUpperCase()!=='INATIVO'&&x.ativo!==false;if(tipo==='produto')await alternarProduto(id,!ativo);if(tipo==='plano')await alternarPlano(id,!ativo);if(tipo==='mentor')await alternarMentor(id,!ativo);await carregar()}catch(e){setErro(e.message)}}
 function abrirNovo(){setEd({valor:{...novos[tipo]}})}
 return <>
  <div className="page-heading row-between"><div><span className="eyebrow">CATÁLOGO V2.0</span><h1>Produtos / Serviços</h1><p>Campos de Produtos, Planos e Mentores preservados conforme a estrutura anterior.</p></div><button className="btn-primary" onClick={abrirNovo}>+ Novo {tipo}</button></div>
  {erro&&<div className="error-box">{erro}</div>}
  <article className="panel"><div className="tabs">{[['produtos','Produtos / Serviços'],['planos','Planos'],['mentores','Mentores']].map(([k,l])=><button className={aba===k?'active':''} onClick={()=>setAba(k)} key={k}>{l} ({dados[k].length})</button>)}</div><input className="search-input" placeholder="Buscar..." value={q} onChange={e=>setQ(e.target.value)}/><div className="data-table"><div className="table-row table-head"><span>Nome</span><span>Tipo / Especialidade</span><span>Valor</span><span>Status</span><span>Ações</span></div>{lista.map(x=><div className="table-row" key={x.produto_id||x.plano_id||x.mentor_id||x.id}><span><b>{x.nome}</b><small>{x.descricao||x.email||''}</small></span><span>{x.tipo||x.especialidade||x.periodicidade||'—'}</span><span>{money(x.preco_venda??x.valor??x.valor_hora)}</span><span><em className="status-pill">{x.status||((x.ativo===false)?'INATIVO':'ATIVO')}</em></span><span className="actions"><button onClick={()=>setEd({valor:{...x}})}>Editar</button><button onClick={()=>toggle(x)}>{String(x.status||'ATIVO').toUpperCase()==='INATIVO'||x.ativo===false?'Ativar':'Inativar'}</button></span></div>)}</div></article>
  {ed&&<div className="modal-backdrop"><div className="modal-card wide"><div className="modal-head"><h2>{ed.valor.id||ed.valor.produto_id||ed.valor.plano_id||ed.valor.mentor_id?'Editar':'Novo'} {tipo}</h2><button onClick={()=>setEd(null)}>×</button></div>
   {tipo==='produto'&&<div className="form-grid">
    <Campo label="Nome *"><Input obj={ed.valor} setObj={v=>setEd({valor:v})} k="nome"/></Campo>
    <Campo label="Tipo"><select value={ed.valor.tipo||'SERVICO'} onChange={e=>setEd({valor:{...ed.valor,tipo:e.target.value}})}><option>SERVICO</option><option>PRODUTO</option></select></Campo>
    <Campo label="Status"><select value={ed.valor.status||'ATIVO'} onChange={e=>setEd({valor:{...ed.valor,status:e.target.value}})}><option>ATIVO</option><option>INATIVO</option></select></Campo>
    {['categoria','subcategoria','codigo','sku','unidade','duracao','responsavel','publico_alvo','frequencia','fornecedor','formas_pagamento','link'].map(k=><Campo key={k} label={k.replaceAll('_',' ')}><Input obj={ed.valor} setObj={v=>setEd({valor:v})} k={k}/></Campo>)}
    <Campo label="Mentor"><select value={ed.valor.mentor_id||''} onChange={e=>setEd({valor:{...ed.valor,mentor_id:e.target.value}})}><option value="">Sem mentor</option>{dados.mentores.map(m=><option key={m.mentor_id||m.id} value={m.mentor_id||m.id}>{m.nome}</option>)}</select></Campo>
    {['valor','custo','margem','preco_venda','preco_promocional','margem_referencia','comissao_percentual','parcelamento_max','estoque_atual','estoque_minimo'].map(k=><Campo key={k} label={k.replaceAll('_',' ')}><Input obj={ed.valor} setObj={v=>setEd({valor:v})} k={k} type="number"/></Campo>)}
    <Campo label="Recorrente"><select value={ed.valor.recorrente||'NAO'} onChange={e=>setEd({valor:{...ed.valor,recorrente:e.target.value}})}><option value="NAO">Não</option><option value="SIM">Sim</option></select></Campo>
    <Campo label="Periodicidade"><Input obj={ed.valor} setObj={v=>setEd({valor:v})} k="periodicidade"/></Campo>
    <Campo label="Controla estoque"><select value={ed.valor.estoque_controla||'NAO'} onChange={e=>setEd({valor:{...ed.valor,estoque_controla:e.target.value}})}><option value="NAO">Não</option><option value="SIM">Sim</option></select></Campo>
    <Campo label="Descrição"><Textarea obj={ed.valor} setObj={v=>setEd({valor:v})} k="descricao"/></Campo><Campo label="Observações"><Textarea obj={ed.valor} setObj={v=>setEd({valor:v})} k="observacoes"/></Campo>
   </div>}
   {tipo==='plano'&&<div className="form-grid">
    <Campo label="Produto vinculado"><select value={ed.valor.produto_id||''} onChange={e=>setEd({valor:{...ed.valor,produto_id:e.target.value}})}><option value="">Sem vínculo</option>{dados.produtos.map(p=><option key={p.produto_id||p.id} value={p.produto_id||p.id}>{p.nome}</option>)}</select></Campo>
    {['nome','duracao','periodicidade','grupo','materiais','bonus'].map(k=><Campo key={k} label={k.replaceAll('_',' ')}><Input obj={ed.valor} setObj={v=>setEd({valor:v})} k={k}/></Campo>)}
    {['valor','parcelamento_max'].map(k=><Campo key={k} label={k.replaceAll('_',' ')}><Input obj={ed.valor} setObj={v=>setEd({valor:v})} k={k} type="number"/></Campo>)}
    <Campo label="Status"><select value={ed.valor.status||'ATIVO'} onChange={e=>setEd({valor:{...ed.valor,status:e.target.value}})}><option>ATIVO</option><option>INATIVO</option></select></Campo>
    <Campo label="Descrição"><Textarea obj={ed.valor} setObj={v=>setEd({valor:v})} k="descricao"/></Campo><Campo label="Observações"><Textarea obj={ed.valor} setObj={v=>setEd({valor:v})} k="observacoes"/></Campo>
   </div>}
   {tipo==='mentor'&&<div className="form-grid">
    {['nome','especialidade','email','telefone'].map(k=><Campo key={k} label={k}><Input obj={ed.valor} setObj={v=>setEd({valor:v})} k={k}/></Campo>)}
    {['valor_hora','comissao','comissao_percentual','meta'].map(k=><Campo key={k} label={k.replaceAll('_',' ')}><Input obj={ed.valor} setObj={v=>setEd({valor:v})} k={k} type="number"/></Campo>)}
    <Campo label="Status"><select value={ed.valor.status||'ATIVO'} onChange={e=>setEd({valor:{...ed.valor,status:e.target.value}})}><option>ATIVO</option><option>INATIVO</option></select></Campo>
    <Campo label="Observações"><Textarea obj={ed.valor} setObj={v=>setEd({valor:v})} k="observacoes"/></Campo>
   </div>}
   <div className="modal-actions"><button className="btn-secondary" onClick={()=>setEd(null)}>Cancelar</button><button className="btn-primary" onClick={salvar}>Salvar sem perder campos</button></div>
  </div></div>}
 </>
}
