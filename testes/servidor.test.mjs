// Testes do servidor (apps-script/Code.gs) numa simulação do Google — sem tocar nos dados reais.
// Rode: npm test
import { readFileSync } from 'node:fs'
import vm from 'node:vm'
import assert from 'node:assert/strict'

const raiz = new URL('..', import.meta.url)
const ler = (c) => readFileSync(new URL(c, raiz), 'utf8')
const ESTADO = JSON.parse(ler('testes/estado-ficticio.json'))
const DONO = 'secretaria@gran.com'

function novoGoogle() {
  const ctx = vm.createContext({ console, JSON, Date, Math, crypto })
  vm.runInContext(ler('testes/mock-google.js').replace("typeof window !== 'undefined' ? window : globalThis", 'this'), ctx)
  vm.runInContext(ler('apps-script/Code.gs'), ctx)
  ctx.__usuarioAtivo = DONO
  ctx.__dono = DONO
  const run = (code) => vm.runInContext(code, ctx)
  // Toda chamada da página passa pela porta única `api`, como no Google.
  const api = (fn, t, d) => {
    ctx.__fn = fn
    ctx.__a = JSON.stringify({ t, d })
    return JSON.parse(run('api(__fn, __a)'))
  }
  run('configurar()')
  api('inicializar', null, structuredClone(ESTADO))
  return { ctx, run, api, como: (email) => (ctx.__usuarioAtivo = email) }
}

const testes = []
const teste = (nome, fn) => testes.push([nome, fn])
const falha = (fn, trecho) => assert.throws(fn, (e) => (trecho ? String(e.message).includes(trecho) : true))

teste('gravar e ler devolve os mesmos dados', () => {
  const g = novoGoogle()
  const r = g.api('carregar', null)
  assert.equal(r.tipo, 'ok')
  assert.equal(r.usuario.papel, 'secretaria')
  assert.equal(r.state.pacientes.length, ESTADO.pacientes.length)
  assert.equal(r.state.sessoes.length, ESTADO.sessoes.length)
})

teste('a porta única recusa operação fora da lista', () => {
  const g = novoGoogle()
  falha(() => g.api('carregar_', null), 'Operação desconhecida')
  falha(() => g.api('ler_', null), 'Operação desconhecida')
  falha(() => g.api('constructor', null), 'Operação desconhecida')
})

teste('funções de administração só para o dono', () => {
  const g = novoGoogle()
  for (const quem of ['', 'outro@gran.com']) {
    g.como(quem)
    for (const f of ['configurar()', 'aprovarVersaoDoPainel()', 'permitirIncorporarNoSites()', 'testarAvisoDeRisco()']) falha(() => g.run(f), 'restrita')
  }
  g.como(DONO)
  g.run('aprovarVersaoDoPainel()')
})

teste('gatilho falso do formulário não faz nada', () => {
  const g = novoGoogle()
  g.como('')
  assert.equal(g.run('aoReceberInscricao({response:{}})'), undefined)
  assert.equal(g.ctx.__emails.length, 0)
})

teste('sem identidade e sem sessão: nada é entregue', () => {
  const g = novoGoogle()
  g.como('')
  falha(() => g.api('carregar', null), 'SEM_IDENTIDADE')
  falha(() => g.api('salvar', 'token-inventado', { colecoes: {} }), 'SEM_IDENTIDADE')
  g.como('estranho@gmail.com')
  assert.equal(g.api('carregar', null).tipo, 'semAcesso')
})

function alunoComCodigo(g, email = 'ana@faculdadegran.edu.br') {
  g.como(DONO)
  const st = g.api('carregar', null).state
  const u = st.usuarios.find((x) => x.alunoId === 'al01')
  g.api('salvar', null, { colecoes: { usuarios: { salvos: [{ ...u, email }], removidos: [] } } })
  g.como('')
  g.api('pedirCodigo', null, { email })
  const ultimo = g.ctx.__emails.at(-1)
  assert.ok(!/\d{6}/.test(ultimo[1]), 'o código não pode ir no assunto')
  const codigo = ultimo[2].match(/\n(\d{6})\n/)[1]
  return g.api('confirmarCodigo', null, { email, codigo }).token
}

