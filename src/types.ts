// Modelo de dados do Sistema SEP (espelha a especificação e o schema do Supabase).

/** Horário da grade: dia da semana (1 = seg ... 5 = sex) + hora de início (17 a 20). Ex.: "2-18" = terça às 18h. */
export type Slot = string

export type Urgencia = 'baixa' | 'media' | 'alta'
export type StatusPaciente = 'fila' | 'aguardando' | 'atendimento' | 'desabilitado' | 'encerrado'
export type DocStatus = 'pendente' | 'entregue' | 'na'

export interface DocItem {
  tipo: string
  status: DocStatus
  por?: string
  em?: string
}

export interface Abordagem {
  id: string
  nome: string
  descricao: string
  ativa: boolean
}

export interface Categoria {
  id: string
  nome: string
  abordagens: string[]
  /** Categorias de risco: não sugerem abordagem, marcam urgência alta e abrem Caso de triagem. */
  triagem: boolean
  observacao?: string
}

export type TipoSala = 'comum' | 'espelho' | 'infantil'
export interface Sala {
  id: string
  nome: string
  tipo: TipoSala
}

export interface Supervisor {
  id: string
  nome: string
  email: string
  telefone: string
  crp: string
  abordagens: string[]
  ativo: boolean
  docs: DocItem[]
}

export interface Aluno {
  id: string
  nome: string
  email: string
  telefone: string
  periodo: 9 | 10
  supervisorId: string
  abordagemId: string
  disponibilidade: Slot[]
  demandasAtende: string[]
  demandasNaoAtende: string[]
  status: 'ativo' | 'desabilitado'
  docs: DocItem[]
}

export interface Paciente {
  id: string
  criadoEm: string
  entradaFila: string
  nome: string
  nascimento: string
  telefone: string
  email: string
  genero: string
  renda: string
  emergNome: string
  emergTel: string
  categorias: string[]
  motivo: string
  atendPsico: boolean
  acompPsiq: boolean
  diagnostico: string | null
  medicamento: string | null
  encaminhamento: string | null
  disponibilidade: Slot[]
  responsavel: string | null
  urgencia: Urgencia
  alunoGran: { curso: string; periodo: string; turno: string } | null
  foto: string | null
  abordagemId: string | null
  abordagemManual: boolean
  status: StatusPaciente
  docs: DocItem[]
  /** Identificador da resposta do Google Forms (carimbo + telefone), para não importar duas vezes. */
  origemForm?: string
}

export type StatusVinculo = 'aguardando' | 'ativo' | 'encerrado' | 'recusado'
export interface Vinculo {
  id: string
  pacienteId: string
  alunoId: string
  supervisorId: string
  slot: Slot
  salaId: string
  status: StatusVinculo
  propostoEm: string
  confirmadoEm?: string
  inicio?: string
  fim?: string
  motivoFim?: string
  /** Data da 1ª sessão proposta (YYYY-MM-DD). */
  primeiraData: string
}

export type StatusSessao =
  | 'agendada'
  | 'confirmada'
  | 'cancelada'
  | 'realizada'
  | 'falta_paciente'
  | 'falta_aluno'

export interface Sessao {
  id: string
  vinculoId: string
  data: string
  hora: number
  salaId: string
  numero: number
  status: StatusSessao
  justificada?: boolean
  obs?: string
  lembreteEnviado?: boolean
}

export type TipoCaso =
  | 'faltas_paciente'
  | 'falta_aluno'
  | 'aluno_desabilitado'
  | 'transferencia'
  | 'sem_resposta'
  | 'triagem'

export interface Caso {
  id: string
  tipo: TipoCaso
  pacienteId?: string
  alunoId?: string
  vinculoId?: string
  abertoEm: string
  descricao: string
  status: 'aberto' | 'resolvido'
  decisao?: string
  resolvidoEm?: string
}

export interface Mensagem {
  id: string
  em: string
  canal: 'whatsapp' | 'email'
  para: string
  nomePara: string
  assunto?: string
  texto: string
  enviada: boolean
}

export type Papel = 'secretaria' | 'aluno' | 'leitura'
export interface Usuario {
  id: string
  nome: string
  email: string
  papel: Papel
  alunoId?: string
  ativo: boolean
}

export interface LogItem {
  id: string
  em: string
  usuario: string
  acao: string
  alvo: string
}

export interface Config {
  rtNome: string
  rtEmail: string
  emailSep: string
  whatsappSep: string
  limitePacientesAluno: number
  horasResposta: number
  /** Link público do Google Forms de inscrição. Se vazio, usa a página de inscrição do próprio sistema. */
  formularioUrl?: string
}

export interface State {
  versao: number
  config: Config
  abordagens: Abordagem[]
  categorias: Categoria[]
  salas: Sala[]
  supervisores: Supervisor[]
  alunos: Aluno[]
  pacientes: Paciente[]
  vinculos: Vinculo[]
  sessoes: Sessao[]
  casos: Caso[]
  mensagens: Mensagem[]
  usuarios: Usuario[]
  logs: LogItem[]
}
