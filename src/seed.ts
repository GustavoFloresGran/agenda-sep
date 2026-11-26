// Dados FICTÍCIOS para a fase de testes. Nenhum nome, telefone ou e-mail é real.
import type { Aluno, Categoria, Paciente, Sessao, State, Supervisor, Vinculo } from './types'
import { docsIniciaisAluno, docsIniciaisPaciente, docsIniciaisSupervisor, abordagemSugerida } from './rules'
import { addDays, ehMenor, hoje, proximaData, slot, slotDia, slotHora } from './util'

const ab = { jung: 'ab-jung', tcc: 'ab-tcc', sis: 'ab-sis' }

const categorias: Categoria[] = [
  { id: 'c01', nome: 'Ansiedade, nervosismo ou crises de pânico', abordagens: [ab.tcc, ab.jung], triagem: false },
  { id: 'c02', nome: 'Medos e fobias', abordagens: [ab.jung, ab.tcc], triagem: false },
  { id: 'c03', nome: 'Tristeza, desânimo ou depressão', abordagens: [ab.tcc, ab.jung], triagem: false },
  { id: 'c04', nome: 'Pensamentos ou rituais repetitivos', abordagens: [ab.tcc], triagem: false },
  { id: 'c05', nome: 'Estresse com trabalho ou estudos', abordagens: [ab.tcc], triagem: false },
  { id: 'c06', nome: 'Problemas de sono', abordagens: [ab.tcc], triagem: false },
  { id: 'c07', nome: 'Raiva e impulsividade', abordagens: [ab.tcc, ab.jung], triagem: false },
  { id: 'c08', nome: 'Autoestima e relacionamentos', abordagens: [ab.tcc, ab.sis], triagem: false },
  { id: 'c09', nome: 'Luto e perdas', abordagens: [ab.tcc, ab.sis], triagem: false },
  { id: 'c10', nome: 'Conflitos familiares', abordagens: [ab.sis], triagem: false },
  { id: 'c11', nome: 'Conflitos de casal', abordagens: [ab.sis], triagem: false },
  { id: 'c12', nome: 'Comportamento da criança ou do adolescente (birras, agressividade)', abordagens: [ab.jung, ab.sis], triagem: false, observacao: 'Usar a sala infantil' },
  { id: 'c13', nome: 'Dificuldades escolares', abordagens: [ab.sis, ab.jung], triagem: false },
  { id: 'c14', nome: 'Uso de álcool ou outras drogas', abordagens: [], triagem: true, observacao: 'POP 9.2: avaliar encaminhamento ao CAPS' },
  { id: 'c15', nome: 'Pensamentos de morte ou de se machucar', abordagens: [], triagem: true, observacao: 'Urgência alta; POP 9.2: avaliar encaminhamento' },
  { id: 'c16', nome: 'Violência sofrida ou violação de direitos', abordagens: [], triagem: true, observacao: 'POP 9.2: encaminhar à rede de proteção' },
  { id: 'c17', nome: 'Outro motivo (descrever)', abordagens: [], triagem: false, observacao: 'A Secretária define a abordagem' },
]

const grade = (...xs: [number, number][]) => xs.map(([d, h]) => slot(d, h))
const iso = (diasAtras: number, horas = 0) => new Date(Date.now() - diasAtras * 864e5 - horas * 36e5).toISOString()

