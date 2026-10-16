// Padroniza texto para buscas sem diferenciar acentos e maiúsculas.
export function normalizarBusca(valor) {
  return String(valor ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
}
