import { apiFetch } from './api'

export function listarFuncionariosPonto(){ return apiFetch('/ponto/funcionarios') }
export function carregarPontoHoje(funcionarioId){ return apiFetch(`/ponto/hoje?funcionario_id=${encodeURIComponent(funcionarioId)}`) }
export function baterPonto(funcionarioId,tipo){ return apiFetch('/ponto/bater',{method:'POST',body:JSON.stringify({funcionario_id:funcionarioId,tipo})}) }
export function carregarEspelhoPonto(funcionarioId,mes){ return apiFetch(`/ponto/espelho?funcionario_id=${encodeURIComponent(funcionarioId)}&mes=${encodeURIComponent(mes)}`) }
export function salvarConfigPonto(funcionarioId,dados){ return apiFetch(`/ponto/config/${encodeURIComponent(funcionarioId)}`,{method:'PATCH',body:JSON.stringify(dados)}) }
export function ajustarPonto(dados){ return apiFetch('/ponto/ajuste',{method:'POST',body:JSON.stringify(dados)}) }
export function carregarEscalaPonto(funcionarioId){ return apiFetch(`/ponto/escala/${encodeURIComponent(funcionarioId)}`) }
export function salvarEscalaPonto(funcionarioId,dias){ return apiFetch(`/ponto/escala/${encodeURIComponent(funcionarioId)}`,{method:'PUT',body:JSON.stringify({dias})}) }
