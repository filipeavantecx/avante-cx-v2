const TITULOS = {
  ENTRADA: 'Entrada',
  INICIO_INTERVALO: 'Início do intervalo',
  FIM_INTERVALO: 'Fim do intervalo',
  SAIDA: 'Saída'
}

function texto(v){ return String(v ?? '') }
function htmlSeguro(v){
  return texto(v).replace(/[&<>"']/g, char => ({
    '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
  }[char]))
}
function dataBR(v){
  const d = texto(v).slice(0,10)
  return /^\d{4}-\d{2}-\d{2}$/.test(d)
    ? d.slice(8,10)+'/'+d.slice(5,7)+'/'+d.slice(0,4)
    : (d || '-')
}
function horaBR(v){
  if(!v) return '-'
  const d=new Date(v)
  return Number.isNaN(d.getTime()) ? '-' : d.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})
}
function duracao(minutos){
  const n=Number(minutos||0)
  return (n<0?'-':'')+Math.floor(Math.abs(n)/60)+'h '+String(Math.abs(n)%60).padStart(2,'0')+'min'
}
function nomeArquivo(nome,mes){
  const nomeLimpo=texto(nome).normalize('NFD').replace(/[\u0300-\u036f]/g,'')
    .replace(/[^a-zA-Z0-9-]+/g,'-').replace(/^-+|-+$/g,'').slice(0,65)
  return 'Ponto-AVANTE-'+(nomeLimpo||'Colaborador')+'-'+mes+'.pdf'
}
function linhas(espelho){
  return (espelho?.dias||[]).map(d=>({
    data: dataBR(d.data),
    registros: (d.registros||[]).map(r=>(TITULOS[r.tipo]||r.tipo)+' '+horaBR(r.registrado_em)+(r.ajustado?' (ajuste)':'')).join(' | ') || '-',
    previsto:duracao(d.minutos_previstos),
    trabalhado:duracao(d.minutos_trabalhados),
    saldo:duracao(d.saldo_minutos),
    status:texto(d.status||'-')
  }))
}
function validar(funcionario,mes,espelho){
  if(!funcionario?.nome_completo || !/^\d{4}-\d{2}$/.test(texto(mes)) || !espelho?.dias || !espelho?.totais){
    throw new Error('O relatório ainda não está disponível. Aguarde o carregamento do espelho mensal.')
  }
}
function resumo(espelho){
  const t=espelho?.totais||{}
  return [
    ['Previsto',duracao(t.minutos_previstos)],
    ['Trabalhado',duracao(t.minutos_trabalhados)],
    ['Banco de horas',duracao(t.saldo_minutos)],
    ['Faltas',texto(Number(t.faltas||0))]
  ]
}
export function imprimirRelatorioPonto(funcionario,mes,espelho,periodo){
  validar(funcionario,mes,espelho)
  const win=window.open('','_blank')
  if(!win) throw new Error('O navegador bloqueou a janela de impressão. Permita pop-ups para este site.')
  const perfil=[funcionario.cargo,funcionario.setor].filter(Boolean).join(' • ')
  const trs=linhas(espelho).map(d=>`<tr>
    <td>${htmlSeguro(d.data)}</td><td>${htmlSeguro(d.registros)}</td>
    <td>${htmlSeguro(d.previsto)}</td><td>${htmlSeguro(d.trabalhado)}</td>
    <td>${htmlSeguro(d.saldo)}</td><td>${htmlSeguro(d.status)}</td>
  </tr>`).join('')
  const cards=resumo(espelho).map(([k,v])=>`<span><small>${htmlSeguro(k)}</small><b>${htmlSeguro(v)}</b></span>`).join('')
  const html=`<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"/>
  <title>Espelho de ponto - ${htmlSeguro(funcionario.nome_completo)}</title>
  <style>
    @page{size:A4 landscape;margin:12mm}
    body{font-family:Arial,sans-serif;color:#202024;margin:0}
    header{border-bottom:3px solid #d81b60;padding-bottom:12px;margin-bottom:16px}
    h1{font-size:20px;margin:6px 0}h2{font-size:15px;margin:0}
    p{font-size:12px;margin:4px 0}
    .marca{font-weight:800;color:#d81b60;letter-spacing:1px}
    .resumo{display:flex;gap:12px;margin:14px 0}
    .resumo span{border:1px solid #ddd;border-radius:7px;padding:10px;flex:1}
    .resumo small{display:block;color:#555}
    .resumo b{display:block;font-size:16px;margin-top:5px}
    table{width:100%;border-collapse:collapse;font-size:10px;table-layout:fixed}
    th{background:#fce8f0;text-align:left}
    th,td{padding:7px 5px;border:1px solid #ddd;vertical-align:top;overflow-wrap:anywhere}
    th:nth-child(1){width:9%}th:nth-child(2){width:43%}
    th:nth-child(3),th:nth-child(4),th:nth-child(5){width:11%}
    th:nth-child(6){width:15%}
    tr{break-inside:avoid}thead{display:table-header-group}
    footer{font-size:10px;margin-top:18px;color:#555}
    @media screen {body{padding:18px}}
  </style></head><body>
    <header><div class="marca">AVANTE CX</div>
      <h1>Relatório de ponto • Espelho por período</h1>
      <h2>${htmlSeguro(funcionario.nome_completo)}</h2>
      <p>${htmlSeguro(perfil)} | Período: ${htmlSeguro(periodo||mes.slice(5,7)+'/'+mes.slice(0,4))}</p>
    </header>
    <section class="resumo">${cards}</section>
    <table><thead><tr><th>Data</th><th>Marcações</th><th>Previsto</th><th>Trabalhado</th><th>Saldo</th><th>Status</th></tr></thead>
    <tbody>${trs}</tbody></table>
    <footer>Emitido em ${htmlSeguro(new Date().toLocaleString('pt-BR'))} • Relatório gerado a partir do Ponto AVANTE.</footer>
  </body></html>`
  win.document.open();win.document.write(html);win.document.close()
  win.focus()
  win.addEventListener('load',()=>{win.print()},{once:true})
}
export async function gerarPdfRelatorioPonto(funcionario,mes,espelho,periodo,nomePeriodo){
  validar(funcionario,mes,espelho)
  const { jsPDF } = await import('jspdf')
  const doc = new jsPDF({orientation:'landscape',unit:'mm',format:'a4'})
  const pw=doc.internal.pageSize.getWidth()
  const ph=doc.internal.pageSize.getHeight()
  const margem=12
  const larguras=[22,128,31,31,31,30]
  const xs=[margem]
  for(let i=0;i<larguras.length;i++)xs.push(xs[i]+larguras[i])
  let y=13
  let pagina=0
  function novaPagina(){
    if(pagina)doc.addPage()
    pagina++
    doc.setFont('helvetica','bold')
    doc.setFontSize(14);doc.setTextColor(205,23,93)
    doc.text('AVANTE CX  |  RELATÓRIO DE PONTO',margem,13)
    doc.setDrawColor(205,23,93);doc.line(margem,17,pw-margem,17)
    doc.setFont('helvetica','normal');doc.setFontSize(8);doc.setTextColor(60)
    doc.text('Colaborador: '+funcionario.nome_completo,margem,23)
    doc.text('Período: '+(periodo||mes.slice(5,7)+'/'+mes.slice(0,4)),pw-margem,23,{align:'right'})
    y=29
  }
  function cabecalho(){
    const titulos=['Data','Marcações','Previsto','Trabalhado','Saldo','Status']
    doc.setFillColor(247,229,238);doc.rect(margem,y,pw-2*margem,9,'F')
    doc.setFont('helvetica','bold');doc.setFontSize(8);doc.setTextColor(35)
    titulos.forEach((t,i)=>doc.text(t,xs[i]+2,y+5.8))
    y+=9
  }
  novaPagina()
  doc.setFont('helvetica','normal');doc.setFontSize(9)
  doc.text([funcionario.cargo,funcionario.setor].filter(Boolean).join(' | ').slice(0,120),margem,y)
  y+=7
  resumo(espelho).forEach(([label,valor],i)=>{
    const x=margem+i*68.25
    doc.setDrawColor(226);doc.roundedRect(x,y,65.5,16,2,2)
    doc.setFont('helvetica','normal');doc.setFontSize(8);doc.text(label,x+3,y+5)
    doc.setFont('helvetica','bold');doc.setFontSize(11);doc.text(valor,x+3,y+12)
  })
  y+=22
  cabecalho()
  doc.setFontSize(8)
  for(const row of linhas(espelho)){
    const vals=[row.data,row.registros,row.previsto,row.trabalhado,row.saldo,row.status]
    const wrapped=vals.map((v,i)=>doc.splitTextToSize(v,larguras[i]-4))
    const altura=Math.max(9,Math.max(...wrapped.map(a=>a.length))*4+3)
    if(y+altura>ph-15){novaPagina();cabecalho()}
    doc.setDrawColor(225)
    doc.rect(margem,y,pw-2*margem,altura)
    for(let i=1;i<larguras.length;i++)doc.line(xs[i],y,xs[i],y+altura)
    doc.setFont('helvetica','normal');doc.setTextColor(40);doc.setFontSize(8)
    wrapped.forEach((parts,i)=>doc.text(parts,xs[i]+2,y+5,{lineHeightFactor:1.25}))
    y+=altura
  }
  const total=doc.internal.getNumberOfPages()
  for(let page=1;page<=total;page++){
    doc.setPage(page)
    doc.setFont('helvetica','normal');doc.setFontSize(8);doc.setTextColor(115)
    doc.text('Emitido em '+new Date().toLocaleString('pt-BR'),margem,ph-6)
    doc.text('Página '+page+' de '+total,pw-margem,ph-6,{align:'right'})
  }
  doc.save(nomeArquivo(funcionario.nome_completo,nomePeriodo||mes))
}