teste('aluno entra por código e só vê os próprios pacientes, sem dados de saúde', () => {
  const g = novoGoogle()
  const token = alunoComCodigo(g)
  const r = g.api('carregar', token)
  assert.equal(r.usuario.papel, 'aluno')
  assert.equal(r.state.alunos.length, 1)
  const meus = new Set(ESTADO.vinculos.filter((v) => v.alunoId === 'al01').map((v) => v.pacienteId))
  assert.ok(r.state.pacientes.every((p) => meus.has(p.id)))
  for (const p of r.state.pacientes) for (const k of ['telefone', 'email', 'renda', 'motivo', 'diagnostico', 'medicamento']) assert.ok(!(k in p), k)
  assert.ok(r.state.sessoes.every((x) => !('obs' in x)))
  assert.equal(r.state.casos.length + r.state.mensagens.length + r.state.logs.length, 0)
})

teste('aluno não altera nada além do próprio cadastro, e só em formato válido', () => {
  const g = novoGoogle()
  const token = alunoComCodigo(g)
  const al = g.api('carregar', token).state.alunos[0]
  falha(() => g.api('salvar', token, { colecoes: { pacientes: { salvos: [], removidos: ['pc01'] } } }), 'não permitida')
  falha(() => g.api('respostasNovas', token), 'Secretária')
  falha(() => g.api('excluirDadosPaciente', token, { id: 'pc01', confirmacao: 'x' }), 'Secretária')
  falha(() => g.api('salvar', token, { colecoes: { alunos: { salvos: [{ ...al, disponibilidade: ['x'.repeat(60000)] }], removidos: [] } } }), 'Disponibilidade')
  falha(() => g.api('salvar', token, { colecoes: { alunos: { salvos: [{ ...al, demandasAtende: ['inventada'] }], removidos: [] } } }), 'Demandas')
  falha(() => g.api('salvar', token, { colecoes: { alunos: { salvos: [{ ...al, telefone: '<script>' }], removidos: [] } } }), 'Telefone')
  g.api('salvar', token, { colecoes: { alunos: { salvos: [{ ...al, nome: 'HACK', disponibilidade: ['1-17', '1-17'] }], removidos: [] } } })
  g.como(DONO)
  const salvo = g.api('carregar', null).state.alunos.find((a) => a.id === al.id)
  assert.equal(salvo.nome, al.nome)
  assert.deepEqual(salvo.disponibilidade, ['1-17'])
})

teste('código: 5 tentativas erradas descartam o código; e-mail não cadastrado não recebe nada', () => {
  const g = novoGoogle()
  alunoComCodigo(g, 'b@faculdadegran.edu.br')
  g.como('')
  const antes = g.ctx.__emails.length
  g.api('pedirCodigo', null, { email: 'ninguem@faculdadegran.edu.br' })
  g.api('pedirCodigo', null, { email: 'secretaria@gran.com' })
  assert.equal(g.ctx.__emails.length, antes)
  g.api('pedirCodigo', null, { email: 'b@faculdadegran.edu.br' })
  let ultimo = ''
  for (let i = 0; i < 6; i++) {
    try {
      g.api('confirmarCodigo', null, { email: 'b@faculdadegran.edu.br', codigo: '000000' })
    } catch (e) {
      ultimo = e.message
    }
  }
  assert.match(ultimo, /expirado/)
})

teste('falha no envio do código responde igual e fica registrada', () => {
  const g = novoGoogle()
  alunoComCodigo(g, 'c@faculdadegran.edu.br')
  g.como('')
  g.ctx.__falharEmail = true
  assert.deepEqual(g.api('pedirCodigo', null, { email: 'c@faculdadegran.edu.br' }), { ok: true })
  const acessos = g.ctx.__planilhas.ss0.getSheetByName('acessos').rows.map((r) => r[2])
  assert.ok(acessos.includes('FALHA ao enviar código'))
})

teste('limite geral de pedidos de código', () => {
  const g = novoGoogle()
  g.como('')
  for (let i = 0; i < 45; i++) g.api('pedirCodigo', null, { email: `x${i}@faculdadegran.edu.br` })
  assert.equal(Number(g.ctx.__cache['lim:geral']), 40)
})

