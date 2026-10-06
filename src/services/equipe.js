import { apiFetch } from './api'
export const equipeUsuarios = () => apiFetch('/equipe/usuarios')
export const equipeAtividades = () => apiFetch('/equipe/atividades')
export const equipeResumo = () => apiFetch('/equipe/resumo')
export const equipeCriar = dados => apiFetch('/equipe/atividades', { method: 'POST', body: JSON.stringify(dados) })
export const equipeAtualizar = (id,dados) => apiFetch('/equipe/atividades/' + encodeURIComponent(id), { method: 'PUT', body: JSON.stringify(dados) })
export const equipeExcluir = id => apiFetch('/equipe/atividades/' + encodeURIComponent(id), { method: 'DELETE' })
export const equipeQuestionario = () => apiFetch('/equipe/perfil/questionario')
export const equipeMeuPerfil = () => apiFetch('/equipe/perfil/meu')
export const equipePerfilSalvar = dados => apiFetch('/equipe/perfil/respostas', { method: 'POST', body: JSON.stringify(dados) })
export const equipePerfilGeral = () => apiFetch('/equipe/perfil/equipe')

export const equipeFeedbacks = colaboradorId => apiFetch('/equipe/feedbacks' + (colaboradorId ? '?colaboradorId=' + encodeURIComponent(colaboradorId) : ''))
export const equipeCriarFeedback = dados => apiFetch('/equipe/feedbacks', { method: 'POST', body: JSON.stringify(dados) })
