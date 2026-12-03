// Private HML frontend smoke entrypoint. Serves no production sessions or tokens.
import {createServer} from "node:http";
import {timingSafeEqual} from "node:crypto";
const c=process.env;
if(c.RAILWAY_PROJECT_ID!=="95b5db8c-d72f-41d6-87e4-6185925a9f44"||c.RAILWAY_ENVIRONMENT_ID!=="0a0d6d35-a2bc-429a-9f74-5ab63c85a3ca"||c.MARKETING_HML_SYNTHETIC!=="true"||c.AVANTE_MARKETING_SEND_ENABLED!=="false"||c.META_WHATSAPP_TOKEN)throw Error("HML_FENCE");
const send=(res,status,body)=>{res.writeHead(status,{"content-type":"application/json","cache-control":"no-store"});res.end(JSON.stringify(body))};
const authorized=req=>{const a=req.headers.authorization||"",b="Bearer "+c.HML_SMOKE_TOKEN;return c.HML_SMOKE_TOKEN?.length>=40&&a.length===b.length&&timingSafeEqual(Buffer.from(a),Buffer.from(b))};
let smokeResult=null;
const server=createServer(async(req,res)=>{
 const path=new URL(req.url,"http://hml").pathname;
 if(path==="/health")return send(res,smokeResult?.ok===true?200:503,{ok:smokeResult?.ok===true,synthetic:true,realMetaPosts:0,smoke:smokeResult});
 if(path!=="/hml/smoke"||req.method!=="POST"||!authorized(req))return send(res,403,{error:"denied"});
 try{
  const r=await fetch("http://marketing-crm-api.railway.internal:8080/hml/smoke",{method:"POST",redirect:"error",headers:{authorization:"Bearer "+c.HML_SMOKE_TOKEN},signal:AbortSignal.timeout(30000)});
  const d=await r.json();return send(res,r.status,{...d,frontendHop:true});
 }catch{return send(res,503,{error:"synthetic_crm_unavailable",realMetaPosts:0})}
});
await new Promise((resolve,reject)=>{server.once("error",reject);server.listen(Number(c.PORT||8080),"::",resolve)});
// Do not retry POST: wait only for the three health endpoints, then execute one synthetic scenario.
const dependencies=["marketing-central","marketing-eventos","marketing-crm-api"];
let ready=false;
for(let i=0;i<35;i++){
 const states=await Promise.all(dependencies.map(async host=>{try{const r=await fetch("http://"+host+".railway.internal:8080/health",{redirect:"error",signal:AbortSignal.timeout(2500)});const d=await r.json();return r.ok&&d.ok===true&&d.synthetic===true}catch{return false}}));
 if(states.every(Boolean)){ready=true;break}
 await new Promise(r=>setTimeout(r,2000));
}
if(!ready)throw Error("HML_DEPENDENCIES_NOT_READY");
const r=await fetch("http://[::1]:"+Number(c.PORT||8080)+"/hml/smoke",{method:"POST",redirect:"error",headers:{authorization:"Bearer "+c.HML_SMOKE_TOKEN},signal:AbortSignal.timeout(40000)});
const d=await r.json();
if(!r.ok||d.ok!==true||d.synthetic!==true||d.accepted!==1||d.sent!==1||d.delivered!==1||d.read!==1||d.conversions!==1||d.realMetaPosts!==0||d.duplicateBlocked!==true||d.conversionReplayBlocked!==true||d.crmEvidenceRecorded!==true||d.checkoutOptInRecorded!==true||d.consentSynced!==true||d.frontendHop!==true)throw Error("HML_SCENARIO_ASSERTION_FAILED");
smokeResult={ok:true,accepted:d.accepted,sent:d.sent,delivered:d.delivered,read:d.read,conversions:d.conversions,duplicateBlocked:d.duplicateBlocked,conversionReplayBlocked:d.conversionReplayBlocked,crmEvidenceRecorded:true,checkoutOptInRecorded:true,consentSynced:true,frontendHop:true,realMetaPosts:0};
console.info("AVANTE_MARKETING_HML_SMOKE "+JSON.stringify(smokeResult));