export function criarDadosIniciais(): State {
  const supervisores: Supervisor[] = [
    { id: 'sv1', nome: 'Profa. Helena Martins (exemplo)', email: 'helena.martins@exemplo.edu.br', telefone: '41900000101', crp: '08/00001', abordagens: [ab.tcc], ativo: true, docs: docsIniciaisSupervisor() },
    { id: 'sv2', nome: 'Prof. Rafael Tavares (exemplo)', email: 'rafael.tavares@exemplo.edu.br', telefone: '41900000102', crp: '08/00002', abordagens: [ab.jung], ativo: true, docs: docsIniciaisSupervisor() },
    { id: 'sv3', nome: 'Profa. Lúcia Prado (exemplo)', email: 'lucia.prado@exemplo.edu.br', telefone: '41900000103', crp: '08/00003', abordagens: [ab.sis, ab.tcc], ativo: true, docs: docsIniciaisSupervisor() },
  ]
  supervisores.forEach((x) => (x.docs[0].status = 'entregue'))

  const mkAluno = (id: string, nome: string, periodo: 9 | 10, supervisorId: string, abordagemId: string, disp: [number, number][], atende: string[], nao: string[] = []): Aluno => ({
    id,
    nome,
    email: `${nome.split(' ')[0].toLowerCase()}.aluno@exemplo.edu.br`,
    telefone: '419000002' + id.slice(-2).padStart(2, '0'),
    periodo,
    supervisorId,
    abordagemId,
    disponibilidade: grade(...disp),
    demandasAtende: atende,
    demandasNaoAtende: nao,
    status: 'ativo',
    docs: docsIniciaisAluno().map((d) => ({ ...d, status: 'entregue' as const })),
  })
  const alunos: Aluno[] = [
    mkAluno('al01', 'Ana Beatriz Rocha', 10, 'sv1', ab.tcc, [[1, 17], [1, 18], [3, 18], [3, 19], [5, 17]], ['c01', 'c03', 'c04', 'c05', 'c06']),
    mkAluno('al02', 'Bruno Carvalho', 9, 'sv1', ab.tcc, [[2, 18], [2, 19], [4, 18], [4, 19]], ['c01', 'c05', 'c07', 'c08'], ['c12']),
    mkAluno('al03', 'Camila Duarte', 10, 'sv2', ab.jung, [[1, 19], [1, 20], [3, 17], [5, 18]], ['c02', 'c03', 'c07', 'c12']),
    mkAluno('al04', 'Diego Ferreira', 9, 'sv2', ab.jung, [[2, 17], [4, 17], [4, 20]], ['c02', 'c09', 'c13']),
    mkAluno('al05', 'Elisa Gomes', 10, 'sv3', ab.sis, [[1, 18], [2, 18], [3, 18], [5, 19]], ['c08', 'c09', 'c10', 'c11', 'c13']),
    mkAluno('al06', 'Felipe Lima', 9, 'sv3', ab.sis, [[3, 20], [4, 18], [5, 17], [5, 18]], ['c10', 'c11', 'c12']),
  ]
  alunos[5].docs[1].status = 'pendente'

  const nasc = (anos: number) => addDays(hoje(), -Math.round(anos * 365.25) - 40)
  let n = 0
  const mkPac = (o: Partial<Paciente> & { nome: string; categorias: string[]; disponibilidade: string[]; idade: number; diasNaFila: number }): Paciente => {
    n++
    const nascimento = nasc(o.idade)
    const base: Paciente = {
      id: `pc${String(n).padStart(2, '0')}`,
      criadoEm: iso(o.diasNaFila),
      entradaFila: iso(o.diasNaFila),
      nome: o.nome,
      nascimento,
      telefone: '419000003' + String(n).padStart(2, '0'),
      email: `${o.nome.split(' ')[0].toLowerCase()}@exemplo.com`,
      genero: o.genero ?? 'Prefiro não informar',
      renda: o.renda ?? 'De R$ 1.000 a R$ 2.000',
      emergNome: o.emergNome ?? 'Contato de exemplo',
      emergTel: '419000009' + String(n).padStart(2, '0'),
      categorias: o.categorias,
      motivo: o.motivo ?? '',
      atendPsico: o.atendPsico ?? false,
      acompPsiq: o.acompPsiq ?? false,
      diagnostico: o.diagnostico ?? null,
      medicamento: o.medicamento ?? null,
      encaminhamento: o.encaminhamento ?? null,
      disponibilidade: o.disponibilidade,
      responsavel: ehMenor(nascimento) ? (o.responsavel ?? 'Responsável de exemplo') : null,
      urgencia: o.urgencia ?? 'media',
      alunoGran: o.alunoGran ?? null,
      foto: null,
      abordagemId: abordagemSugerida(o.categorias, categorias),
      abordagemManual: false,
      status: o.status ?? 'fila',
      docs: docsIniciaisPaciente(ehMenor(nascimento)),
    }
    return base
  }
  const pacientes: Paciente[] = [
    mkPac({ nome: 'Joana Ribeiro', idade: 34, diasNaFila: 40, categorias: ['c01', 'c06'], disponibilidade: grade([1, 17], [1, 18], [3, 18]), motivo: 'Crises de ansiedade antes de reuniões de trabalho, durmo mal.', genero: 'Feminino', urgencia: 'media', status: 'atendimento' }),
    mkPac({ nome: 'Marcos Antunes', idade: 41, diasNaFila: 38, categorias: ['c10', 'c11'], disponibilidade: grade([1, 18], [3, 18]), motivo: 'Brigas frequentes em casa com a esposa e o filho mais velho.', genero: 'Masculino', status: 'atendimento' }),
    mkPac({ nome: 'Lívia Souza', idade: 11, diasNaFila: 36, categorias: ['c12', 'c13'], disponibilidade: grade([1, 19], [3, 17]), motivo: 'A escola relata agressividade com colegas.', responsavel: 'Patrícia Souza (exemplo)', genero: 'Feminino', status: 'atendimento' }),
    mkPac({ nome: 'Rodrigo Nunes', idade: 22, diasNaFila: 30, categorias: ['c05', 'c01'], disponibilidade: grade([2, 18], [4, 18], [4, 19]), motivo: 'Muito estresse com a faculdade e o estágio.', alunoGran: { curso: 'Administração', periodo: '5º', turno: 'Noite' }, urgencia: 'media', status: 'aguardando' }),
    mkPac({ nome: 'Sofia Mendes', idade: 27, diasNaFila: 25, categorias: ['c03', 'c09'], disponibilidade: grade([1, 18], [2, 18], [3, 18], [5, 19]), motivo: 'Perdi minha mãe há quatro meses e não consigo retomar a rotina.', genero: 'Feminino', urgencia: 'alta' }),
    mkPac({ nome: 'Carlos Eduardo Pinto', idade: 52, diasNaFila: 21, categorias: ['c04', 'c01'], disponibilidade: grade([1, 17], [3, 19], [5, 17]), motivo: 'Verifico portas e o fogão muitas vezes antes de sair.', atendPsico: true, genero: 'Masculino' }),
    mkPac({ nome: 'Beatriz Oliveira', idade: 16, diasNaFila: 18, categorias: ['c02', 'c08'], disponibilidade: grade([2, 17], [4, 17], [4, 20]), motivo: 'Medo de falar em público, tenho evitado apresentações.', responsavel: 'Renata Oliveira (exemplo)', genero: 'Feminino' }),
    mkPac({ nome: 'Gustavo Teixeira', idade: 30, diasNaFila: 14, categorias: ['c07', 'c11'], disponibilidade: grade([3, 20], [4, 18], [5, 18]), motivo: 'Discussões fortes com a namorada, perco o controle.', genero: 'Masculino', urgencia: 'baixa' }),
    mkPac({ nome: 'Helena Castro', idade: 63, diasNaFila: 9, categorias: ['c09', 'c03'], disponibilidade: grade([1, 18], [2, 18], [5, 19]), motivo: 'Viuvez recente, me sinto sozinha.', genero: 'Feminino', acompPsiq: true, medicamento: 'Sertralina', diagnostico: 'Depressão (informado pela paciente)' }),
    mkPac({ nome: 'Igor Santana', idade: 19, diasNaFila: 6, categorias: ['c01', 'c03'], disponibilidade: grade([1, 17], [5, 17]), motivo: 'Desânimo e ansiedade desde que mudei de cidade.', alunoGran: { curso: 'Psicologia', periodo: '2º', turno: 'Manhã' }, genero: 'Masculino', urgencia: 'baixa' }),
    mkPac({ nome: 'Paciente Exemplo Triagem', idade: 25, diasNaFila: 1, categorias: ['c15', 'c03'], disponibilidade: grade([2, 19], [4, 19]), motivo: 'Exemplo fictício de inscrição com categoria de risco.', urgencia: 'alta' }),
  ]
  pacientes.slice(0, 3).forEach((p) => p.docs.forEach((d) => d.status === 'pendente' && d.tipo !== 'Anamnese' && (d.status = 'entregue')))
  pacientes[2].docs.find((d) => d.tipo === 'Autorização para o menor vir sozinho')!.status = 'pendente'

  // Vínculos em andamento com sessões passadas
  const h = hoje()
  const vinculos: Vinculo[] = []
  const sessoes: Sessao[] = []
  const mkVinculo = (id: string, pacienteId: string, alunoId: string, sl: string, salaId: string, semanasAtras: number, faltas: number[] = []) => {
    const a = alunos.find((x) => x.id === alunoId)!
    const primeira = proximaData(slotDia(sl), addDays(h, -semanasAtras * 7))
    vinculos.push({ id, pacienteId, alunoId, supervisorId: a.supervisorId, slot: sl, salaId, status: 'ativo', propostoEm: iso(semanasAtras * 7 + 2), confirmadoEm: iso(semanasAtras * 7 + 1), inicio: primeira, primeiraData: primeira })
    let num = 0
    for (let d = primeira; d <= addDays(h, 56); d = addDays(d, 7)) {
      num++
      const passado = d < h
      sessoes.push({ id: `${id}-s${num}`, vinculoId: id, data: d, hora: slotHora(sl), salaId, numero: num, status: passado ? (faltas.includes(num) ? 'falta_paciente' : 'realizada') : 'agendada', justificada: faltas.includes(num) ? false : undefined })
    }
  }
  mkVinculo('vn1', 'pc01', 'al01', slot(1, 17), 'sl1', 5, [3])
  mkVinculo('vn2', 'pc02', 'al05', slot(3, 18), 'sl2', 4)
  mkVinculo('vn3', 'pc03', 'al03', slot(3, 17), 'sl7', 3)
  vinculos.push({ id: 'vn4', pacienteId: 'pc04', alunoId: 'al02', supervisorId: 'sv1', slot: slot(4, 18), salaId: 'sl1', status: 'aguardando', propostoEm: iso(0, 3), primeiraData: proximaData(4, addDays(h, 1)) })

  return {
    versao: 1,
    config: { rtNome: 'Responsável Técnico (exemplo)', rtEmail: 'rt.sep@exemplo.edu.br', emailSep: 'sep@gran.com', whatsappSep: '(41) 99114-8905', limitePacientesAluno: 3, horasResposta: 24 },
    abordagens: [
      { id: ab.jung, nome: 'Analítica (Jung)', descricao: 'Trabalha o inconsciente pessoal e coletivo por meio de símbolos, sonhos e imagens, em direção ao processo de individuação.', ativa: true },
      { id: ab.tcc, nome: 'TCC', descricao: 'Terapia Cognitivo-Comportamental: identifica e muda pensamentos e comportamentos que mantêm o sofrimento.', ativa: true },
      { id: ab.sis, nome: 'Sistêmica', descricao: 'Trabalha as relações: família ou casal como unidade, comunicação, papéis e limites.', ativa: true },
    ],
    categorias,
    salas: [
      { id: 'sl1', nome: 'Sala 1', tipo: 'comum' },
      { id: 'sl2', nome: 'Sala 2', tipo: 'comum' },
      { id: 'sl3', nome: 'Sala 3', tipo: 'comum' },
      { id: 'sl4', nome: 'Sala 4', tipo: 'comum' },
      { id: 'sl5', nome: 'Sala 5', tipo: 'comum' },
      { id: 'sl6', nome: 'Sala espelho', tipo: 'espelho' },
      { id: 'sl7', nome: 'Sala infantil', tipo: 'infantil' },
    ],
    supervisores,
    alunos,
    pacientes,
    vinculos,
    sessoes,
    casos: [
      { id: 'cs1', tipo: 'triagem', pacienteId: 'pc11', abertoEm: iso(1), status: 'aberto', descricao: 'Inscrição marcou categoria de risco: Pensamentos de morte ou de se machucar. Avaliar encaminhamento (POP 9.2).' },
    ],
    mensagens: [],
    usuarios: [
      { id: 'us1', nome: 'Secretária SEP', email: 'secretaria.sep@exemplo.edu.br', papel: 'secretaria', ativo: true },
      ...alunos.map((a) => ({ id: 'us-' + a.id, nome: a.nome, email: a.email, papel: 'aluno' as const, alunoId: a.id, ativo: true })),
    ],
    logs: [],
  }
}
