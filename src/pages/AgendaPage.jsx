import { normalizarBusca } from '../utils/normalizarBusca'
import { useEffect, useMemo, useState } from 'react'
import {
  carregarAgendaModulo,
  statusGoogleAgenda,
  criarCompromissoAgenda,
  atualizarCompromissoAgenda,
  atualizarEventoGoogleAgenda,
  cancelarCompromissoAgenda
} from '../services/api'
import { useAuth } from '../context/AuthContext'

function texto(v, fallback = '—') {
  const s = String(v ?? '').trim()
  return s || fallback
}

function ymdLocal(date = new Date()) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function dataBR(v) {
  const s = String(v || '').slice(0, 10)
  const [a, m, d] = s.split('-')
  return a && m && d ? `${d}/${m}/${a}` : texto(v)
}

function hora(v) {
  const s = String(v || '').trim()
  return s ? s.slice(0, 5) : '—'
}

function eventoId(e) {
  return e?.AGENDA_ID || e?.agenda_id || e?.id || ''
}

function eventoLocal(e) {
  return String(e?.FONTE || '').toUpperCase() !== 'GOOGLE' && !String(eventoId(e)).startsWith('GOOGLE_')
}

function nomePorId(lista, id, chave) {
  const alvo = String(id || '')
  const item = lista.find((x) => String(x?.[chave] || '') === alvo)
  return item?.NOME_COMPLETO || item?.nome_completo || ''
}

function classeStatus(status) {
  const s = String(status || '').toUpperCase()
  if (s.includes('CANCEL')) return 'agenda-badge agenda-badge-danger'
  if (s.includes('REALIZ') || s.includes('CONCLU')) return 'agenda-badge agenda-badge-ok'
  return 'agenda-badge agenda-badge-pending'
}

const formVazio = {
  TITULO: '',
  TIPO_EVENTO: 'REUNIAO',
  ID_CLIENTE: '',
  ID_FUNCIONARIO: '',
  ID_SESSAO: '',
  DATA: '',
  HORA_INICIO: '09:00',
  HORA_FIM: '10:00',
  LOCAL: '',
  DESCRICAO: '',
  CONVIDADOS: '',
  STATUS: 'AGENDADO'
}

function Campo({ label, children, full = false }) {
  return (
    <label className={`agenda-field ${full ? 'agenda-field-full' : ''}`}>
      <span>{label}</span>
      {children}
    </label>
  )
}

