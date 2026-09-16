import { useEffect, useMemo, useRef, useState } from 'react'
import { Camera, ImagePlus, RefreshCw, Search, Trash2 } from 'lucide-react'
import { getToken, listarClientes } from '../services/api'

const API_BASE=import.meta.env.VITE_AVANTE_API_BASE||'https://api-v3.avantecx.com.br'
const box={background:'#fff',border:'1px solid #e7e2e3',borderRadius:20,padding:22,boxShadow:'0 8px 24px rgba(28,16,20,.04)'}
const btn={border:0,borderRadius:12,padding:'11px 16px',fontWeight:700,cursor:'pointer',display:'inline-flex',gap:8,alignItems:'center'}

async function reqFoto(id,options={}){
  const token=getToken();const r=await fetch(`${API_BASE}/cliente-foto/${encodeURIComponent(id)}`,{...options,headers:{...(options.headers||{}),...(token?{Authorization:`Bearer ${token}`}:{})},cache:'no-store'})
  if(!r.ok){let d={};try{d=await r.json()}catch{};const e=new Error(d.erro||'Não foi possível concluir.');e.status=r.status;throw e}return r
}

function blobParaDataUrl(blob){
  return new Promise((resolve,reject)=>{
    const reader=new FileReader()
    reader.onload=()=>resolve(String(reader.result||''))
    reader.onerror=()=>reject(new Error('Não foi possível preparar a prévia da foto.'))
    reader.readAsDataURL(blob)
  })
}

export default function ClienteFotosPage(){
  const [clientes,setClientes]=useState([]),[busca,setBusca]=useState(''),[cliente,setCliente]=useState(null),[foto,setFoto]=useState(''),[erro,setErro]=useState(''),[sucesso,setSucesso]=useState(''),[loading,setLoading]=useState(false)
  const inputRef=useRef(null)
  useEffect(()=>{listarClientes().then(r=>setClientes(r.clientes||r||[])).catch(e=>setErro(e.message))},[])
  const filtrados=useMemo(()=>clientes.filter(c=>`${c.nome_completo||''} ${c.empresa||''} ${c.email||''}`.toLowerCase().includes(busca.toLowerCase())).slice(0,100),[clientes,busca])

  async function carregar(c){
    setCliente(c);setErro('');setSucesso('');setFoto('');setLoading(true)
    try{
      const r=await reqFoto(c.id_cliente||c.id)
      const tipo=String(r.headers.get('content-type')||'').toLowerCase()
      if(!tipo.startsWith('image/'))throw new Error('A API não retornou uma imagem válida.')
      const b=await r.blob()
      if(!b.size)throw new Error('A foto retornou vazia.')
      setFoto(await blobParaDataUrl(b))
    }catch(e){if(e.status!==404)setErro(e.message)}finally{setLoading(false)}
  }

  async function enviar(e){
    const arq=e.target.files?.[0];e.target.value='';if(!arq||!cliente)return
    if(!['image/jpeg','image/png','image/webp'].includes(arq.type)){setErro('Use JPG, PNG ou WEBP.');return}
    if(arq.size>5*1024*1024){setErro('A foto deve ter no máximo 5 MB.');return}
    setLoading(true);setErro('');setSucesso('')
    try{
      await reqFoto(cliente.id_cliente||cliente.id,{method:'POST',headers:{'Content-Type':arq.type},body:arq})
      const previa=await blobParaDataUrl(arq)
      setFoto(previa)
      setSucesso('Foto atualizada com sucesso.')
      setTimeout(()=>carregar({...cliente}),300)
    }catch(err){setErro(err.message)}finally{setLoading(false)}
  }

  async function remover(){if(!cliente||!confirm('Remover a foto deste cliente?'))return;setLoading(true);setErro('');try{await reqFoto(cliente.id_cliente||cliente.id,{method:'DELETE'});setFoto('');setSucesso('Foto removida.')}catch(e){setErro(e.message)}finally{setLoading(false)}}

  return <div style={{display:'grid',gap:22}}>
    <div><span className="eyebrow">CLIENTES</span><h1 style={{margin:'8px 0'}}>Foto do Cliente</h1><p style={{margin:0,color:'#766970'}}>Cadastre a foto que será exibida na AVANTE CX e automaticamente no Portal do Cliente.</p></div>
    {erro&&<div style={{...box,borderColor:'#efb3bd',color:'#a52235'}}>{erro}</div>}{sucesso&&<div style={{...box,borderColor:'#b9dfc8',color:'#18794e'}}>{sucesso}</div>}
    <div style={{display:'grid',gridTemplateColumns:'minmax(280px,1fr) minmax(360px,1.3fr)',gap:22,alignItems:'start'}}>
      <section style={box}><div style={{display:'flex',gap:10,alignItems:'center',marginBottom:16}}><Search size={18}/><input value={busca} onChange={e=>setBusca(e.target.value)} placeholder="Buscar cliente..." style={{flex:1,border:'1px solid #ddd5d7',borderRadius:10,padding:11}}/></div><div style={{display:'grid',gap:8,maxHeight:600,overflow:'auto'}}>{filtrados.map(c=><button key={c.id||c.id_cliente} onClick={()=>carregar(c)} style={{textAlign:'left',border:'1px solid #ebe5e7',background:String(cliente?.id||cliente?.id_cliente)===String(c.id||c.id_cliente)?'#f6eef1':'#fff',borderRadius:12,padding:12,cursor:'pointer'}}><strong>{c.nome_completo||'Cliente'}</strong><div style={{fontSize:12,color:'#7d7075',marginTop:4}}>{c.empresa||c.email||c.id_cliente||''}</div></button>)}</div></section>
      <section style={box}>{!cliente?<div style={{padding:40,textAlign:'center',color:'#7d7075'}}><Camera size={40}/><p>Selecione um cliente para cadastrar a foto.</p></div>:<div style={{display:'grid',gap:18,justifyItems:'center'}}><div style={{textAlign:'center'}}><h2 style={{margin:'0 0 4px'}}>{cliente.nome_completo}</h2><div style={{color:'#7d7075'}}>{cliente.empresa||cliente.email||''}</div></div><div style={{width:220,height:220,borderRadius:'50%',overflow:'hidden',background:'#f4edef',border:'6px solid #fff',boxShadow:'0 10px 30px rgba(37,18,25,.12)',display:'grid',placeItems:'center'}}>{foto?<img src={foto} alt={`Foto de ${cliente.nome_completo}`} onError={()=>setErro('A foto foi salva, mas a prévia não pôde ser exibida.')} style={{width:'100%',height:'100%',objectFit:'cover',display:'block'}}/>:<Camera size={58} color="#9f7a86"/>}</div><input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={enviar} hidden/><div style={{display:'flex',gap:10,flexWrap:'wrap',justifyContent:'center'}}><button disabled={loading} onClick={()=>inputRef.current?.click()} style={{...btn,background:'#191315',color:'#fff'}}><ImagePlus size={17}/>{foto?'Trocar foto':'Cadastrar foto'}</button>{foto&&<button disabled={loading} onClick={remover} style={{...btn,background:'#fff0f1',color:'#a52235'}}><Trash2 size={17}/>Remover</button>}<button disabled={loading} onClick={()=>carregar(cliente)} style={{...btn,background:'#f6f3f4'}}><RefreshCw size={17}/>Atualizar</button></div><small style={{color:'#7d7075'}}>JPG, PNG ou WEBP • máximo 5 MB • corte automático circular na visualização.</small></div>}</section>
    </div>
  </div>
}
