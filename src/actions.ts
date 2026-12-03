// Ações do sistema: cada função altera o estado seguindo as regras do POP e da especificação.
import { alterar, getState, getUsuario, registrarLog } from './store'
import type { Aluno, Paciente, Sessao, Slot, State, StatusSessao, Supervisor, TipoCaso, Vinculo } from './types'
import {
  abordagemSugerida,
  contagemFaltas,
  docsIniciaisAluno,
  docsIniciaisPaciente,
  docsIniciaisSupervisor,
  faltasDoAluno,
  temTriagem,
} from './rules'
import {
  addDays,
  agoraISO,
  ehMenor,
  fmtData,
  hoje,
  primeiroNome,
  slotHora,
  slotLabel,
  uid,
} from './util'

const SEMANAS_A_FRENTE = 8

// ---------- Auxiliares internos ----------
function msg(s: State, canal: 'whatsapp' | 'email', para: string, nomePara: string, texto: string, assunto?: string) {
  s.mensagens.unshift({ id: uid(), em: agoraISO(), canal, para, nomePara, texto, assunto, enviada: false })
}
function abrirCaso(s: State, tipo: TipoCaso, descricao: string, ids: { pacienteId?: string; alunoId?: string; vinculoId?: string }) {
  s.casos.unshift({ id: uid(), tipo, descricao, abertoEm: agoraISO(), status: 'aberto', ...ids })
}
const pac = (s: State, id: string) => s.pacientes.find((p) => p.id === id)!
const alu = (s: State, id: string) => s.alunos.find((a) => a.id === id)!
const sup = (s: State, id: string) => s.supervisores.find((x) => x.id === id)
const sala = (s: State, id: string) => s.salas.find((x) => x.id === id)

/** Gera as sessões semanais do vínculo até N semanas à frente, sem duplicar datas. */
function garantirSessoes(s: State, v: Vinculo) {
  if (v.status !== 'ativo') return
  const limite = addDays(hoje(), SEMANAS_A_FRENTE * 7)
  const existentes = s.sessoes.filter((x) => x.vinculoId === v.id)
  const datas = new Set(existentes.map((x) => x.data))
  let numero = existentes.reduce((m, x) => Math.max(m, x.numero), 0)
  for (let d = v.primeiraData; d <= limite; d = addDays(d, 7)) {
    if (datas.has(d)) continue
    numero++
    // Id previsível: se duas pessoas gerarem a agenda ao mesmo tempo, a mesma sessão cai na mesma linha.
    s.sessoes.push({ id: `${v.id}-${d}`, vinculoId: v.id, data: d, hora: slotHora(v.slot), salaId: v.salaId, numero, status: 'agendada' })
  }
}
/** Encerra o vínculo e retira da agenda as sessões futuras ainda não realizadas. */
function encerrarVinculo(s: State, v: Vinculo, motivo: string) {
  v.status = 'encerrado'
  v.fim = hoje()
  v.motivoFim = motivo
  const h = hoje()
  s.sessoes = s.sessoes.filter(
    (x) => !(x.vinculoId === v.id && x.data > h && (x.status === 'agendada' || x.status === 'confirmada')),
  )
}
function vinculoAtivoDoPaciente(s: State, pacienteId: string) {
  return s.vinculos.find((v) => v.pacienteId === pacienteId && (v.status === 'ativo' || v.status === 'aguardando'))
}
function setDoc(docs: { tipo: string; status: string; por?: string; em?: string }[], tipo: string, status: 'pendente' | 'entregue' | 'na') {
  const d = docs.find((x) => x.tipo === tipo)
  if (d) {
    d.status = status
    d.por = getUsuario()?.nome
    d.em = agoraISO()
  }
}

// ---------- Inscrição pública ----------
export type DadosInscricao = Omit<
  Paciente,
  'id' | 'criadoEm' | 'entradaFila' | 'abordagemId' | 'abordagemManual' | 'status' | 'docs' | 'origemForm'
>
export function inscreverPaciente(d: DadosInscricao): string {
  const id = uid()
  alterar((s) => criarInscricao(s, id, d))
  return id
}