teste('exclusão LGPD apaga dados pessoais, casos, mensagens e o nome no histórico', () => {
  const g = novoGoogle()
  const st = g.api('carregar', null).state
  const ativo = st.vinculos.find((v) => v.status === 'ativo')
  falha(() => g.api('excluirDadosPaciente', null, { id: ativo.pacienteId, confirmacao: st.pacientes.find((p) => p.id === ativo.pacienteId).nome }), 'Encerre')
  const livre = st.pacientes.find((p) => !st.vinculos.some((v) => v.pacienteId === p.id && ['ativo', 'aguardando'].includes(v.status)))
  falha(() => g.api('excluirDadosPaciente', null, { id: livre.id, confirmacao: 'outro nome' }), 'não confere')
  g.api('salvar', null, { colecoes: { logs: { salvos: [{ id: 'lg-x', em: '2026-12-01T10:00:00Z', usuario: 'Secretária', acao: 'Viu', alvo: livre.nome }], removidos: [] } } })
  g.api('excluirDadosPaciente', null, { id: livre.id, confirmacao: livre.nome })
  const depois = g.api('carregar', null).state
  const p = depois.pacientes.find((x) => x.id === livre.id)
  assert.equal(p.nome, 'Paciente excluído (LGPD)')
  for (const k of ['telefone', 'email', 'motivo', 'diagnostico', 'medicamento', 'responsavel', 'foto', 'emergNome']) assert.ok(!p[k], k)
  assert.ok(!depois.casos.some((c) => c.pacienteId === livre.id))
  assert.ok(!depois.logs.some((l) => l.alvo === livre.nome))
})

teste('planilha de respostas apagada: o painel abre com aviso, e o dono recria', () => {
  const g = novoGoogle()
  g.ctx.__apagadas.push('respostas')
  const r = g.api('carregar', null)
  assert.equal(r.tipo, 'ok')
  assert.match(r.avisoRespostas, /recriarPlanilhaDeRespostas/)
  falha(() => g.api('respostasNovas', null), 'SEM_PLANILHA_RESPOSTAS')
  g.como('')
  falha(() => g.run('recriarPlanilhaDeRespostas()'), 'restrita')
  g.como(DONO)
  g.run('recriarPlanilhaDeRespostas()')
  assert.equal(g.api('carregar', null).avisoRespostas, '')
})

function comFormularioAlunos(g, linhas) {
  g.run("PROPS.setProperty('FORM_ALUNOS_ID', 'fa')")
  g.ctx.__fstate.fa = { destino: 'cad', respostas: [] }
  const sh = g.ctx.SpreadsheetApp.openById('cad').getSheets()[0]
  sh.maxC = 40
  const cab = ['Carimbo de data/hora', 'Endereço de e-mail', 'Nome completo', 'Telefone com WhatsApp', 'Período', 'Supervisor(a)',
    'Quando você pode atender? [Segunda]', 'Quando você pode atender? [Terça]', 'Quando você pode atender? [Quarta]', 'Quando você pode atender? [Quinta]', 'Quando você pode atender? [Sexta]',
    'Demandas que você atende', 'Demandas que você NÃO atende', 'Ciência do POP e das normas de vestimenta']
  sh.rows = [cab, ...linhas]
  return sh
}
const SUP = ESTADO.supervisores[0].nome
const CAT1 = ESTADO.categorias.find((c) => c.id === 'c01').nome
const CAT2 = ESTADO.categorias.find((c) => c.id === 'c05').nome
const CIENCIA = 'Li e concordo com o POP do Serviço-Escola e com as normas de vestimenta.'
const boa = (email, quando = '03/12/2026 10:00:00') => [quando, email, 'Joana Exemplo Estagiária', '41 90000-7777', '10º período', SUP, '17h, 18h', '', '19h', '', '', `${CAT1}, ${CAT2}`, '', CIENCIA]

