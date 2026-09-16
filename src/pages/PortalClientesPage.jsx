import { useEffect, useMemo, useState } from 'react'
import { Copy, ExternalLink, KeyRound, LockKeyhole, RefreshCw, Search, ShieldCheck } from 'lucide-react'
import { apiFetch, listarClientes } from '../services/api'

const modulos = [
  ['mostrar_jornada','Minha Jornada'],
  ['mostrar_acoes','Plano de Ação'],
  ['mostrar_encontros','Encontros'],
  ['mostrar_materiais','Materiais'],
  ['mostrar_financeiro','Financeiro'],
  ['mostrar_perfil','Meu Perfil']
]

const box={background:'#fff',border:'1px solid #e7e2e3',borderRadius:20,padding:22,boxShadow:'0 8px 24px rgba(28,16,20,.04)'}
const btn={border:0,borderRadius:12,padding:'11px 16px',fontWeight:700,cursor:'pointer'}

export default function PortalClientesPage(){
  const [clientes,setClientes]=useState([]),[busca,setBusca]=useState(''),[selecionado,setSelecionado]=useState('')
  const [dados,setDados]=useState(null),[loading,setLoading]=useState(false),[erro,setErro]=useState(''),[cred,setCred]=useState(null),[copiado,setCopiado]=useState(false)
  useEffect(()=>{listarClientes().then(r=>setClientes(r.clientes||r||[])).catch(e=>setErro(e.message))},[])
  const filtrados=useMemo(()=>clientes.filter(c=>`${c.nome_completo||''} ${c.empresa||''} ${c.email||''}`.toLowerCase().includes(busca.toLowerCase())).slice(0,80),[clientes,busca])
  async function carregar(id){if(!id)return;setLoading(true);setErro('');setCred(null);setCopiado(false);try{setDados(await apiFetch(`/portal-admin/clientes/${encodeURIComponent(id)}`));setSelecionado(id)}catch(e){setErro(e.message)}finally{setLoading(false)}}
  async function acao(path,options={}){setLoading(true);setErro('');setCred(null);setCopiado(false);try{const r=await apiFetch(`/portal-admin/clientes/${encodeURIComponent(selecionado)}${path}`,options);if(r.credenciaisTemporarias)setCred(r.credenciaisTemporarias);await carregarSemLimpar(selecionado,r.credenciaisTemporarias)}catch(e){setErro(e.message)}finally{setLoading(false)}}
  async function carregarSemLimpar(id,novaCred){try{setDados(await apiFetch(`/portal-admin/clientes/${encodeURIComponent(id)}`));if(novaCred)setCred(novaCred)}catch(e){setErro(e.message)}}
  async function toggle(nome,valor){const atual=dados?.portal?.configuracao||{};await acao('/config',{method:'PATCH',body:JSON.stringify({...atual,[nome]:valor})})}
  async function copiarCredenciais(){if(!cred)return;const nome=c?.nome_completo?.split(' ')[0]||'cliente';const texto=`Olá, ${nome}! Seu acesso ao Portal do Cliente AVANTE foi criado.\n\nAcesse: ${cred.url||portal?.url||'https://portal.avantecx.com.br'}\nE-mail: ${cred.email}\nSenha temporária: ${cred.senha}\n\nNo primeiro acesso, o sistema pedirá para você criar uma nova senha.`;await navigator.clipboard.writeText(texto);setCopiado(true);setTimeout(()=>setCopiado(false),2500)}
  const portal=dados?.portal,c=dados?.cliente,config=portal?.configuracao||{},usuario=portal?.usuario
  return <div style={{display:'grid',gap:22}}>
    <div><span className="eyebrow">PORTAL DO CLIENTE</span><h1 style={{margin:'8px 0'}}>Gestão de acessos</h1><p style={{margin:0,color:'#766970'}}>Ative, bloqueie e personalize o que cada cliente visualiza no Portal AVANTE.</p></div>
    {erro&&<div style={{...box,borderColor:'#f0b5bd',color:'#a52235'}}>{erro}</div>}
    <div style={{display:'grid',gridTemplateColumns:'minmax(280px,1fr) minmax(420px,1.6fr)',gap:22,alignItems:'start'}}>
      <section style={box}>
        <div style={{display:'flex',gap:10,alignItems:'center',marginBottom:16}}><Search size={18}/><input value={busca} onChange={e=>setBusca(e.target.value)} placeholder="Buscar cliente..." style={{flex:1,border:'1px solid #ddd5d7',borderRadius:10,padding:11}}/></div>
        <div style={{display:'grid',gap:8,maxHeight:560,overflow:'auto'}}>{filtrados.map(x=><button key={x.id||x.id_cliente} onClick={()=>carregar(x.id||x.id_cliente)} style={{textAlign:'left',border:'1px solid #ebe5e7',background:String(selecionado)===String(x.id||x.id_cliente)?'#f6eef1':'#fff',borderRadius:12,padding:12,cursor:'pointer'}}><strong>{x.nome_completo||'Cliente'}</strong><div style={{fontSize:12,color:'#7d7075',marginTop:4}}>{x.empresa||x.email||x.id_cliente||''}</div></button>)}</div>
      </section>
      <section style={box}>{!c?<div style={{padding:30,textAlign:'center',color:'#7d7075'}}>Selecione um cliente para administrar o Portal.</div>:<div style={{display:'grid',gap:20}}>
        <div style={{display:'flex',justifyContent:'space-between',gap:16,alignItems:'center',flexWrap:'wrap'}}><div><h2 style={{margin:0}}>{c.nome_completo}</h2><div style={{color:'#7d7075',marginTop:4}}>{c.email||'Sem e-mail cadastrado'}</div></div><span style={{padding:'7px 11px',borderRadius:99,background:config.ativo?'#e8f7ef':'#f3edef',color:config.ativo?'#18794e':'#7d394d',fontWeight:700}}>{config.ativo?'ATIVO':'INATIVO'}</span></div>
        <div style={{display:'flex',gap:10,flexWrap:'wrap'}}>{!portal.possuiAcesso?<button disabled={loading} onClick={()=>acao('/ativar',{method:'POST',body:JSON.stringify({email:c.email||''})})} style={{...btn,background:'#191315',color:'#fff'}}><ShieldCheck size={16} style={{verticalAlign:'middle',marginRight:7}}/>Ativar Portal</button>:<><button disabled={loading} onClick={()=>acao('/redefinir-senha',{method:'POST',body:'{}'})} style={{...btn,background:'#f1e7eb',color:'#3c2730'}}><KeyRound size={16} style={{verticalAlign:'middle',marginRight:7}}/>Nova senha</button><button disabled={loading} onClick={()=>acao('/bloquear',{method:'POST',body:'{}'})} style={{...btn,background:'#fff0f1',color:'#a52235'}}><LockKeyhole size={16} style={{verticalAlign:'middle',marginRight:7}}/>Bloquear</button></>}
          <button disabled={loading} onClick={()=>carregar(selecionado)} style={{...btn,background:'#f6f3f4'}}><RefreshCw size={16} style={{verticalAlign:'middle',marginRight:7}}/>Atualizar</button>
          <a href={portal.url} target="_blank" rel="noreferrer" style={{...btn,background:'#f6f3f4',color:'#191315',textDecoration:'none'}}><ExternalLink size={16} style={{verticalAlign:'middle',marginRight:7}}/>Abrir Portal</a></div>
        {usuario&&<div style={{background:'#faf8f9',borderRadius:14,padding:14}}><strong>Acesso atual</strong><div style={{marginTop:6,fontSize:14}}>E-mail: {usuario.email}</div><div style={{fontSize:14}}>Status: {usuario.status}</div><div style={{fontSize:14}}>Primeiro acesso: {usuario.primeiro_acesso?'Pendente':'Concluído'}</div></div>}
        {cred&&<div style={{background:'#fff7da',border:'1px solid #ead99a',borderRadius:14,padding:16}}><strong>Credenciais temporárias</strong><div style={{marginTop:8}}>E-mail: <b>{cred.email}</b></div><div>Senha: <b style={{fontFamily:'monospace'}}>{cred.senha}</b></div><button onClick={copiarCredenciais} style={{...btn,marginTop:12,background:'#191315',color:'#fff'}}><Copy size={16} style={{verticalAlign:'middle',marginRight:7}}/>{copiado?'Mensagem copiada!':'Copiar mensagem para cliente'}</button><div style={{fontSize:12,marginTop:8,color:'#766970'}}>A cliente será obrigada a criar uma nova senha no primeiro acesso.</div></div>}
        <div><h3>Áreas visíveis</h3><div style={{display:'grid',gridTemplateColumns:'repeat(2,minmax(0,1fr))',gap:10}}>{modulos.map(([k,label])=><label key={k} style={{display:'flex',alignItems:'center',gap:10,padding:12,border:'1px solid #ebe5e7',borderRadius:12}}><input type="checkbox" checked={config[k]!==false} onChange={e=>toggle(k,e.target.checked)}/><span>{label}</span></label>)}</div></div>
      </div>}</section>
    </div>
  </div>
}
