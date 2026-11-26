// Regras de negócio puras (sem efeitos colaterais): compatibilidade, faltas, fila, documentos.
import type { Aluno, Categoria, DocItem, Paciente, Sala, Sessao, Slot, State, Urgencia } from './types'
import { ehMenor, hoje, semestre } from './util'

// ---------- Documentos ----------
export function docsIniciaisPaciente(menor: boolean): DocItem[] {
  const na = (tipo: string): DocItem => ({ tipo, status: 'na' })
  const pend = (tipo: string): DocItem => ({ tipo, status: 'pendente' })
  return [
    { tipo: 'Ficha de inscrição', status: 'entregue', por: 'Paciente (formulário)', em: new Date().toISOString() },
    pend('Contrato de prestação de serviços'),
    pend('TCLE'),
    pend('Termo LGPD'),
    menor ? pend('Autorização de atendimento do menor') : na('Autorização de atendimento do menor'),
    menor ? pend('Autorização para o menor vir sozinho') : na('Autorização para o menor vir sozinho'),
    pend('Anamnese'),
    na('Formulário de Movimentação'),
  ]
}
export const docsIniciaisAluno = (): DocItem[] => [
  { tipo: 'Termo de compromisso de estágio', status: 'pendente' },
  { tipo: 'Ciência do POP e das normas de vestimenta', status: 'pendente' },
]
export const docsIniciaisSupervisor = (): DocItem[] => [{ tipo: 'Comprovante de CRP ativo', status: 'pendente' }]
export const docsPendentes = (docs: DocItem[]) => docs.filter((d) => d.status === 'pendente')

// ---------- Abordagem sugerida ----------
/** A abordagem ligada ao maior número de categorias marcadas vira a sugestão (categorias de triagem não contam). */
export function abordagemSugerida(cats: string[], categorias: Categoria[]): string | null {
  const conta = new Map<string, number>()
  for (const id of cats) {
    const c = categorias.find((x) => x.id === id)
    if (!c || c.triagem) continue
    c.abordagens.forEach((a, i) => conta.set(a, (conta.get(a) ?? 0) + (i === 0 ? 1.01 : 1)))
  }
  let melhor: string | null = null
  let max = 0
  conta.forEach((v, k) => {
    if (v > max) {
      max = v
      melhor = k
    }
  })
  return melhor
}
export const temTriagem = (cats: string[], categorias: Categoria[]) =>
  cats.some((id) => categorias.find((c) => c.id === id)?.triagem)

// ---------- Fila ----------
const PESO_URG: Record<Urgencia, number> = { alta: 0, media: 1, baixa: 2 }
export function filaOrdenada(s: State): Paciente[] {
  return s.pacientes
    .filter((p) => p.status === 'fila')
    .sort((a, b) => PESO_URG[a.urgencia] - PESO_URG[b.urgencia] || a.entradaFila.localeCompare(b.entradaFila))
}

// ---------- Ocupação de agenda ----------
export const vinculosAbertos = (s: State) => s.vinculos.filter((v) => v.status === 'ativo' || v.status === 'aguardando')
export const pacientesDoAluno = (s: State, alunoId: string) => vinculosAbertos(s).filter((v) => v.alunoId === alunoId)

export function alunoOcupado(s: State, alunoId: string, sl: Slot, ignorarVinculo?: string) {
  return vinculosAbertos(s).some((v) => v.alunoId === alunoId && v.slot === sl && v.id !== ignorarVinculo)
}
/** Sala livre no horário. Criança/adolescente vai para a sala infantil se estiver livre. */
export function salaLivre(s: State, sl: Slot, menor: boolean, ignorarVinculo?: string): Sala | undefined {
  const ocupadas = new Set(vinculosAbertos(s).filter((v) => v.slot === sl && v.id !== ignorarVinculo).map((v) => v.salaId))
  const livres = s.salas.filter((x) => !ocupadas.has(x.id))
  const ordem = menor ? ['infantil', 'comum', 'espelho'] : ['comum', 'espelho', 'infantil']
  return livres.sort((a, b) => ordem.indexOf(a.tipo) - ordem.indexOf(b.tipo))[0]
}

