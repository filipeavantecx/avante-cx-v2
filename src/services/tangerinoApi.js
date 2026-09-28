import { apiFetch } from './api'

// Os dados desta tela vêm exclusivamente do Tangerino via backend do AVANTE CX.
export function listarColaboradoresTangerino(atualizar = false) {
  return apiFetch('/tangerino/colaboradores' + (atualizar ? '?atualizar=1' : ''))
}

export function consultarPontosTangerino(colaboradorId, inicio, fim) {
  const params = new URLSearchParams({
    colaborador_id: String(colaboradorId),
    inicio,
    fim
  })
  return apiFetch('/tangerino/pontos?' + params.toString())
}
