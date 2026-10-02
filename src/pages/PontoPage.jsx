import { useEffect, useMemo, useState } from 'react'
import { ArrowDownToLine, CalendarDays, Clock3, Printer, RefreshCw, Search, ShieldCheck, UsersRound } from 'lucide-react'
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

  function escaparHtml(v) {
    return String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
  }

  function gerarPdf() {
    if (!pessoa || !pontos.length) return
    const [ano,numeroMes] = mes.split('-')
    const tituloMes = new Intl.DateTimeFormat('pt-BR',{month:'long',year:'numeric',timeZone:'America/Bahia'})
      .format(new Date(Number(ano),Number(numeroMes)-1,1))
    const linhas = pontos
      .slice()
      .sort((x,y)=>String(diaPonto(x)||'').localeCompare(String(diaPonto(y)||'')) || String(x.entrada||'').localeCompare(String(y.entrada||'')))
      .map(p=>`
        <tr>
          <td>${escaparHtml(dataBR(diaPonto(p)))}</td>
          <td>${escaparHtml(formatarHora(p.entrada))}</td>
          <td>${escaparHtml(formatarHora(p.saida))}</td>
          <td>${escaparHtml(textoMinutos(duracao(p.entrada,p.saida)))}</td>
          <td><span class="status">${escaparHtml(p.status||'—')}</span></td>
          <td>${escaparHtml(p.observacao||'—')}</td>
        </tr>`).join('')

    const janela = window.open('','_blank','width=960,height=760')
    if (janela) janela.opener = null
    if (!janela) {
      alert('O navegador bloqueou a janela de impressão. Permita pop-ups para o AVANTE CX e tente novamente.')
      return
    }

    janela.document.write(`<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<title>Espelho de marcações - ${escaparHtml(pessoa.nome)} - ${escaparHtml(tituloMes)}</title>
<style>
  @page{size:A4;margin:14mm}
  *{box-sizing:border-box}
  body{font-family:Arial,Helvetica,sans-serif;color:#1d2433;margin:0;background:#fff;font-size:11px}
  .brand{display:flex;align-items:center;justify-content:space-between;border-bottom:4px solid #ef4b87;padding-bottom:14px;margin-bottom:18px}
  .brand-left{display:flex;align-items:center;gap:12px}
  .brand-mark{width:46px;height:46px;border-radius:12px;background:linear-gradient(145deg,#242038,#ef4b87);display:grid;place-items:center;color:#fff;font-weight:900;font-size:18px}
  .brand h1{margin:0;color:#242038;font-size:20px;line-height:1.05}.brand h1 span{color:#ef4b87}.brand p{margin:4px 0 0;color:#73798a;font-size:9px;text-transform:uppercase;letter-spacing:.12em;font-weight:700}
  .report-label{font-size:9px;color:#9b5b75;text-transform:uppercase;letter-spacing:.14em;font-weight:800;text-align:right}
  .hero{display:grid;grid-template-columns:1.3fr .7fr;gap:12px;margin-bottom:14px}
  .card{border:1px solid #e8e3e8;border-radius:12px;padding:12px;background:#fbf9fb}
  .card small{display:block;color:#7f7580;font-size:9px;text-transform:uppercase;letter-spacing:.06em;margin-bottom:5px}.card strong{font-size:14px}
  .stats{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:12px 0 16px}.stat{border:1px solid #eee7eb;border-radius:10px;padding:10px}.stat span{display:block;color:#817782;font-size:9px}.stat b{display:block;font-size:18px;margin-top:4px;color:#242038}
  table{width:100%;border-collapse:collapse;margin-top:8px}thead th{background:#242038;color:#fff;font-size:9px;text-transform:uppercase;letter-spacing:.05em;padding:8px 7px;text-align:left}tbody td{border-bottom:1px solid #eee8ec;padding:8px 7px;vertical-align:top}tbody tr:nth-child(even){background:#fcfafb}
  .status{display:inline-block;border-radius:999px;padding:3px 7px;background:#f4edf1;color:#713b55;font-size:8px;font-weight:800}
  .note{margin:12px 0;padding:10px 12px;border-left:3px solid #ef4b87;background:#fff8fb;color:#6f6570;line-height:1.5}
  footer{margin-top:18px;padding-top:10px;border-top:1px solid #e8e3e8;display:flex;justify-content:space-between;gap:12px;color:#88808a;font-size:8px}
  .no-print{margin:0 0 14px;padding:10px;border:1px solid #e5dbe1;border-radius:10px;background:#fff8fb;display:flex;justify-content:space-between;align-items:center;gap:10px}
  .no-print button{border:0;border-radius:8px;background:#242038;color:#fff;padding:9px 13px;font-weight:800;cursor:pointer}
  @media print{.no-print{display:none}body{-webkit-print-color-adjust:exact;print-color-adjust:exact}}
</style>
</head>
<body>
<div class="no-print"><span>Relatório pronto. Use a impressão do navegador para salvar em PDF ou imprimir.</span><button onclick="window.print()">Imprimir / Salvar PDF</button></div>
<header class="brand">
  <div class="brand-left">
    <div class="brand-mark">S</div>
    <div><h1>Sólides <span>Ponto</span></h1><p>Espelho de marcações</p></div>
  </div>
  <div class="report-label">Relatório de ponto<br>Dados via integração Tangerino</div>
</header>
<section class="hero">
  <div class="card"><small>Colaborador</small><strong>${escaparHtml(pessoa.nome)}</strong><div style="margin-top:5px;color:#837984">ID Tangerino: ${escaparHtml(pessoa.id)}</div></div>
  <div class="card"><small>Período consultado</small><strong style="text-transform:capitalize">${escaparHtml(tituloMes)}</strong></div>
</section>
<section class="stats">
  <div class="stat"><span>Registros do período</span><b>${pontos.length}</b></div>
  <div class="stat"><span>Registros aprovados</span><b>${aprovados.length}</b></div>
  <div class="stat"><span>Horas aprovadas</span><b>${escaparHtml(textoMinutos(minutosConfirmados))}</b></div>
</section>
<div class="note">O total considera somente intervalos completos de entrada e saída com status aprovado. Este relatório reproduz os dados consultados na integração com o Sólides Ponto/Tangerino e não substitui folha fechada ou banco de horas oficial.</div>
<table>
<thead><tr><th>Data</th><th>Entrada</th><th>Saída</th><th>Duração</th><th>Status</th><th>Observação</th></tr></thead>
<tbody>${linhas}</tbody>
</table>
<footer>
  <span>Gerado pelo AVANTE CX • Integração Sólides Ponto</span>
  <span>Gerado em ${new Date().toLocaleString('pt-BR',{timeZone:'America/Bahia'})}</span>
</footer>
<script>window.addEventListener('load',()=>setTimeout(()=>window.print(),250))</script>
</body>
</html>`)
    janela.document.close()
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
          <div style={{display:'flex',gap:8,flexWrap:'wrap'}}>
            <button type="button" style={botao} disabled={!pontos.length||carregandoPontos} onClick={gerarPdf}>
              <Printer size={16}/> Gerar / Imprimir PDF
            </button>
            <button type="button" style={botao} disabled={!pontos.length||carregandoPontos} onClick={exportarCsv}>
              <ArrowDownToLine size={16}/> Exportar CSV
            </button>
          </div>
        </div>
      </section>
    </div>
  </div>
}
