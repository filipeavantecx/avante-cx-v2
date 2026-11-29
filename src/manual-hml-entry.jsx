import React,{useState} from 'react'
import {createRoot} from 'react-dom/client'
import ManualContractHmlPage from './pages/ManualContractHmlPage'
import {manualContractHmlEnabled} from './services/manualContractHml'
import {saveToken,clearToken} from './services/api'
import './pages/ManualContractHmlPage.css'

function Lab(){
 const [actor,setActor]=useState(''),[notice,setNotice]=useState(''),[busy,setBusy]=useState(false)
 const local=location.origin==='http://127.0.0.1:8765'&&manualContractHmlEnabled()
 function switchActor(next){clearToken();saveToken('browser-fixture-'+next,false);setActor(next);setNotice('')}
 async function scenario(value){
  if(actor!=='reviewer')return
  setBusy(true);setNotice('')
  try{
   const r=await fetch('/demo/scenario',{method:'POST',headers:{Authorization:'Bearer browser-fixture-reviewer','Content-Type':'application/json'},body:JSON.stringify({scenario:value})})
   if(!r.ok)throw Error('Não foi possível aplicar o cenário. Importe e revise o PDF antes.')
   setNotice('Cenário aplicado. Clique em Conferir autorizações para atualizar o diagnóstico.')
  }catch(e){setNotice(e.message)}finally{setBusy(false)}
 }
 if(!local)return <main>Laboratório indisponível fora do endereço local autorizado.</main>
 return <><section className="manual-contract-hml"><div className="manual-hml-panel">
 <h1>Laboratório local AVANTE CX</h1><p>Somente dados fictícios. Não utilize contratos ou credenciais reais.</p>
 <div className="manual-hml-actions"><button disabled={actor==='importer'} onClick={()=>switchActor('importer')}>Entrar como importador de teste</button><button disabled={actor==='reviewer'} onClick={()=>switchActor('reviewer')}>Entrar como revisor de teste</button></div>
 <p>Operador: {actor==='importer'?'Importador fictício':actor==='reviewer'?'Revisor fictício':'Selecione um operador'}</p>
 <a href="/demo/fixture.pdf" download>Baixar PDF fictício assinado para importar</a>
 {actor==='reviewer'&&<><p>Depois de revisar, simule a autorização específica e o STOP:</p><div className="manual-hml-actions"><button disabled={busy} onClick={()=>scenario('authorize')}>Simular autorização</button><button disabled={busy} onClick={()=>scenario('revoke')}>Simular revogação</button><button disabled={busy} onClick={()=>scenario('stop')}>Simular STOP</button></div></>}
 {notice&&<p role="status">{notice}</p>}
 </div></section>{actor&&<ManualContractHmlPage key={actor}/>}</>
}
createRoot(document.getElementById('root')).render(<Lab/>)
