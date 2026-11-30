import {getToken} from './api'
import {protectedContractHmlEnabled} from './protectedContractHml'
const uuid=v=>typeof v==='string'&&/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(v)
const digest=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v)
export const validBindingScope=s=>/^CLI_FIXTURE(?:_[A-Z0-9]+)?$/.test(s?.clientRef||'')&&/^ANEXO_[1-9]\d{0,17}$/.test(s?.contractRef||'')&&uuid(s?.envelopeId)&&uuid(s?.providerDocumentId)
export function createAdminBindingHmlClient({env=import.meta.env,tokenProvider=getToken,fetchImpl=fetch}={}){
 async function call(action,payload){
  if(!protectedContractHmlEnabled(env)||!validBindingScope(payload.scope))throw Error('Vinculação disponível apenas com dados fictícios em homologação.')
  const token=tokenProvider()
  if(typeof token!=='string'||!token||/[\r\n]/.test(token)||token.length>8192)throw Error('Sessão inválida.')
  const r=await fetchImpl(env.VITE_AVANTE_API_BASE+'/clicksign-admin-binding-hml/'+action,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(payload),redirect:'error',cache:'no-store'})
  if(!r.ok)throw Error('Vinculação bloqueada pela API. Confira o documento e as permissões.')
  const data=await r.json()
  if(data?.ok!==true||data.dispatchAllowed!==false)throw Error('Resposta inválida.')
  return data
 }
 return Object.freeze({
  async preview(scope){
   const r=await call('preview',{scope})
   if(!digest(r.previewSha256)||!digest(r.pdfSha256)||typeof r.alreadyBound!=='boolean')throw Error('Conferência inválida.')
   return r
  },
  async confirm(scope,confirmedPreview,confirmedByOperator){
   if(!digest(confirmedPreview)||confirmedByOperator!==true)throw Error('Confirme a conferência.')
   const r=await call('confirm',{scope,confirmedPreview,confirmedByOperator})
   if(typeof r.created!=='boolean')throw Error('Registro não confirmado.')
   return r
  }
 })
}