/** Importa respostas do Google Forms. A data de entrada na fila é a hora em que a pessoa respondeu. */
export function importarInscricoes(lista: { dados: DadosInscricao; entrada: string; origemId: string }[]): number {
  let n = 0
  alterar((s) => {
    const ja = new Set(s.pacientes.map((p) => p.origemForm).filter(Boolean))
    for (const x of lista) {
      if (ja.has(x.origemId)) continue
      criarInscricao(s, uid(), x.dados, { entrada: x.entrada, origemForm: x.origemId })
      ja.add(x.origemId)
      n++
    }
    if (n) registrarLog(s, `Importou ${n} inscrição(ões) do formulário`, 'Google Forms')
  })
  return n
}

function criarInscricao(s: State, id: string, d: DadosInscricao, origem?: { entrada: string; origemForm: string }) {
  const triagem = temTriagem(d.categorias, s.categorias)
  const p: Paciente = {
    ...d,
    id,
    urgencia: triagem ? 'alta' : d.urgencia,
    criadoEm: agoraISO(),
    entradaFila: origem?.entrada ?? agoraISO(),
    origemForm: origem?.origemForm,
    abordagemId: abordagemSugerida(d.categorias, s.categorias),
    abordagemManual: false,
    status: 'fila',
    docs: docsIniciaisPaciente(ehMenor(d.nascimento)),
  }
  s.pacientes.push(p)
  if (triagem) {
    const nomes = d.categorias
      .map((c) => s.categorias.find((x) => x.id === c))
      .filter((c) => c?.triagem)
      .map((c) => c!.nome)
      .join(', ')
    abrirCaso(s, 'triagem', `Inscrição marcou categoria de risco: ${nomes}. Avaliar encaminhamento (POP 9.2).`, { pacienteId: id })
  }
  if (!origem) registrarLog(s, 'Inscrição pela página pública', p.nome)
}

// ---------- Agendamento ----------
export function proporPar(pacienteId: string, alunoId: string, sl: Slot, salaId: string, primeiraData: string) {
  alterar((s) => {
    const p = pac(s, pacienteId)
    const a = alu(s, alunoId)
    s.vinculos.push({
      id: uid(),
      pacienteId,
      alunoId,
      supervisorId: a.supervisorId,
      slot: sl,
      salaId,
      status: 'aguardando',
      propostoEm: agoraISO(),
      primeiraData,
    })
    p.status = 'aguardando'
    msg(
      s,
      'whatsapp',
      p.telefone,
      p.nome,
      `Olá, ${primeiroNome(p.nome)}! Aqui é o Serviço-Escola de Psicologia do Gran. Temos um horário para o seu atendimento: ${slotLabel(sl)}, a partir de ${fmtData(primeiraData)}, na ${sala(s, salaId)?.nome}. Chegue 15 minutos antes na primeira sessão. Você confirma? Responda SIM ou NÃO em até ${s.config.horasResposta}h.`,
    )
    registrarLog(s, `Propôs atendimento com ${a.nome} (${slotLabel(sl)})`, p.nome)
  })
}

export function respostaPaciente(vinculoId: string, aceitou: boolean) {
  alterar((s) => {
    const v = s.vinculos.find((x) => x.id === vinculoId)!
    const p = pac(s, v.pacienteId)
    const a = alu(s, v.alunoId)
    if (aceitou) {
      v.status = 'ativo'
      v.confirmadoEm = agoraISO()
      v.inicio = v.primeiraData
      p.status = 'atendimento'
      garantirSessoes(s, v)
      msg(
        s,
        'email',
        a.email,
        a.nome,
        `Olá, ${primeiroNome(a.nome)}.\n\nO paciente ${p.nome} confirmou o atendimento.\nHorário: ${slotLabel(v.slot)}, a partir de ${fmtData(v.primeiraData)}.\nSala: ${sala(s, v.salaId)?.nome}.\nSupervisor(a): ${sup(s, v.supervisorId)?.nome}.\n\nNa primeira sessão, retire com a Secretária a anamnese, o prontuário e o registro de presença. Use jaleco.\n\nServiço-Escola de Psicologia`,
        'SEP: novo paciente confirmado',
      )
      registrarLog(s, 'Registrou confirmação do paciente', p.nome)
    } else {
      v.status = 'recusado'
      v.motivoFim = 'Paciente recusou o horário'
      p.status = 'fila'
      abrirCaso(s, 'sem_resposta', `${p.nome} recusou o horário ${slotLabel(v.slot)} com ${a.nome}. Voltou para a fila na mesma posição.`, {
        pacienteId: p.id,
        vinculoId: v.id,
      })
      registrarLog(s, 'Registrou recusa do paciente', p.nome)
    }
  })
}

