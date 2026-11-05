import React from 'react'
import {createRoot} from 'react-dom/client'
import {AuthProvider} from './context/AuthContext'
import PontoAvanteLegadoPage from './pages/PontoAvanteLegadoPage'
import './styles.css'

// Somente dados sintéticos. Nenhuma chamada externa sai deste ambiente.
const originalFetch=window.fetch.bind(window)
window.fetch=async (input,init={})=>{
 const url=new URL(typeof input==='string'?input:input.url,window.location.href)
 if(url.hostname!=='hml-api.invalid')return Promise.reject(new Error('Acesso de rede bloqueado na homologação'))
 if((init.method||'GET').toUpperCase()!=='GET')return new Response(JSON.stringify({erro:'Homologação somente leitura'}),{status:405,headers:{'Content-Type':'application/json'}})
 const dia=(data,prev=480,trab=480,saldo=0,status='OK')=>({data,minutos_previstos:prev,minutos_trabalhados:trab,saldo_minutos:saldo,status,registros:[
  {id:'r-'+data,tipo:'ENTRADA',registrado_em:data+'T08:00:00-03:00'},
  {id:'s-'+data,tipo:'SAIDA',registrado_em:data+'T17:00:00-03:00'}
 ]})
 const dados={
  '2026-10':[dia('2026-10-01'),dia('2026-10-15',480,420,-60),dia('2026-10-25',0,0,0,'FOLGA'),dia('2026-10-31',0,0,0,'FOLGA')],
  '2026-11':[dia('2026-11-01',0,0,0,'FOLGA'),dia('2026-11-03',480,480,0),dia('2026-11-05',480,480,0)]
 }
 let obj={}
 if(url.pathname==='/auth/crm-me')obj={autenticado:true,usuario:{id:'teste-admin',perfil:'ADMINISTRADOR'}}
 else if(url.pathname==='/ponto/funcionarios')obj={funcionarios:[{id:'teste-1',funcionario_id:'teste-1',nome_completo:'Colaborador Fictício',cargo:'Assistente de teste',setor:'Homologação'}]}
 else if(url.pathname==='/ponto/hoje')obj={registros:[],config:{ativo:true},escala_hoje:{trabalha:false},minutos_trabalhados:0,saldo_minutos:0}
 else if(url.pathname==='/ponto/espelho')obj={dias:dados[url.searchParams.get('mes')]||[],totais:{}}
 else if(url.pathname.startsWith('/ponto/escala/'))obj={escala:[]}
 return new Response(JSON.stringify(obj),{status:200,headers:{'Content-Type':'application/json'}})
}
sessionStorage.setItem('avanteCxSession','sessao-sintetica-sem-acesso')
createRoot(document.getElementById('root')).render(<AuthProvider><div style={{padding:20,maxWidth:1400,margin:'auto'}}><div style={{padding:15,background:'#ffe4ee',color:'#8e1149',borderRadius:12,marginBottom:20,fontWeight:800}}>AMBIENTE DE HOMOLOGAÇÃO — APENAS DADOS FICTÍCIOS — SEM INTEGRAÇÃO COM PRODUÇÃO</div><PontoAvanteLegadoPage/></div></AuthProvider>)
