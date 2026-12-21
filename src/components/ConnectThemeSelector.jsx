import {useEffect,useState} from 'react'
import {CONNECT_THEMES,normalizeConnectTheme,connectThemeKey,readConnectTheme,writeConnectTheme} from '../utils/connectTheme.js'
const EVENT='avante:connect-theme-change'
const storage=()=>{try{return window.localStorage}catch{return null}}
export function useConnectTheme(userId){
  const key=connectThemeKey(userId)
  const [theme,setTheme]=useState(()=>readConnectTheme(storage(),userId))
  const [saved,setSaved]=useState(true)
  useEffect(()=>{
    setTheme(readConnectTheme(storage(),userId));setSaved(true)
    const sync=e=>{if(e.key===key||e.key===null)setTheme(readConnectTheme(storage(),userId))}
    const local=e=>{if(e.detail?.key===key){setTheme(normalizeConnectTheme(e.detail.theme));setSaved(e.detail.saved!==false)}}
    window.addEventListener('storage',sync)
    window.addEventListener(EVENT,local)
    return()=>{window.removeEventListener('storage',sync);window.removeEventListener(EVENT,local)}
  },[key,userId])
  function choose(value){
    const next=normalizeConnectTheme(value), ok=writeConnectTheme(storage(),userId,next)
    setTheme(next);setSaved(ok)
    window.dispatchEvent(new CustomEvent(EVENT,{detail:{key,theme:next,saved:ok}}))
  }
  return {theme,choose,saved}
}
export default function ConnectThemeSelector({userId,compact=false}){
  const {theme,choose,saved}=useConnectTheme(userId)
  return <div className={compact?'wa-theme-compact':'connect-theme-settings'}>
    {compact?<label><span>Aparência</span><select aria-label="Tema da Central de Notificações" value={theme} onChange={e=>choose(e.target.value)}>{CONNECT_THEMES.map(t=><option key={t.id} value={t.id}>{t.label}</option>)}</select></label>:
    <><p>Escolha a aparência da Central de Notificações. A escolha fica neste navegador, separada do tema geral do CRM.</p><div className="connect-theme-options" role="group" aria-label="Temas da Central">
      {CONNECT_THEMES.map(t=><button type="button" key={t.id} aria-pressed={theme===t.id} className={'connect-theme-choice '+(theme===t.id?'selected':'')} onClick={()=>choose(t.id)}><span className="connect-theme-swatches">{t.colors.map(c=><i key={c} style={{background:c}}/>)}</span><strong>{t.label}</strong><small>{t.description}</small>{theme===t.id&&<span className="connect-theme-selected">Selecionado</span>}</button>)}
    </div></>}
    {!saved&&<small role="status">Tema aplicado nesta sessão; o navegador não permitiu salvar a preferência.</small>}
  </div>
}