/** Libera horários sem resposta do paciente após o prazo (24h). Roda ao abrir o painel. */
export function verificarPrazos() {
  const s0 = getState()
  const prazoMs = s0.config.horasResposta * 3600 * 1000
  const vencidos = s0.vinculos.filter((v) => v.status === 'aguardando' && Date.now() - Date.parse(v.propostoEm) > prazoMs)
  if (!vencidos.length) return
  alterar((s) => {
    for (const v0 of vencidos) {
      const v = s.vinculos.find((x) => x.id === v0.id)!
      const p = pac(s, v.pacienteId)
      v.status = 'recusado'
      v.motivoFim = `Sem resposta em ${s.config.horasResposta}h`
      p.status = 'fila'
      abrirCaso(s, 'sem_resposta', `${p.nome} não respondeu em ${s.config.horasResposta}h. O horário foi liberado e o paciente voltou para a fila na mesma posição.`, {
        pacienteId: p.id,
        vinculoId: v.id,
      })
    }
  })
}

/** Mantém a agenda sempre com 8 semanas de sessões geradas. */
export function manterAgenda() {
  const s0 = getState()
  const limite = addDays(hoje(), SEMANAS_A_FRENTE * 7)
  const precisa = s0.vinculos.some(
    (v) => v.status === 'ativo' && !s0.sessoes.some((x) => x.vinculoId === v.id && addDays(x.data, 7) > limite),
  )
  if (precisa) alterar((s) => s.vinculos.forEach((v) => garantirSessoes(s, v)))
}

// ---------- Confirmação da véspera ----------
export function gerarLembretes(data: string): number {
  let n = 0
  alterar((s) => {
    for (const x of s.sessoes.filter((y) => y.data === data && y.status === 'agendada' && !y.lembreteEnviado)) {
      const v = s.vinculos.find((y) => y.id === x.vinculoId)!
      const p = pac(s, v.pacienteId)
      msg(
        s,
        'whatsapp',
        p.telefone,
        p.nome,
        `Olá, ${primeiroNome(p.nome)}! Lembrete do Serviço-Escola de Psicologia: sua sessão é amanhã, ${fmtData(x.data)}, às ${x.hora}h, na ${sala(s, x.salaId)?.nome}. Você confirma a presença? Responda SIM ou NÃO. Cancelamentos com menos de 24h sem atestado ou declaração contam como falta.`,
      )
      x.lembreteEnviado = true
      n++
    }
    if (n) registrarLog(s, `Gerou ${n} lembrete(s) de confirmação`, fmtData(data))
  })
  return n
}

// ---------- Registro de sessão ----------
function aplicarFaltasPaciente(s: State, v: Vinculo) {
  const p = pac(s, v.pacienteId)
  const c = contagemFaltas(s, p.id)
  if (!c.atingiuLimite || p.status !== 'atendimento') return
  const a = alu(s, v.alunoId)
  const motivo = c.seguidas >= 2 ? '2 faltas seguidas sem justificativa' : '3 faltas no semestre sem justificativa'
  encerrarVinculo(s, v, motivo)
  p.status = 'desabilitado'
  p.entradaFila = agoraISO()
  setDoc(p.docs, 'Formulário de Movimentação', 'pendente')
  abrirCaso(s, 'faltas_paciente', `${p.nome}: ${motivo}. Cadastro desabilitado e enviado ao fim da fila. Decidir: reativar ou encerrar. ${a.nome} deve preencher o Formulário de Movimentação.`, {
    pacienteId: p.id,
    alunoId: a.id,
    vinculoId: v.id,
  })
  msg(s, 'email', a.email, a.nome, `O paciente ${p.nome} foi desligado por faltas (${motivo}). Preencha o Formulário de Movimentação e entregue na secretaria.`, 'SEP: paciente desligado por faltas')
  const sv = sup(s, v.supervisorId)
  if (sv) msg(s, 'email', sv.email, sv.nome, `O paciente ${p.nome}, atendido por ${a.nome}, foi desligado por faltas (${motivo}).`, 'SEP: paciente desligado por faltas')
  msg(s, 'whatsapp', p.telefone, p.nome, `Olá, ${primeiroNome(p.nome)}. Por causa das faltas sem justificativa (${motivo}), seu atendimento no Serviço-Escola de Psicologia foi encerrado, conforme o contrato. Se quiser voltar, fale com a secretaria.`)
}

