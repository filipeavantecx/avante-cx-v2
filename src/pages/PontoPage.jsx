import { useEffect, useMemo, useState } from 'react'
import { ArrowDownToLine, CalendarDays, Clock3, RefreshCw, Search, ShieldCheck, UsersRound } from 'lucide-react'
import { listarColaboradoresTangerino, consultarPontosTangerino } from '../services/tangerinoApi'

const caixa = {
  background:'#fff', border:'1px solid #ebe5e7', borderRadius:16, padding:20,
  boxShadow:'0 8px 24px rgba(25,15,18,.04)'
}
const botao = {
  display:'inline-flex', alignItems:'center', justifyContent:'center', gap:8,
  border:'1px solid #e8dfe4', borderRadius:10, background:'#fff',
  padding:'10px 14px', fontWeight:800, cursor:'pointer'
}
function dataLocal() {
  return new Intl.DateTimeFormat('en-CA',{timeZone:'America/Bahia',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date())
}
function mesLocal() { return dataLocal().slice(0,7) }
function intervalo(mes) {
  const [a,m] = mes.split('-').map(Number)
  const fim = new Date(Date.UTC(a,m,0)).getUTCDate()
  return { inicio:mes+'-01', fim:mes+'-'+String(fim).padStart(2,'0') }
}
function dataBR(s) {
  if (!s) return '—'
  const dia = /^\d{4}-\d{2}-\d{2}/.exec(String(s))
  return dia ? dia[0].split('-').reverse().join('/') : String(s)
}
function formatarHora(iso) {
  if (!iso) return '—'
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? '—' :
    new Intl.DateTimeFormat('pt-BR',{timeZone:'America/Bahia',hour:'2-digit',minute:'2-digit'}).format(d)
}
function diaPonto(p) {
  const original = p.data ? /^\d{4}-\d{2}-\d{2}/.exec(String(p.data)) : null
  if (original) return original[0]
  const iso = p.entrada || p.saida
  if (!iso) return null
  return new Intl.DateTimeFormat('en-CA',{timeZone:'America/Bahia',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(iso))
}
function duracao(entrada,saida) {
  if (!entrada || !saida) return null
  const ms = new Date(saida) - new Date(entrada)
  return Number.isFinite(ms) && ms>=0 ? Math.round(ms/60000) : null
}
function textoMinutos(v) {
  if (v === null || v === undefined) return '—'
  return Math.floor(v/60)+'h '+String(v%60).padStart(2,'0')+'min'
}

export default function PontoPage() {
  const [colaboradores,setColaboradores] = useState([])
  const [selecionado,setSelecionado] = useState('')
  const [busca,setBusca] = useState('')
  const [mes,setMes] = useState(mesLocal())
  const [pontos,setPontos] = useState([])
  const [sincronizadoEm,setSincronizadoEm] = useState(null)
  const [consultaEm,setConsultaEm] = useState(null)
  const [carregandoEquipe,setCarregandoEquipe] = useState(true)
  const [carregandoPontos,setCarregandoPontos] = useState(false)
  const [erroEquipe,setErroEquipe] = useState('')
  const [erroPontos,setErroPontos] = useState('')

  async function carregarEquipe(atualizar=false) {
    setCarregandoEquipe(true)
    setErroEquipe('')
    try {
      const r = await listarColaboradoresTangerino(atualizar)
      const lista = r.colaboradores || []
      setColaboradores(lista)
      setSincronizadoEm(r.sincronizadoEm)
      setSelecionado(atual => lista.some(c=>c.id===atual) ? atual : (lista[0]?.id || ''))
    } catch(e) {
      setErroEquipe(e.message || 'Não foi possível consultar o Tangerino.')
      // Em caso de erro, não exibir cadastros antigos do AVANTE CX.
      setColaboradores([])
      setSelecionado('')
      setPontos([])
    } finally {
      setCarregandoEquipe(false)
    }
  }

  useEffect(()=>{
    carregarEquipe()
    const id = window.setInterval(()=>carregarEquipe(true),15*60*1000)
    return ()=>window.clearInterval(id)
  },[])

  useEffect(()=>{
    if (!selecionado || !mes) {
      setPontos([])
      return
    }
    let ativo = true
    const {inicio,fim} = intervalo(mes)
    setCarregandoPontos(true)
    setErroPontos('')
    setPontos([])
    consultarPontosTangerino(selecionado,inicio,fim)
      .then(r=>{
        if (!ativo) return
        setPontos(r.pontos || [])
        setConsultaEm(r.consultadoEm)
      })
      .catch(e=>{if (ativo) setErroPontos(e.message || 'Falha ao consultar as marcações.')})
      .finally(()=>{if (ativo) setCarregandoPontos(false)})
    return ()=>{ativo=false}
  },[selecionado,mes,sincronizadoEm])

  const equipeFiltrada = useMemo(()=>colaboradores.filter(c=>
    [c.nome,c.cargo,c.setor].some(v=>String(v||'').toLocaleLowerCase('pt-BR').includes(busca.toLocaleLowerCase('pt-BR')))
  ),[colaboradores,busca])
  const pessoa = colaboradores.find(c=>c.id===selecionado)
  const dias = useMemo(()=>{
    const grupos = new Map()
    for (const p of pontos) {
      const dia = diaPonto(p)
      if (!dia) continue
      if (!grupos.has(dia)) grupos.set(dia,[])
      grupos.get(dia).push(p)
    }
    return Array.from(grupos.entries()).sort(([a],[b])=>b.localeCompare(a))
  },[pontos])
  const aprovados = pontos.filter(p=>String(p.status).toUpperCase()==='APPROVED')
  const minutosConfirmados = aprovados.reduce((n,p)=>n+(duracao(p.entrada,p.saida)||0),0)

  function exportarCsv() {
    const linhas = [
      ['Data','Colaborador','Entrada','Saída','Status','Observação'],
      ...pontos.map(p=>[dataBR(diaPonto(p)),pessoa?.nome||'',formatarHora(p.entrada),formatarHora(p.saida),p.status,p.observacao])
    ]
    const csv = '\uFEFF'+linhas.map(l=>l.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(';')).join('\r\n')
    const url = URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}))
    const a = document.createElement('a')
    a.href=url;a.download='ponto-tangerino-'+selecionado+'-'+mes+'.csv';a.click()
    URL.revokeObjectURL(url)
  }

  return <div style={{display:'grid',gap:20}}>
    <div className="page-heading row-between" style={{alignItems:'flex-start',flexWrap:'wrap',gap:16}}>
      <div>
        <span className="eyebrow">INTEGRAÇÃO • SÓLIDES PONTO</span>
        <h1>Ponto Tangerino</h1>
        <p>Colaboradores e marcações consultados exclusivamente no Tangerino, sem registros ou ajustes pelo AVANTE CX.</p>
      </div>
      <button type="button" style={botao} disabled={carregandoEquipe} onClick={()=>carregarEquipe(true)}>
        <RefreshCw size={16}/> {carregandoEquipe?'Atualizando...':'Sincronizar agora'}
      </button>
    </div>
    <div style={{...caixa,background:'#faf8f9',display:'flex',gap:12,alignItems:'center',flexWrap:'wrap'}}>
      <ShieldCheck size={22} color="#a71956"/>
      <div style={{flex:1,minWidth:210}}>
        <strong>Fonte oficial: Tangerino (somente leitura)</strong>
        <small style={{display:'block',marginTop:4,color:'#766c72'}}>
          Atualização automática da lista a cada 15 minutos.
          {sincronizadoEm?' Última consulta: '+new Date(sincronizadoEm).toLocaleString('pt-BR',{timeZone:'America/Bahia'})+'.':''}
        </small>
      </div>
    </div>

    {erroEquipe&&<div className="error-box" role="alert">{erroEquipe}</div>}
    <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(min(100%,320px),1fr))',gap:18,alignItems:'start'}}>
      <section style={caixa}>
        <div style={{display:'flex',alignItems:'center',gap:8,marginBottom:14}}>
          <UsersRound size={18}/><h2 style={{margin:0,fontSize:19}}>Colaboradores</h2>
          <span className="status-pill">{colaboradores.length}</span>
        </div>
        <div style={{position:'relative',marginBottom:14}}>
          <Search size={17} style={{position:'absolute',left:12,top:13,color:'#887982'}}/>
          <input className="search-input" style={{width:'100%',paddingLeft:39}} placeholder="Buscar nome, setor ou cargo" value={busca} onChange={e=>setBusca(e.target.value)} aria-label="Buscar colaboradores"/>
        </div>
        {carregandoEquipe&&!colaboradores.length&&<p>Consultando colaboradores do Tangerino...</p>}
        {!carregandoEquipe&&!erroEquipe&&!colaboradores.length&&<p>Nenhum colaborador retornado pelo Tangerino.</p>}
        <div style={{maxHeight:550,overflowY:'auto',display:'grid',gap:7}}>
          {equipeFiltrada.map(c=><button key={c.id} type="button" onClick={()=>setSelecionado(c.id)}
            style={{...botao,width:'100%',textAlign:'left',justifyContent:'flex-start',background:selecionado===c.id?'#fceff4':'#fff',borderColor:selecionado===c.id?'#e9b3c9':'#ece8eb',gap:12}}>
            <span style={{width:36,height:36,borderRadius:12,background:'#f0e3e9',color:'#a71956',display:'grid',placeItems:'center',fontWeight:900,flexShrink:0}}>
              {String(c.nome||'?').charAt(0).toLocaleUpperCase('pt-BR')}
            </span>
            <span style={{flex:1,minWidth:0}}>
              <strong style={{display:'block',fontSize:13,overflowWrap:'anywhere'}}>{c.nome}</strong>
              <small style={{display:'block',fontWeight:400,color:'#8e7e85',marginTop:3}}>{[c.cargo,c.setor].filter(Boolean).join(' • ')||'Cadastro Tangerino'}</small>
            </span>
            <small style={{fontWeight:700,color:c.ativo?'#258355':'#967780'}}>{c.ativo?'Ativo':'Inativo'}</small>
          </button>)}
        </div>
      </section>

      <section style={{...caixa,display:'grid',gap:16}}>
        <div style={{display:'flex',alignItems:'center',gap:8,flexWrap:'wrap'}}>
          <Clock3 size={19}/><h2 style={{margin:0,fontSize:19}}>Espelho de marcações</h2>
        </div>
        {pessoa&&<div style={{padding:14,borderRadius:12,background:'#f9f5f7'}}>
          <strong>{pessoa.nome}</strong>
          <small style={{display:'block',color:'#8d7a83',marginTop:4}}>ID Tangerino: {pessoa.id}</small>
        </div>}
        <label style={{display:'grid',gap:8,fontWeight:700}}>
          <span style={{display:'flex',alignItems:'center',gap:6}}><CalendarDays size={16}/> Mês de consulta</span>
          <input type="month" value={mes} onChange={e=>setMes(e.target.value)} style={{width:'100%'}}/>
        </label>
        {erroPontos&&<div className="error-box" role="alert">{erroPontos}</div>}
        {pessoa&&<div style={{display:'grid',gridTemplateColumns:'repeat(2,minmax(0,1fr))',gap:10}}>
          <div style={{padding:14,borderRadius:12,background:'#f8f5f6'}}>
            <small>Registros do período</small><strong style={{display:'block',fontSize:25,marginTop:6}}>{carregandoPontos?'…':pontos.length}</strong>
          </div>
          <div style={{padding:14,borderRadius:12,background:'#f8f5f6'}}>
            <small>Horas de marcações aprovadas</small>
            <strong style={{display:'block',fontSize:23,marginTop:6}}>{carregandoPontos?'…':textoMinutos(minutosConfirmados)}</strong>
          </div>
        </div>}
        <small style={{color:'#82747a'}}>O total soma apenas intervalos de entrada e saída completos e aprovados; não representa banco de horas ou folha fechada.</small>
        {carregandoPontos&&<p>Consultando marcações do Tangerino...</p>}
        {!carregandoPontos&&!erroPontos&&pessoa&&!pontos.length&&<p>Nenhuma marcação encontrada no período selecionado.</p>}
        {dias.map(([dia,registros])=><div key={dia} style={{border:'1px solid #eee7e9',borderRadius:12,overflow:'hidden'}}>
          <div style={{background:'#faf7f8',padding:'11px 13px',fontWeight:800}}>{dataBR(dia)}</div>
          {registros.map((p,i)=><div key={p.id+'-'+i} style={{padding:'12px 13px',display:'flex',alignItems:'center',gap:12,flexWrap:'wrap',borderTop:'1px solid #f2edef'}}>
            <div style={{flex:1,minWidth:150}}>
              <strong style={{display:'block',fontSize:14}}>{formatarHora(p.entrada)} → {formatarHora(p.saida)}</strong>
              {p.observacao&&<small style={{color:'#766a70'}}>{p.observacao}</small>}
            </div>
            <small className="status-pill">{p.status||'Status não informado'}</small>
            <strong style={{fontSize:13}}>{textoMinutos(duracao(p.entrada,p.saida))}</strong>
          </div>)}
        </div>)}
        <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:10,flexWrap:'wrap'}}>
          <small style={{color:'#887982'}}>{consultaEm?'Consultado em '+new Date(consultaEm).toLocaleString('pt-BR',{timeZone:'America/Bahia'}):''}</small>
          <button type="button" style={botao} disabled={!pontos.length||carregandoPontos} onClick={exportarCsv}>
            <ArrowDownToLine size={16}/> Exportar CSV
          </button>
        </div>
      </section>
    </div>
  </div>
}
