// Private HML frontend smoke entrypoint. Serves no production sessions or tokens.
import {createServer} from "node:http";
import {timingSafeEqual} from "node:crypto";
const c=process.env;
if(c.RAILWAY_PROJECT_ID!=="95b5db8c-d72f-41d6-87e4-6185925a9f44"||c.RAILWAY_ENVIRONMENT_ID!=="0a0d6d35-a2bc-429a-9f74-5ab63c85a3ca"||c.MARKETING_HML_SYNTHETIC!=="true"||c.AVANTE_MARKETING_SEND_ENABLED!=="false"||c.META_WHATSAPP_TOKEN)throw Error("HML_FENCE");
const send=(res,status,body)=>{res.writeHead(status,{"content-type":"application/json","cache-control":"no-store"});res.end(JSON.stringify(body))};
const authorized=req=>{const a=req.headers.authorization||"",b="Bearer "+c.HML_SMOKE_TOKEN;return c.HML_SMOKE_TOKEN?.length>=40&&a.length===b.length&&timingSafeEqual(Buffer.from(a),Buffer.from(b))};
createServer(async(req,res)=>{
 const path=new URL(req.url,"http://hml").pathname;
 if(path==="/health")return send(res,200,{ok:true,synthetic:true,realMetaPosts:0});
 if(path!=="/hml/smoke"||req.method!=="POST"||!authorized(req))return send(res,403,{error:"denied"});
 try{
  const r=await fetch("http://marketing-crm-api.railway.internal:8080/hml/smoke",{method:"POST",redirect:"error",headers:{authorization:"Bearer "+c.HML_SMOKE_TOKEN},signal:AbortSignal.timeout(30000)});
  const d=await r.json();return send(res,r.status,{...d,frontendHop:true});
 }catch{return send(res,503,{error:"synthetic_crm_unavailable",realMetaPosts:0})}
}).listen(Number(c.PORT||8080),"::");