// ---------- Compatibilidade ----------
export interface Compat {
  ok: boolean
  motivo?: string
  nota: number
  horarios: Slot[]
  partes: { abordagem: number; demandas: number; horarios: number }
}
export function compatibilidade(s: State, p: Paciente, a: Aluno, opts: { ignorarVinculo?: string } = {}): Compat {
  const vazio = { nota: 0, horarios: [], partes: { abordagem: 0, demandas: 0, horarios: 0 } }
  if (a.status !== 'ativo') return { ok: false, motivo: 'Aluno desabilitado', ...vazio }
  const abertos = pacientesDoAluno(s, a.id).filter((v) => v.id !== opts.ignorarVinculo).length
  if (abertos >= s.config.limitePacientesAluno)
    return { ok: false, motivo: `Já tem ${s.config.limitePacientesAluno} pacientes`, ...vazio }
  const recusada = p.categorias.find((c) => a.demandasNaoAtende.includes(c))
  if (recusada) {
    const nome = s.categorias.find((c) => c.id === recusada)?.nome ?? 'uma demanda'
    return { ok: false, motivo: `Não atende: ${nome}`, ...vazio }
  }
  const menor = ehMenor(p.nascimento)
  const horarios = p.disponibilidade
    .filter((sl) => a.disponibilidade.includes(sl))
    .filter((sl) => !alunoOcupado(s, a.id, sl, opts.ignorarVinculo))
    .filter((sl) => !!salaLivre(s, sl, menor, opts.ignorarVinculo))
    .sort()
  if (horarios.length === 0) return { ok: false, motivo: 'Sem horário em comum livre', ...vazio }

  const abordagem = p.abordagemId && p.abordagemId === a.abordagemId ? 40 : 0
  const cats = p.categorias.filter((id) => !s.categorias.find((c) => c.id === id)?.triagem)
  const atendidas = cats.filter((c) => a.demandasAtende.includes(c)).length
  const demandas = cats.length ? Math.round((atendidas / cats.length) * 40) : 20
  const hs = Math.min(horarios.length, 4) * 5
  return { ok: true, nota: abordagem + demandas + hs, horarios, partes: { abordagem, demandas, horarios: hs } }
}

// ---------- Faltas ----------
export const ehFaltaPaciente = (x: Sessao) => x.status === 'falta_paciente' && !x.justificada
/** Sessões do paciente já ocorridas (presença ou falta), em ordem de data. */
export function historicoPaciente(s: State, pacienteId: string): Sessao[] {
  const vs = new Set(s.vinculos.filter((v) => v.pacienteId === pacienteId).map((v) => v.id))
  return s.sessoes
    .filter((x) => vs.has(x.vinculoId) && (x.status === 'realizada' || x.status === 'falta_paciente'))
    .sort((a, b) => (a.data + a.hora).localeCompare(b.data + b.hora))
}
/** Regra do POP: 2 faltas seguidas ou 3 alternadas no semestre, sem justificativa. */
export function contagemFaltas(s: State, pacienteId: string, ref = hoje()) {
  const h = historicoPaciente(s, pacienteId)
  let seguidas = 0
  for (let i = h.length - 1; i >= 0; i--) {
    if (h[i].status === 'realizada') break
    if (ehFaltaPaciente(h[i])) seguidas++
  }
  const sem = semestre(ref)
  const noSemestre = h.filter((x) => ehFaltaPaciente(x) && semestre(x.data) === sem).length
  return { seguidas, noSemestre, atingiuLimite: seguidas >= 2 || noSemestre >= 3 }
}
export function faltasDoAluno(s: State, alunoId: string): Sessao[] {
  const vs = new Set(s.vinculos.filter((v) => v.alunoId === alunoId).map((v) => v.id))
  return s.sessoes.filter((x) => vs.has(x.vinculoId) && x.status === 'falta_aluno' && !x.justificada)
}

// ---------- Rótulos ----------
export const ROTULO_STATUS_PACIENTE: Record<Paciente['status'], string> = {
  fila: 'Na fila',
  aguardando: 'Aguardando confirmação',
  atendimento: 'Em atendimento',
  desabilitado: 'Desabilitado por faltas',
  encerrado: 'Encerrado',
}
export const ROTULO_STATUS_SESSAO: Record<Sessao['status'], string> = {
  agendada: 'Agendada',
  confirmada: 'Confirmada',
  cancelada: 'Cancelada',
  realizada: 'Realizada',
  falta_paciente: 'Falta do paciente',
  falta_aluno: 'Falta do aluno',
}
export const ROTULO_URGENCIA: Record<Urgencia, string> = { alta: 'Alta', media: 'Média', baixa: 'Baixa' }
export const ROTULO_CASO: Record<string, string> = {
  faltas_paciente: 'Limite de faltas do paciente',
  falta_aluno: 'Falta do aluno',
  aluno_desabilitado: 'Aluno desabilitado',
  transferencia: 'Transferir paciente',
  sem_resposta: 'Sem confirmação do paciente',
  triagem: 'Triagem de risco',
}