function ModalAgenda({ titulo, form, setForm, clientes, funcionarios, salvando, onClose, onSave, origemGoogle = false, erro = '' }) {
  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="client-modal client-form-modal agenda-modal">
        <div className="client-modal-header">
          <div>
            <p className="eyebrow pink">AGENDA V2.0</p>
            <h2>{titulo}</h2>
          </div>
          <button className="modal-close" onClick={onClose} type="button">×</button>
        </div>

        {erro && <div className="error-box agenda-message" role="alert">{erro}</div>}
        {origemGoogle && <p className="agenda-google-edit-notice" role="status">
          Evento original do Google Calendar: as alterações serão sincronizadas no mesmo compromisso, sem duplicação.
          Eventos de dia inteiro preservam a duração original.
        </p>}
        <div className="agenda-form-grid">
          <Campo label="Título" full>
            <input autoFocus value={form.TITULO} onChange={(e) => setForm({ ...form, TITULO: e.target.value })} placeholder="Ex.: Reunião de acompanhamento" />
          </Campo>

          {!origemGoogle && <>          <Campo label="Tipo de compromisso">
            <select value={form.TIPO_EVENTO} onChange={(e) => setForm({ ...form, TIPO_EVENTO: e.target.value })}>
              <option value="REUNIAO">Reunião</option>
              <option value="MENTORIA">Mentoria</option>
              <option value="CONSULTORIA">Consultoria</option>
              <option value="SESSAO">Sessão</option>
              <option value="EVENTO">Evento</option>
              <option value="TREINAMENTO">Treinamento</option>
              <option value="OUTRO">Outro</option>
            </select>
          </Campo></>}

          {!origemGoogle && <>          <Campo label="Status">
            <select value={form.STATUS} onChange={(e) => setForm({ ...form, STATUS: e.target.value })}>
              <option value="AGENDADO">Agendado</option>
              <option value="CONFIRMADO">Confirmado</option>
              <option value="REALIZADO">Realizado</option>
            </select>
          </Campo></>}

          <Campo label="Data">
            <input type="date" value={form.DATA} onChange={(e) => setForm({ ...form, DATA: e.target.value })} />
          </Campo>

          {origemGoogle && form.DIA_INTEIRO
            ? <div className="agenda-all-day-note">Compromisso de dia inteiro — sem alteração de horário.</div>
            : <>          <Campo label="Hora início">
            <input type="time" value={String(form.HORA_INICIO || '').slice(0, 5)} onChange={(e) => setForm({ ...form, HORA_INICIO: e.target.value })} />
          </Campo>

          <Campo label="Hora fim">
            <input type="time" value={String(form.HORA_FIM || '').slice(0, 5)} onChange={(e) => setForm({ ...form, HORA_FIM: e.target.value })} />
          </Campo></>}

          {!origemGoogle && <>          <Campo label="Cliente">
            <select value={form.ID_CLIENTE || ''} onChange={(e) => setForm({ ...form, ID_CLIENTE: e.target.value })}>
              <option value="">Sem cliente vinculado</option>
              {clientes.map((c) => <option key={c.ID_CLIENTE} value={c.ID_CLIENTE}>{c.NOME_COMPLETO}</option>)}
            </select>
          </Campo></>}

          {!origemGoogle && <>          <Campo label="Responsável">
            <select value={form.ID_FUNCIONARIO || ''} onChange={(e) => setForm({ ...form, ID_FUNCIONARIO: e.target.value })}>
              <option value="">Sem responsável vinculado</option>
              {funcionarios.map((f) => <option key={f.FUNCIONARIO_ID} value={f.FUNCIONARIO_ID}>{f.NOME_COMPLETO}</option>)}
            </select>
          </Campo></>}

          <Campo label="Local" full>
            <input value={form.LOCAL || ''} onChange={(e) => setForm({ ...form, LOCAL: e.target.value })} placeholder="Presencial, Google Meet, endereço..." />
          </Campo>

          <Campo label="Convidados por e-mail" full>
            <input value={form.CONVIDADOS || ''} onChange={(e) => setForm({ ...form, CONVIDADOS: e.target.value })} placeholder="email1@empresa.com, email2@empresa.com" />
          </Campo>

          <Campo label="Descrição" full>
            <textarea rows="4" value={form.DESCRICAO || ''} onChange={(e) => setForm({ ...form, DESCRICAO: e.target.value })} placeholder="Pauta, objetivo ou observações do compromisso" />
          </Campo>
        </div>

        <div className="client-modal-footer">
          <button className="secondary-button" onClick={onClose} disabled={salvando} type="button">Cancelar</button>
          <button className="primary-button" onClick={onSave} disabled={salvando} type="button">{salvando ? 'Salvando...' : 'Salvar compromisso'}</button>
        </div>
      </div>
    </div>
  )
}