function aplicarFaltaAluno(s: State, v: Vinculo) {
  const a = alu(s, v.alunoId)
  const total = faltasDoAluno(s, a.id).length
  const sv = sup(s, a.supervisorId)
  const avisar = (texto: string, assunto: string) => {
    msg(s, 'email', s.config.rtEmail, s.config.rtNome, texto, assunto)
    if (sv) msg(s, 'email', sv.email, sv.nome, texto, assunto)
  }
  if (total === 1) {
    abrirCaso(s, 'falta_aluno', `1ª falta de ${a.nome}. Agendar reunião de notificação com RT e supervisor e marcar a reposição da sessão com o paciente.`, { alunoId: a.id, vinculoId: v.id })
    avisar(`${a.nome} faltou ao atendimento de ${fmtData(hoje())}. É a 1ª falta: notificação por escrito em reunião com RT e supervisor. A sessão deve ser reposta.`, 'SEP: 1ª falta de aluno')
  } else if (total >= 2 && a.status === 'ativo') {
    a.status = 'desabilitado'
    avisar(`${a.nome} registrou a 2ª falta e teve o cadastro desabilitado até segunda ordem. Os pacientes dele serão transferidos pela Secretária.`, 'SEP: aluno desabilitado (2ª falta)')
    abrirCaso(s, 'aluno_desabilitado', `${a.nome} teve a 2ª falta e foi desabilitado até segunda ordem. Agendar reunião com Coordenação, RT e supervisor.`, { alunoId: a.id })
    for (const vv of s.vinculos.filter((x) => x.alunoId === a.id && x.status === 'ativo')) {
      const p = pac(s, vv.pacienteId)
      abrirCaso(s, 'transferencia', `Transferir ${p.nome} (aluno ${a.nome} desabilitado).`, { pacienteId: p.id, alunoId: a.id, vinculoId: vv.id })
    }
  }
}

export function registrarSessao(sessaoId: string, status: StatusSessao, opts: { justificada?: boolean; obs?: string } = {}) {
  alterar((s) => {
    const x = s.sessoes.find((y) => y.id === sessaoId)!
    const v = s.vinculos.find((y) => y.id === x.vinculoId)!
    x.status = status
    x.justificada = status === 'falta_paciente' || status === 'falta_aluno' ? !!opts.justificada : undefined
    if (opts.obs !== undefined) x.obs = opts.obs
    const p = pac(s, v.pacienteId)
    registrarLog(s, `Sessão ${fmtData(x.data)}: ${status.replace('_', ' ')}${x.justificada ? ' (justificada)' : ''}`, p.nome)
    if (status === 'realizada' && x.numero === 1) setDoc(p.docs, 'Anamnese', 'pendente')
    if (status === 'falta_paciente' && !x.justificada) aplicarFaltasPaciente(s, v)
    if (status === 'falta_aluno') {
      const a = alu(s, v.alunoId)
      msg(s, 'whatsapp', p.telefone, p.nome, `Olá, ${primeiroNome(p.nome)}. O(a) estagiário(a) não poderá atender em ${fmtData(x.data)}. Vamos combinar uma reposição sem custo para você. A secretaria entrará em contato.`)
      if (!x.justificada) aplicarFaltaAluno(s, v)
      else registrarLog(s, 'Falta justificada do aluno (emergência, doença ou luto)', a.nome)
    }
  })
}

