import {getToken} from './api'
import {manualContractHmlEnabled} from './manualContractHml'

const digest=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v)
const uuid=v=>typeof v==='string'&&/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(v)
const root='/clicksign-protected-hml'
export function protectedContractHmlEnabled(env=import.meta.env){
 return manualContractHmlEnabled(env)&&env.VITE_AVANTE_PROTECTED_CONTRACT_HML==='true'
}
export function createProtectedContractClient({env=import.meta.env,tokenProvider=getToken,fetchImpl=fetch}={}){
 function guard(){
  if(!protectedContractHmlEnabled(env))throw Error('Ambiente protegido indisponível.')
  const token=tokenProvider()
  if(typeof token!=='string'||!token||token.length>8192||/[\r\n]/.test(token))throw Error('Sessão inválida.')
  return token
 }
 async function call(path,{method='POST',body,headers={},pdf=false}={}){
  const token=guard()
  const response=await fetchImpl(env.VITE_AVANTE_API_BASE+root+path,{method,body,headers:{...headers,Authorization:'Bearer '+token},redirect:'error',cache:'no-store'})
  if(!response.ok)throw Error('Operação protegida bloqueada pela API.')
  if(pdf){
   if(!/^application\/pdf(?:;|$)/i.test(response.headers.get('content-type')||''))throw Error('Documento inválido.')
   const blob=await response.blob()
   if(blob.size<16||blob.size>10*1024*1024)throw Error('Documento inválido.')
   return blob
  }
  const data=await response.json()
  if(data?.ok!==true||data.dispatchAllowed!==false)throw Error('Resposta protegida inválida.')
  return data
 }
 const doc=(id,suffix)=>{if(!uuid(id))throw Error('Registro inválido.');return '/documents/'+id+'/'+suffix}
 const json=(id,suffix,value)=>call(doc(id,suffix),{headers:{'Content-Type':'application/json'},body:JSON.stringify(value)})
 return Object.freeze({
  async intake(contract,client,file,attested){
   if(!/^CONT_FIXTURE(?:_[A-Z0-9]+)?$/.test(contract)||!/^CLI_FIXTURE(?:_[A-Z0-9]+)?$/.test(client)||!(file instanceof Blob)||file.size<16||file.size>10*1024*1024||attested!==true)throw Error('Importação fictícia inválida.')
   const r=await call('/contracts/'+contract+'/'+client,{headers:{'Content-Type':'application/pdf','X-Manual-Attested':'true'},body:file})
   if(!uuid(r.documentId)||!digest(r.pdfSha256)||r.signatureCryptographicallyVerified!==true||r.historicalTrustVerified!==false)throw Error('Importação não confirmada.')
   return r
  },
  download(id){return call(doc(id,'pdf'),{method:'GET',pdf:true})},
  review(id,confirmedDigest,decision){
   if(!digest(confirmedDigest)||!['matched_pending_trust','rejected'].includes(decision))throw Error('Revisão inválida.')
   return json(id,'review',{confirmedDigest,decision})
  },
  evidence(id,observedPdfSha256,{evidenceSha256,validator,observedAt,observedResult}={}){
   if(!digest(observedPdfSha256)||!digest(evidenceSha256)||!['clicksign','iti'].includes(validator)||!['positive','negative','inconclusive'].includes(observedResult)||!Number.isFinite(Date.parse(observedAt)))throw Error('Evidência inválida.')
   return json(id,'validation-evidence',{observedPdfSha256,evidenceSha256,validator,observedAt,observedResult})
  },
  async authorization(id,confirmedDigest){
   if(!digest(confirmedDigest))throw Error('Hash inválido.')
   const r=await json(id,'authorization-check',{confirmedDigest})
   if(r.centralOptOutVerified!==true||typeof r.suppressed!=='boolean'||typeof r.attachmentAuthorizationVerified!=='boolean'||(r.suppressed&&r.attachmentAuthorizationVerified))throw Error('Autorização não confirmada.')
   return r
  }
 })
}
