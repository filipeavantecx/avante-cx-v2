export const CONNECT_THEMES = Object.freeze([
  {id:'business-premium',label:'Business Premium',description:'Preto e azul elétrico',colors:['#080f20','#172840','#2678ff']},
  {id:'connect-dark',label:'Connect Dark',description:'Grafite e verde esmeralda',colors:['#101820','#243240','#17c991']},
  {id:'avante-signature',label:'AVANTE Signature',description:'Branco e rosa AVANTE',colors:['#ffffff','#f1dce8','#e92b83']}
])
export const DEFAULT_CONNECT_THEME='business-premium'
export const normalizeConnectTheme=value=>CONNECT_THEMES.some(t=>t.id===value)?value:DEFAULT_CONNECT_THEME
export const connectThemeKey=userId=>'avante.connect.theme.v1:'+String(userId??'device')
export function readConnectTheme(storage,userId){
  try{return normalizeConnectTheme(storage.getItem(connectThemeKey(userId)))}catch{return DEFAULT_CONNECT_THEME}
}
export function writeConnectTheme(storage,userId,value){
  const theme=normalizeConnectTheme(value)
  try{storage.setItem(connectThemeKey(userId),theme);return true}catch{return false}
}