/** Cancelamento avisado pelo paciente. Com menos de 24h e sem documento, conta como falta não justificada. */
export function cancelarSessao(sessaoId: string, comAntecedencia: boolean, comDocumento: boolean, obs: string) {
  if (comAntecedencia) {
    alterar((s) => {
      const x = s.sessoes.find((y) => y.id === sessaoId)!
      x.status = 'cancelada'
      x.obs = obs || 'Cancelada pelo paciente com antecedência'
      const v = s.vinculos.find((y) => y.id === x.vinculoId)!
      const a = alu(s, v.alunoId)
      msg(s, 'email', a.email, a.nome, `A sessão de ${fmtData(x.data)} às ${x.hora}h com ${pac(s, v.pacienteId).nome} foi cancelada pelo paciente.`, 'SEP: sessão cancelada')
      registrarLog(s, `Cancelou sessão de ${fmtData(x.data)}`, pac(s, v.pacienteId).nome)
    })
  } else {
    registrarSessao(sessaoId, 'falta_paciente', { justificada: comDocumento, obs: obs || 'Cancelamento com menos de 24h' })
  }
}

export function confirmarSessao(sessaoId: string) {
  alterar((s) => {
    const x = s.sessoes.find((y) => y.id === sessaoId)!
    x.status = 'confirmada'
  })
}

// ---------- Casos ----------
export function resolverCaso(casoId: string, decisao: string) {
  alterar((s) => {
    const c = s.casos.find((x) => x.id === casoId)!
    c.status = 'resolvido'
    c.decisao = decisao
    c.resolvidoEm = agoraISO()
    registrarLog(s, `Resolveu caso: ${decisao}`, c.descricao.slice(0, 60))
  })
}
export function reativarPaciente(pacienteId: string, casoId?: string) {
  alterar((s) => {
    const p = pac(s, pacienteId)
    p.status = 'fila'
    p.entradaFila = agoraISO()
    registrarLog(s, 'Reativou paciente (fim da fila)', p.nome)
    if (casoId) {
      const c = s.casos.find((x) => x.id === casoId)!
      Object.assign(c, { status: 'resolvido', decisao: 'Reativado: voltou ao fim da fila', resolvidoEm: agoraISO() })
    }
  })
}
export function encerrarPaciente(pacienteId: string, motivo: string, casoId?: string) {
  alterar((s) => {
    const p = pac(s, pacienteId)
    const v = vinculoAtivoDoPaciente(s, pacienteId)
    if (v) {
      encerrarVinculo(s, v, motivo)
      setDoc(p.docs, 'Formulário de Movimentação', 'pendente')
    }
    p.status = 'encerrado'
    registrarLog(s, `Encerrou atendimento: ${motivo}`, p.nome)
    if (casoId) {
      const c = s.casos.find((x) => x.id === casoId)!
      Object.assign(c, { status: 'resolvido', decisao: `Encerrado: ${motivo}`, resolvidoEm: agoraISO() })
    }
  })
}
export function transferirPaciente(pacienteId: string, novoAlunoId: string, sl: Slot, salaId: string, primeiraData: string) {
  alterar((s) => {
    const p = pac(s, pacienteId)
    const antigo = vinculoAtivoDoPaciente(s, pacienteId)
    const a = alu(s, novoAlunoId)
    if (antigo) encerrarVinculo(s, antigo, `Transferido para ${a.nome}`)
    const v: Vinculo = {
      id: uid(),
      pacienteId,
      alunoId: a.id,
      supervisorId: a.supervisorId,
      slot: sl,
      salaId,
      status: 'ativo',
      propostoEm: agoraISO(),
      confirmadoEm: agoraISO(),
      inicio: primeiraData,
      primeiraData,
    }
    s.vinculos.push(v)
    p.status = 'atendimento'
    setDoc(p.docs, 'Formulário de Movimentação', 'pendente')
    garantirSessoes(s, v)
    msg(s, 'whatsapp', p.telefone, p.nome, `Olá, ${primeiroNome(p.nome)}. Seu atendimento no Serviço-Escola de Psicologia continua com outro(a) estagiário(a): ${slotLabel(sl)}, a partir de ${fmtData(primeiraData)}, na ${sala(s, salaId)?.nome}.`)
    msg(s, 'email', a.email, a.nome, `Você recebeu por transferência o paciente ${p.nome}.\nHorário: ${slotLabel(sl)}, a partir de ${fmtData(primeiraData)}.\nSala: ${sala(s, salaId)?.nome}.`, 'SEP: paciente transferido para você')
    for (const c of s.casos.filter((c) => c.status === 'aberto' && c.tipo === 'transferencia' && c.pacienteId === pacienteId)) {
      Object.assign(c, { status: 'resolvido', decisao: `Transferido para ${a.nome}`, resolvidoEm: agoraISO() })
    }
    registrarLog(s, `Transferiu para ${a.nome}`, p.nome)
  })
}
export function reativarAluno(alunoId: string) {
  alterar((s) => {
    const a = alu(s, alunoId)
    a.status = 'ativo'
    registrarLog(s, 'Reativou aluno', a.nome)
  })
}