teste('cadastro de aluno: servidor confere cada resposta', () => {
  const g = novoGoogle()
  comFormularioAlunos(g, [
    boa('joana@faculdadegran.edu.br'),
    boa('joana@gmail.com', '03/12/2026 10:05:00'),
    ['03/12/2026 10:06:00', 'x@faculdadegran.edu.br', '', '123', '', 'Ninguém', '', '', '', '', '', '', '', ''],
  ])
  const r = g.api('cadastrosAlunos', null)
  assert.equal(r.linhas.length, 3)
  const [ok, fora, ruim] = r.linhas
  assert.equal(ok.erros.length, 0)
  assert.deepEqual(ok.aluno.disponibilidade, ['1-17', '1-18', '3-19'])
  assert.deepEqual(ok.aluno.demandasAtende, ['c01', 'c05'])
  assert.equal(ok.aluno.periodo, 10)
  assert.ok(fora.erros.some((e) => e.includes('domínio')))
  assert.ok(ruim.erros.length >= 4)
  assert.equal(g.api('carregar', null).cadastrosAlunos, 3)
})

teste('cadastro de aluno: só a Secretária vê e decide; aprovado vira aluno com acesso', () => {
  const g = novoGoogle()
  comFormularioAlunos(g, [boa('joana@faculdadegran.edu.br'), ['03/12/2026 10:06:00', 'x@faculdadegran.edu.br', '', '', '', '', '', '', '', '', '', '', '', '']])
  const token = alunoComCodigo(g)
  falha(() => g.api('cadastrosAlunos', token), 'Secretária')
  falha(() => g.api('aprovarCadastroAluno', token, { id: 'x' }), 'Secretária')
  g.como('')
  falha(() => g.api('cadastrosAlunos', null), 'SEM_IDENTIDADE')
  g.como(DONO)
  const [ok, ruim] = g.api('cadastrosAlunos', null).linhas
  falha(() => g.api('aprovarCadastroAluno', null, { id: ruim.id }), 'erros')
  g.api('aprovarCadastroAluno', null, { id: ok.id })
  const st = g.api('carregar', null).state
  const al = st.alunos.find((a) => a.email === 'joana@faculdadegran.edu.br')
  assert.ok(al)
  assert.equal(al.supervisorId, ESTADO.supervisores[0].id)
  assert.equal(al.docs.find((d) => d.tipo.startsWith('Ciência')).status, 'entregue')
  assert.ok(st.usuarios.some((u) => u.alunoId === al.id && u.papel === 'aluno'))
  // a linha aprovada saiu; a com erro continua até ser recusada
  let resto = g.api('cadastrosAlunos', null).linhas
  assert.equal(resto.length, 1)
  g.api('recusarCadastroAluno', null, { id: resto[0].id })
  assert.equal(g.api('cadastrosAlunos', null).linhas.length, 0)
  // e o novo aluno entra no portal de estágio por código
  g.como('')
  g.api('pedirCodigo', null, { email: 'joana@faculdadegran.edu.br' })
  assert.equal(g.ctx.__emails.at(-1)[0], 'joana@faculdadegran.edu.br')
})

teste('cadastro de aluno: e-mail que já tem acesso não é aprovado de novo', () => {
  const g = novoGoogle()
  const email = ESTADO.usuarios.find((u) => u.papel === 'aluno').email
  comFormularioAlunos(g, [boa(email)])
  const [l] = g.api('cadastrosAlunos', null).linhas
  assert.ok(l.erros.some((e) => e.includes('já tem acesso')) || l.erros.some((e) => e.includes('domínio')))
  falha(() => g.api('aprovarCadastroAluno', null, { id: l.id }), 'erros')
})

teste('criar e atualizar o formulário de alunos: só o dono', () => {
  const g = novoGoogle()
  g.como('')
  falha(() => g.run('criarFormularioAlunos()'), 'restrita')
  falha(() => g.run('atualizarFormularioAlunos()'), 'restrita')
})

teste('valor gigante é recusado antes de corromper a planilha', () => {
  const g = novoGoogle()
  const p = g.api('carregar', null).state.pacientes[0]
  falha(() => g.api('salvar', null, { colecoes: { pacientes: { salvos: [{ ...p, motivo: 'x'.repeat(50000) }], removidos: [] } } }), 'grande demais')
})

let ok = 0
for (const [nome, fn] of testes) {
  try {
    fn()
    ok++
    console.log(`  ✓ ${nome}`)
  } catch (e) {
    console.log(`  ✗ ${nome}\n      ${e.message}`)
  }
}
console.log(`\n${ok}/${testes.length} testes passaram`)
process.exit(ok === testes.length ? 0 : 1)