export default function AgendaPage() {
  const { user } = useAuth()
  const gestor = ['ADMINISTRADOR','GESTOR'].includes(String(user?.perfil || '').toUpperCase())
  const [dados, setDados] = useState({ agenda: { eventos: [], periodoDias: 30 }, clientes: [], funcionarios: [] })
  const [google, setGoogle] = useState(null)
  const [periodoDias, setPeriodoDias] = useState(30)
  const [busca, setBusca] = useState('')
  const [loading, setLoading] = useState(true)
  const [erro, setErro] = useState('')
  const [sucesso, setSucesso] = useState('')
  const [modal, setModal] = useState('')
  const [form, setForm] = useState({ ...formVazio })
  const [editandoId, setEditandoId] = useState('')
  const [editandoGoogle, setEditandoGoogle] = useState(false)
  const [salvando, setSalvando] = useState(false)

  const eventos = Array.isArray(dados?.agenda?.eventos) ? dados.agenda.eventos : []
  const clientes = Array.isArray(dados?.clientes) ? dados.clientes : []
  const funcionarios = Array.isArray(dados?.funcionarios) ? dados.funcionarios : []

  async function carregar(dias = periodoDias) {
    setLoading(true)
    setErro('')
    try {
      const [agendaR, googleR] = await Promise.all([
        carregarAgendaModulo(dias),
        statusGoogleAgenda().catch(() => null)
      ])
      setDados(agendaR || { agenda: { eventos: [] }, clientes: [], funcionarios: [] })
      setGoogle(googleR)
    } catch (e) {
      setErro(e?.message || 'Não foi possível carregar a Agenda.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { carregar(periodoDias) }, [])

  const eventosFiltrados = useMemo(() => {
    const q = normalizarBusca(busca)
    if (!q) return eventos
    return eventos.filter((e) => {
      const cliente = nomePorId(clientes, e.ID_CLIENTE, 'ID_CLIENTE')
      const funcionario = nomePorId(funcionarios, e.ID_FUNCIONARIO, 'FUNCIONARIO_ID')
      return [e.TITULO, e.TIPO_EVENTO, e.LOCAL, e.DESCRICAO, e.CONVIDADOS, cliente, funcionario]
        .map((v) => normalizarBusca(v)).join(' ').includes(q)
    })
  }, [eventos, busca, clientes, funcionarios])

  const hoje = ymdLocal()
  const limite7 = (() => { const d = new Date(); d.setDate(d.getDate() + 7); return ymdLocal(d) })()
  const totalHoje = eventos.filter((e) => String(e.DATA || '').slice(0, 10) === hoje).length
  const total7 = eventos.filter((e) => {
    const d = String(e.DATA || '').slice(0, 10)
    return d && d >= hoje && d <= limite7
  }).length

  function novo() {
    setEditandoId('')
    setEditandoGoogle(false)
    setForm({ ...formVazio, DATA: hoje })
    setErro(''); setSucesso(''); setModal('form')
  }

  function editar(e) {
    const local = eventoLocal(e)
    if (!local && !gestor) return
    setEditandoGoogle(!local)
    setEditandoId(local ? eventoId(e) : e.GOOGLE_EVENT_ID)
    setForm({
      ...formVazio,
      ...e,
      DATA: String(e.DATA || '').slice(0, 10),
      HORA_INICIO: String(e.HORA_INICIO || '').slice(0, 5),
      HORA_FIM: String(e.HORA_FIM || '').slice(0, 5)
    })
    setErro(''); setSucesso(''); setModal('form')
  }

  async function salvar() {
    if (!String(form.TITULO || '').trim()) { setErro('Informe o título do compromisso.'); return }
    if (!form.DATA) { setErro('Informe a data do compromisso.'); return }

    setSalvando(true); setErro(''); setSucesso('')
    try {
      const r = editandoGoogle
        ? await atualizarEventoGoogleAgenda(editandoId, form)
        : editandoId
          ? await atualizarCompromissoAgenda(editandoId, form)
          : await criarCompromissoAgenda(form)
      setModal('')
      setSucesso(r?.mensagem || (editandoId ? 'Compromisso atualizado.' : 'Compromisso criado.'))
      await carregar(periodoDias)
    } catch (e) {
      setErro(e?.message || 'Não foi possível salvar o compromisso.')
    } finally {
      setSalvando(false)
    }
  }

  async function cancelar(e) {
    if (!eventoLocal(e)) return
    const titulo = texto(e.TITULO, 'este compromisso')
    if (!window.confirm(`Cancelar “${titulo}”?`)) return
    setErro(''); setSucesso('')
    try {
      const r = await cancelarCompromissoAgenda(eventoId(e))
      setSucesso(r?.mensagem || 'Compromisso cancelado.')
      await carregar(periodoDias)
    } catch (err) {
      setErro(err?.message || 'Não foi possível cancelar o compromisso.')
    }
  }

  async function alterarPeriodo(valor) {
    const dias = Number(valor)
    setPeriodoDias(dias)
    await carregar(dias)
  }

  return (
    <div className="agenda-page">
      <div className="agenda-heading-row">
        <div className="page-heading">
          <p className="eyebrow pink">AGENDA V2.0</p>
          <h1>Agenda</h1>
          <p>Compromissos do AVANTE CX integrados ao PostgreSQL e Google Calendar.</p>
        </div>
        <div className="agenda-heading-actions">
          <button className="secondary-button" type="button" onClick={() => carregar(periodoDias)} disabled={loading}>Atualizar</button>
          <button className="agenda-new-button" type="button" onClick={novo}>+ Novo compromisso</button>
        </div>
      </div>

      {erro && <div className="error-box agenda-message">{erro}</div>}
      {sucesso && <div className="agenda-success agenda-message">{sucesso}</div>}

      <div className="agenda-kpis">
        <div className="agenda-kpi"><span>Próximos compromissos</span><strong>{eventos.length}</strong></div>
        <div className="agenda-kpi"><span>Hoje</span><strong>{totalHoje}</strong></div>
        <div className="agenda-kpi"><span>Próximos 7 dias</span><strong>{total7}</strong></div>
        <div className="agenda-kpi">
          <span>Google Calendar</span>
          <strong className={google?.conectado ? 'agenda-google-ok' : 'agenda-google-off'}>{google?.conectado ? 'Conectado' : 'Não conectado'}</strong>
        </div>
      </div>

      <section className="agenda-panel">
        <div className="agenda-toolbar">
          <input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar por compromisso, cliente, responsável ou local..." />
          <select value={periodoDias} onChange={(e) => alterarPeriodo(e.target.value)}>
            <option value="7">Próximos 7 dias</option>
            <option value="30">Próximos 30 dias</option>
            <option value="60">Próximos 60 dias</option>
            <option value="90">Próximos 90 dias</option>
            <option value="180">Próximos 180 dias</option>
            <option value="365">Próximos 12 meses</option>
          </select>
        </div>

        {loading ? (
          <div className="agenda-empty">Carregando compromissos...</div>
        ) : eventosFiltrados.length === 0 ? (
          <div className="agenda-empty">Nenhum compromisso encontrado neste período.</div>
        ) : (
          <div className="agenda-table-wrap">
            <table className="agenda-table">
              <thead>
                <tr>
                  <th>Data / hora</th>
                  <th>Compromisso</th>
                  <th>Cliente</th>
                  <th>Responsável</th>
                  <th>Local</th>
                  <th>Origem</th>
                  <th>Status</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {eventosFiltrados.map((e, i) => {
                  const local = eventoLocal(e)
                  const cliente = nomePorId(clientes, e.ID_CLIENTE, 'ID_CLIENTE')
                  const funcionario = nomePorId(funcionarios, e.ID_FUNCIONARIO, 'FUNCIONARIO_ID')
                  return (
                    <tr key={eventoId(e) || `${e.DATA}-${e.HORA_INICIO}-${i}`}>
                      <td className="agenda-date-cell"><strong>{dataBR(e.DATA)}</strong><small>{e.DIA_INTEIRO ? 'Dia inteiro' : hora(e.HORA_INICIO)}{!e.DIA_INTEIRO && e.HORA_FIM ? ` – ${hora(e.HORA_FIM)}` : ''}</small></td>
                      <td><strong>{texto(e.TITULO)}</strong><small>{texto(e.TIPO_EVENTO, '')}</small></td>
                      <td>{texto(cliente)}</td>
                      <td>{texto(funcionario)}</td>
                      <td>{texto(e.LOCAL)}</td>
                      <td><span className={`agenda-source ${local ? 'agenda-source-crm' : 'agenda-source-google'}`}>{local ? 'AVANTE CX' : 'GOOGLE'}</span></td>
                      <td><span className={classeStatus(e.STATUS)}>{texto(e.STATUS, 'AGENDADO')}</span></td>
                      <td>
                        {local ? (
                          <div className="agenda-row-actions">
                            <button type="button" onClick={() => editar(e)}>Editar</button>
                            <button type="button" className="danger" onClick={() => cancelar(e)}>Cancelar</button>
                          </div>
                        ) : gestor ? (
                          <div className="agenda-row-actions">
                            <button type="button" onClick={() => editar(e)}>Editar no Google</button>
                          </div>
                        ) : <small className="agenda-readonly">Somente leitura</small>}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {modal === 'form' && (
        <ModalAgenda
          titulo={editandoId ? 'Editar compromisso' : 'Novo compromisso'}
          form={form}
          setForm={setForm}
          clientes={clientes}
          funcionarios={funcionarios}
          salvando={salvando}
          onClose={() => setModal('')}
          onSave={salvar}
          origemGoogle={editandoGoogle}
          erro={erro}
        />
      )}
    </div>
  )
}