// ---------- Cadastros ----------
export function salvarPaciente(id: string, patch: Partial<Paciente>) {
  alterar((s) => {
    const p = pac(s, id)
    Object.assign(p, patch)
    registrarLog(s, `Editou cadastro (${Object.keys(patch).join(', ')})`, p.nome)
  })
}
export function salvarAluno(a: Partial<Aluno> & { id?: string }) {
  alterar((s) => {
    if (a.id && s.alunos.some((x) => x.id === a.id)) {
      const al = alu(s, a.id)
      Object.assign(al, a)
      // O acesso do aluno acompanha o cadastro: e-mail e nome iguais aos do cadastro.
      const acesso = s.usuarios.find((u) => u.papel === 'aluno' && u.alunoId === al.id)
      if (acesso) Object.assign(acesso, { email: al.email, nome: al.nome })
      else s.usuarios.push({ id: uid(), nome: al.nome, email: al.email, papel: 'aluno', alunoId: al.id, ativo: true })
      registrarLog(s, 'Editou cadastro de aluno', al.nome)
    } else {
      const novo: Aluno = {
        id: uid(),
        nome: '',
        email: '',
        telefone: '',
        periodo: 9,
        supervisorId: '',
        abordagemId: '',
        disponibilidade: [],
        demandasAtende: [],
        demandasNaoAtende: [],
        status: 'ativo',
        docs: docsIniciaisAluno(),
        ...a,
      } as Aluno
      novo.id = novo.id || uid()
      s.alunos.push(novo)
      s.usuarios.push({ id: uid(), nome: novo.nome, email: novo.email, papel: 'aluno', alunoId: novo.id, ativo: true })
      registrarLog(s, 'Cadastrou aluno e criou acesso', novo.nome)
    }
  })
}
export function salvarSupervisor(x: Partial<Supervisor> & { id?: string }) {
  alterar((s) => {
    const atual = x.id ? s.supervisores.find((y) => y.id === x.id) : undefined
    if (atual) Object.assign(atual, x)
    else s.supervisores.push({ id: uid(), nome: '', email: '', telefone: '', crp: '', abordagens: [], ativo: true, docs: docsIniciaisSupervisor(), ...x } as Supervisor)
    registrarLog(s, atual ? 'Editou supervisor' : 'Cadastrou supervisor', x.nome ?? '')
  })
}
export function alterarDoc(kind: 'pacientes' | 'alunos' | 'supervisores', id: string, tipo: string, status: 'pendente' | 'entregue' | 'na') {
  alterar((s) => {
    const lista = s[kind] as { id: string; nome: string; docs: { tipo: string; status: string }[] }[]
    const alvo = lista.find((x) => x.id === id)!
    setDoc(alvo.docs, tipo, status)
    registrarLog(s, `Documento "${tipo}": ${status}`, alvo.nome)
  })
}
export function marcarMensagem(id: string, enviada = true) {
  alterar((s) => {
    const m = s.mensagens.find((x) => x.id === id)
    if (m) m.enviada = enviada
  })
}
export function registrarVisualizacao(pacienteId: string) {
  alterar((s) => registrarLog(s, 'Abriu o cadastro', pac(s, pacienteId).nome))
}

export const sessaoDoVinculo = (s: State, x: Sessao) => s.vinculos.find((v) => v.id === x.vinculoId)!
