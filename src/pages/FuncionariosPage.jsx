import { useEffect, useMemo, useState } from 'react'
import { listarFuncionarios, criarFuncionario, atualizarFuncionario, alternarFuncionario } from '../services/api'
const base={nome_completo:'',cpf:'',data_nascimento:'',telefone:'',whatsapp:'',email:'',cargo:'',setor:'',data_admissao:'',tipo_contrato:'',salario:'',gestor:'',status:'ATIVO',observacoes:'',foto_data_url:''}
function dataInput(v){return v?String(v).slice(0,10):''}
export default function FuncionariosPage(){
 const [itens,setItens]=useState([]),[q,setQ]=useState(''),[ed,setEd]=useState(null),[erro,setErro]=useState('')
 async function load(){try{setErro('');const d=await listarFuncionarios();setItens(d.funcionarios||[])}catch(e){setErro(e.message)}}
 useEffect(()=>{load()},[])
 const lista=useMemo(()=>itens.filter(x=>JSON.stringify(x).toLowerCase().includes(q.toLowerCase())),[itens,q])
 async function save(){try{const id=ed.funcionario_id||ed.id;id?await atualizarFuncionario(id,ed):await criarFuncionario(ed);setEd(null);await load()}catch(e){setErro(e.message)}}
 async function toggle(x){try{await alternarFuncionario(x.funcionario_id||x.id,String(x.status).toUpperCase()==='INATIVO');await load()}catch(e){setErro(e.message)}}
 function foto(e){const f=e.target.files?.[0];if(!f)return;const r=new FileReader();r.onload=()=>setEd(v=>({...v,foto_data_url:String(r.result||'')}));r.readAsDataURL(f)}
 return <>
  <div className="page-heading row-between"><div><span className="eyebrow">EQUIPE V2.0</span><h1>Funcionários</h1><p>Cadastro completo preservando campos e vínculo usados pela versão anterior.</p></div><button className="btn-primary" onClick={()=>setEd({...base})}>+ Novo funcionário</button></div>
  {erro&&<div className="error-box">{erro}</div>}
  <div className="kpi-grid compact"><article className="kpi-card"><span>Total</span><strong>{itens.length}</strong></article><article className="kpi-card"><span>Ativos</span><strong>{itens.filter(x=>String(x.status).toUpperCase()!=='INATIVO').length}</strong></article><article className="kpi-card"><span>Inativos</span><strong>{itens.filter(x=>String(x.status).toUpperCase()==='INATIVO').length}</strong></article></div>
  <article className="panel"><input className="search-input" placeholder="Buscar por nome, cargo, setor, telefone..." value={q} onChange={e=>setQ(e.target.value)}/><div className="data-table"><div className="table-row table-head"><span>Funcionário</span><span>Cargo / Setor</span><span>Contato</span><span>Status</span><span>Ações</span></div>{lista.map(x=><div className="table-row" key={x.funcionario_id||x.id}><span><b>{x.nome_completo}</b><small>{x.email||x.funcionario_id}</small></span><span>{x.cargo||'—'}<small>{x.setor||''}</small></span><span>{x.whatsapp||x.telefone||'—'}</span><span><em className="status-pill">{x.status||'ATIVO'}</em></span><span className="actions"><button onClick={()=>setEd({...x,data_nascimento:dataInput(x.data_nascimento),data_admissao:dataInput(x.data_admissao)})}>Editar</button><button onClick={()=>toggle(x)}>{String(x.status).toUpperCase()==='INATIVO'?'Reativar':'Inativar'}</button></span></div>)}</div></article>
  {ed&&<div className="modal-backdrop"><div className="modal-card wide"><div className="modal-head"><h2>{ed.funcionario_id||ed.id?'Editar':'Novo'} funcionário</h2><button onClick={()=>setEd(null)}>×</button></div><div className="form-grid">
   {[['nome_completo','Nome completo','text'],['cpf','CPF','text'],['data_nascimento','Data de nascimento','date'],['telefone','Telefone','text'],['whatsapp','WhatsApp','text'],['email','E-mail','email'],['cargo','Cargo','text'],['setor','Setor','text'],['data_admissao','Data de admissão','date'],['tipo_contrato','Tipo de contrato','text'],['salario','Salário','number'],['gestor','Gestor','text']].map(([k,l,t])=><label key={k}>{l}<input type={t} value={ed[k]??''} onChange={e=>setEd({...ed,[k]:e.target.value})}/></label>)}
   <label>Status<select value={ed.status||'ATIVO'} onChange={e=>setEd({...ed,status:e.target.value})}><option>ATIVO</option><option>INATIVO</option></select></label>
   <label>Foto<input type="file" accept="image/*" onChange={foto}/></label>
   <label>Observações<textarea value={ed.observacoes??''} onChange={e=>setEd({...ed,observacoes:e.target.value})}/></label>
  </div>{ed.foto_data_url&&<div style={{marginTop:12}}><img src={ed.foto_data_url} alt="Foto do funcionário" style={{width:72,height:72,objectFit:'cover',borderRadius:'50%'}}/></div>}
  <div className="modal-actions"><button className="btn-secondary" onClick={()=>setEd(null)}>Cancelar</button><button className="btn-primary" onClick={save}>Salvar</button></div></div></div>}
 </>
}
