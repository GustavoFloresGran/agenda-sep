import type { Sessao, State } from './types'

export const nomeAluno = (s: State, id?: string) => s.alunos.find((a) => a.id === id)?.nome ?? '—'
export const nomeSup = (s: State, id?: string) => s.supervisores.find((a) => a.id === id)?.nome ?? '—'
export const nomePac = (s: State, id?: string) => s.pacientes.find((a) => a.id === id)?.nome ?? '—'
export const nomeSala = (s: State, id?: string) => s.salas.find((a) => a.id === id)?.nome ?? '—'
export const nomeAb = (s: State, id?: string | null) => s.abordagens.find((a) => a.id === id)?.nome ?? 'A definir'
export const nomeCat = (s: State, id: string) => s.categorias.find((a) => a.id === id)?.nome ?? id

/** Junta sessão + vínculo + paciente + aluno para exibir. */
export function detalheSessao(s: State, x: Sessao) {
  const v = s.vinculos.find((y) => y.id === x.vinculoId)!
  const p = s.pacientes.find((y) => y.id === v.pacienteId)!
  const a = s.alunos.find((y) => y.id === v.alunoId)!
  return { v, p, a }
}
