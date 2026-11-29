import { apiFetch, getToken } from './api'

const root='/clicksign-manual-hml'
export function manualContractHmlEnabled(env=import.meta.env){
  if(env.VITE_AVANTE_MANUAL_CONTRACT_HML!=='true'||!env.VITE_AVANTE_API_BASE||!env.VITE_AVANTE_MANUAL_HML_API_ORIGIN)return false
  try{
    const url=new URL(env.VITE_AVANTE_API_BASE),expected=new URL(env.VITE_AVANTE_MANUAL_HML_API_ORIGIN)
    const local=url.hostname==='localhost'||url.hostname==='127.0.0.1'
    return url.origin===expected.origin&&url.pathname==='/'&&expected.pathname==='/'&&!url.username&&!url.password&&!url.search&&!url.hash&&!expected.username&&!expected.password&&!expected.search&&!expected.hash&&(url.protocol==='https:'||(local&&url.protocol==='http:'))&&!/(^|\.)avantecx\.com\.br$/i.test(url.hostname)&&!env.VITE_AVANTE_API_BASE.endsWith('/')
  }catch{return false}
}
function guard(){if(!manualContractHmlEnabled())throw new Error('Importação disponível apenas na homologação isolada.')}
const seg=encodeURIComponent
const contractPath=(contract,client)=>root+'/contracts/'+seg(contract)+'/'+seg(client)
export async function listManualContracts(){guard();return apiFetch(root+'/contracts')}
export async function listManualImports(contract,client){guard();return apiFetch(contractPath(contract,client)+'/imports')}
export async function uploadManualPdf(contract,client,file,attested){
  guard()
  if(!file||file.size<16||file.size>10*1024*1024||attested!==true)throw new Error('Selecione um PDF de até 10 MB e confirme a declaração.')
  return apiFetch(contractPath(contract,client),{method:'POST',headers:{'Content-Type':'application/pdf','X-Manual-Attested':'true'},body:file})
}
export async function reviewManualImport(id,digest,decision){
  guard()
  return apiFetch(root+'/imports/'+seg(id)+'/review',{method:'POST',body:JSON.stringify({confirmedDigest:digest,decision})})
}
export async function downloadManualPdf(id){
  guard()
  const token=getToken()
  if(!token)throw new Error('Sessão inválida.')
  const res=await fetch(import.meta.env.VITE_AVANTE_API_BASE+root+'/imports/'+seg(id)+'/pdf',{headers:{Authorization:'Bearer '+token},redirect:'error',cache:'no-store'})
  if(!res.ok||!String(res.headers.get('content-type')).startsWith('application/pdf'))throw new Error('Não foi possível baixar o documento conferido.')
  const blob=await res.blob()
  if(blob.size>10*1024*1024)throw new Error('Arquivo acima do limite.')
  const url=URL.createObjectURL(blob),a=document.createElement('a')
  try{a.href=url;a.download='contrato-hml.pdf';document.body.appendChild(a);a.click()}finally{a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)}
}

export async function getManualPreview(id){guard();return apiFetch(root+'/imports/'+seg(id)+'/preview')}

export async function checkManualRecipient(id){guard();return apiFetch(root+'/imports/'+seg(id)+'/recipient-check')}
