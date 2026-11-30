import {apiFetch} from './api'
const uuid=v=>typeof v==='string'&&/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(v)
const digest=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v)
export const validBindingScope=s=>/^[A-Za-z0-9_-]{1,100}$/.test(s?.clientRef||'')&&/^ANEXO_[1-9]\d{0,17}$/.test(s?.contractRef||'')&&uuid(s?.envelopeId)&&uuid(s?.providerDocumentId)
export function createAdminBindingClient(request=apiFetch){
 async function call(action,payload){
  if(!validBindingScope(payload.scope))throw Error('Confira os identificadores do vínculo.')
  const data=await request('/clicksign-admin-binding/'+action,{
   method:'POST',body:JSON.stringify(payload),redirect:'error',cache:'no-store'
  })
  if(data?.ok!==true||data.dispatchAllowed!==false)throw Error('Resposta inválida.')
  return data
 }
 return Object.freeze({
  async availability(clientRef,signal){
   const data=await request('/clicksign-admin-binding/availability/'+encodeURIComponent(clientRef),{signal,redirect:'error',cache:'no-store'})
   return /^ANEXO_[1-9]\d{0,17}$/.test(data?.contractRef||'')?data.contractRef:null
  },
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
