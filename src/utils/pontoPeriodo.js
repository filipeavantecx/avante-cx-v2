const DATA_ISO=/^\d{4}-\d{2}-\d{2}$/
function dataValida(data){
 if(!DATA_ISO.test(String(data||'')))return false
 const [ano,mes,dia]=data.split('-').map(Number)
 if(ano<1900||ano>9999||mes<1||mes>12)return false
 return dia>=1&&dia<=new Date(Date.UTC(ano,mes,0)).getUTCDate()
}
export function limitesMes(mes){
 if(!/^\d{4}-\d{2}$/.test(String(mes||'')))return {inicio:'',fim:''}
 const [ano,numero]=mes.split('-').map(Number)
 if(ano<1900||numero<1||numero>12)return {inicio:'',fim:''}
 const ultimo=new Date(Date.UTC(ano,numero,0)).getUTCDate()
 return {inicio:mes+'-01',fim:mes+'-'+String(ultimo).padStart(2,'0')}
}
export function mesesDoPeriodo(inicio,fim){
 if(!dataValida(inicio)||!dataValida(fim)||inicio>fim)return []
 const [anoInicial,mesInicial]=inicio.slice(0,7).split('-').map(Number)
 const [anoFinal,mesFinal]=fim.slice(0,7).split('-').map(Number)
 const quantidade=(anoFinal-anoInicial)*12+(mesFinal-mesInicial)+1
 if(quantidade<1||quantidade>12)return []
 return Array.from({length:quantidade},(_,i)=>{
  const total=anoInicial*12+(mesInicial-1)+i
  return Math.floor(total/12)+'-'+String(total%12+1).padStart(2,'0')
 })
}
function hojeBahia(){
 return new Intl.DateTimeFormat('en-CA',{timeZone:'America/Bahia',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date())
}
export function resumirPeriodo(espelhos,inicio,fim,hoje=hojeBahia()){
 const dias=espelhos.flatMap(e=>e?.dias||[])
  .filter(d=>dataValida(d.data)&&d.data>=inicio&&d.data<=fim)
  .sort((a,b)=>a.data.localeCompare(b.data))
 const validos=dias.filter(d=>d.data<=hoje)
 const totais=validos.reduce((a,d)=>({
  minutos_previstos:a.minutos_previstos+Number(d.minutos_previstos||0),
  minutos_trabalhados:a.minutos_trabalhados+Number(d.minutos_trabalhados||0),
  saldo_minutos:a.saldo_minutos+Number(d.saldo_minutos||0),
  faltas:a.faltas+(d.status==='FALTA'?1:0)
 }),{minutos_previstos:0,minutos_trabalhados:0,saldo_minutos:0,faltas:0})
 return {dias,totais}
}
