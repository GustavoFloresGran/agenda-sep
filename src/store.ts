import { useSyncExternalStore } from 'react'
import { chamar, definirSessao, noServidor, temSessaoPorCodigo } from './backend'
import type { State, Usuario } from './types'
import { criarDadosIniciais } from './seed'
import { agoraISO, uid } from './util'

// Camada de dados.
// - GitHub Pages (testes): tudo fica no navegador (localStorage), com dados fictícios.
// - Apps Script (painel da equipe): os dados vêm da planilha-banco pelo servidor, que
//   confere quem está logado e entrega só o que o perfil pode ver. Nada fica guardado
//   no navegador; cada alteração é enviada ao servidor.

const CHAVE = 'sep-agenda:v1'
const CHAVE_USUARIO = 'sep-agenda:usuario'

function ler<T>(chave: string): T | null {
  if (noServidor) return null
  try {
    const t = localStorage.getItem(chave)
    return t ? (JSON.parse(t) as T) : null
  } catch {
    return null
  }
}
function gravar(chave: string, valor: unknown) {
  if (noServidor) return
  try {
    if (valor === null) localStorage.removeItem(chave)
    else localStorage.setItem(chave, JSON.stringify(valor))
  } catch {
    /* armazenamento indisponível: segue só em memória */
  }
}

function estadoVazio(): State {
  const s = criarDadosIniciais()
  for (const k of COLECOES) (s[k] as unknown[]) = []
  return s
}

export const COLECOES = [
  'abordagens', 'categorias', 'salas', 'supervisores', 'alunos', 'pacientes',
  'vinculos', 'sessoes', 'casos', 'mensagens', 'usuarios', 'logs',
] as const
type Colecao = (typeof COLECOES)[number]

let state: State = noServidor ? estadoVazio() : (ler<State>(CHAVE) ?? criarDadosIniciais())
let usuario: Usuario | null = ler<Usuario>(CHAVE_USUARIO)
const ouvintes = new Set<() => void>()
const avisar = () => ouvintes.forEach((f) => f())

// ---------- Conexão com o servidor ----------
export type Conexao =
  | { tipo: 'local' }
  | { tipo: 'carregando' }
  | { tipo: 'ok'; pendentes: number; riscoPendente: number; avisoRespostas: string; cadastrosAlunos: number }
  | { tipo: 'vazio'; dono: boolean; email: string }
  | { tipo: 'semAcesso'; email: string }
  | { tipo: 'login'; aviso?: string }
  | { tipo: 'erro'; mensagem: string }
let conexao: Conexao = noServidor ? { tipo: 'carregando' } : { tipo: 'local' }
const setConexao = (c: Conexao) => {
  conexao = c
  avisar()
}

type Resposta =
  | { tipo: 'ok'; usuario: Usuario; state: State; pendentes: number; riscoPendente?: number; avisoRespostas?: string; cadastrosAlunos?: number }
  | { tipo: 'vazio'; dono: boolean; email: string }
  | { tipo: 'semAcesso'; email: string }

export function mensagemErro(e: unknown): string {
  const m = e instanceof Error ? e.message : String(e)
  if (m.includes('SEM_PLANILHA_RESPOSTAS'))
    return 'A planilha de respostas do formulário não foi encontrada. Peça ao administrador para executar recriarPlanilhaDeRespostas no editor do Apps Script.'
  if (m.includes('SEM_IDENTIDADE'))
    return 'O Google não informou ao sistema qual conta está acessando. Isso acontece quando a conta é de outra organização do Google (por exemplo, um domínio de alunos separado do domínio da equipe).'
  return m
}

export async function conectar() {
  if (!noServidor) return
  setConexao({ tipo: 'carregando' })
  try {
    const r = await chamar<Resposta>('carregar')
    if (r.tipo === 'ok') {
      state = r.state
      usuario = r.usuario
      setConexao({ tipo: 'ok', pendentes: r.pendentes, riscoPendente: r.riscoPendente ?? 0, avisoRespostas: r.avisoRespostas ?? '', cadastrosAlunos: r.cadastrosAlunos ?? 0 })
    } else setConexao(r)
  } catch (e) {
    if (String(e instanceof Error ? e.message : e).includes('SEM_IDENTIDADE')) {
      // Conta de outra organização (ou sem login): entra por código enviado ao e-mail.
      const expirou = temSessaoPorCodigo()
      definirSessao(null)
      setConexao({ tipo: 'login', aviso: expirou ? 'Sua sessão expirou. Entre de novo.' : undefined })
    } else setConexao({ tipo: 'erro', mensagem: mensagemErro(e) })
  }
}

export async function pedirCodigo(email: string) {
  await chamar('pedirCodigo', { email })
}
export async function confirmarCodigo(email: string, codigo: string) {
  const r = await chamar<{ token: string }>('confirmarCodigo', { email, codigo })
  definirSessao(r.token)
  await conectar()
}
export async function sairDaSessao() {
  try {
    await chamar('sair')
  } finally {
    definirSessao(null)
    usuario = null
    state = estadoVazio()
    setConexao({ tipo: 'login' })
  }
}

/**
 * Pedido de exclusão (LGPD). No painel da equipe o servidor apaga os dados pessoais e o que os
 * repete (casos, mensagens, nome no histórico); na versão de testes, o mesmo é feito no navegador.
 */
export async function excluirDadosPaciente(id: string, confirmacao: string) {
  if (noServidor) {
    await chamar('excluirDadosPaciente', { id, confirmacao })
    await conectar()
    return
  }
  const p = state.pacientes.find((x) => x.id === id)
  if (!p || p.nome.trim() !== confirmacao.trim()) throw new Error('O nome digitado não confere com o cadastro.')
  if (state.vinculos.some((v) => v.pacienteId === id && (v.status === 'ativo' || v.status === 'aguardando')))
    throw new Error('Encerre o atendimento deste paciente antes de excluir os dados.')
  const nome = p.nome
  const tel = p.telefone.replace(/\D/g, '')
  alterar((s) => {
    const i = s.pacientes.findIndex((x) => x.id === id)
    s.pacientes[i] = {
      ...s.pacientes[i], nome: 'Paciente excluído (LGPD)', nascimento: '1900-01-01', telefone: '', email: '', genero: '', renda: '',
      emergNome: '', emergTel: '', categorias: [], motivo: '', atendPsico: false, acompPsiq: false, diagnostico: null, medicamento: null,
      encaminhamento: null, disponibilidade: [], responsavel: null, alunoGran: null, foto: null, docs: [], status: 'encerrado',
    }
    s.casos = s.casos.filter((c) => c.pacienteId !== id)
    s.mensagens = s.mensagens.filter((m) => m.nomePara !== nome && (!tel || m.para.replace(/\D/g, '') !== tel))
    for (const l of s.logs) if (l.alvo === nome) l.alvo = `Paciente ${id} (excluído)`
    registrarLog(s, 'Excluiu dados pessoais (LGPD)', `Paciente ${id}`)
  })
}

/** Primeiro uso: cria o banco com os dados fictícios (só o dono do sistema pode). */
export async function inicializarBanco() {
  setConexao({ tipo: 'carregando' })
  try {
    await chamar('inicializar', criarDadosIniciais())
    await conectar()
  } catch (e) {
    setConexao({ tipo: 'erro', mensagem: mensagemErro(e) })
  }
}

export function setPendentes(n: number, riscoPendente?: number) {
  if (conexao.tipo === 'ok') setConexao({ ...conexao, pendentes: n, riscoPendente: riscoPendente ?? conexao.riscoPendente })
}

/** Só o que mudou: registros alterados ou novos e ids removidos, por coleção. */
function diferenca(antes: State, depois: State) {
  const colecoes: Partial<Record<Colecao, { salvos: unknown[]; removidos: string[] }>> = {}
  for (const c of COLECOES) {
    const a = antes[c] as { id: string }[]
    const d = depois[c] as { id: string }[]
    if (a === d) continue
    const mapa = new Map(a.map((x) => [x.id, JSON.stringify(x)]))
    const ids = new Set(d.map((x) => x.id))
    const salvos = d.filter((x) => mapa.get(x.id) !== JSON.stringify(x))
    const removidos = a.filter((x) => !ids.has(x.id)).map((x) => x.id)
    if (salvos.length || removidos.length) colecoes[c] = { salvos, removidos }
  }
  const config = JSON.stringify(antes.config) !== JSON.stringify(depois.config) ? depois.config : undefined
  return { colecoes, config }
}

let fila: Promise<unknown> = Promise.resolve()
let falhou = false
function enviar(antes: State, depois: State) {
  const d = diferenca(antes, depois)
  if (!Object.keys(d.colecoes).length && !d.config) return
  fila = fila
    .then(() => chamar('salvar', d))
    .catch((e) => {
      falhou = true
      setConexao({ tipo: 'erro', mensagem: `Não foi possível salvar a última alteração. Recarregue a página antes de continuar. (${mensagemErro(e)})` })
    })
}
/** Espera as gravações pendentes terminarem; falha se alguma não foi salva no servidor. */
export async function esperarSalvamento() {
  await fila
  if (falhou) throw new Error('Alterações não salvas')
}

// ---------- API usada pelas telas ----------
export const getState = () => state
export const getUsuario = () => usuario

/** Aplica uma alteração sobre uma cópia do estado e salva. */
export function alterar(fn: (s: State) => void) {
  const antes = state
  const copia = structuredClone(state)
  fn(copia)
  state = copia
  gravar(CHAVE, state)
  avisar()
  if (noServidor) enviar(antes, copia)
}

export function registrarLog(s: State, acao: string, alvo: string) {
  s.logs.unshift({ id: uid(), em: agoraISO(), usuario: usuario?.nome ?? 'Página pública', acao, alvo })
  if (s.logs.length > 500) s.logs.length = 500
}

export function entrar(u: Usuario | null) {
  if (noServidor) return // no painel da equipe, quem entra é definido pelo login Google
  usuario = u
  gravar(CHAVE_USUARIO, u)
  avisar()
}

export function restaurarDadosDeExemplo() {
  if (noServidor) return
  state = criarDadosIniciais()
  gravar(CHAVE, state)
  avisar()
}

const assinar = (f: () => void) => {
  ouvintes.add(f)
  return () => ouvintes.delete(f)
}

/** Estado completo; os componentes derivam o que precisam (o objeto só muda quando há alteração). */
export function useStore(): State {
  return useSyncExternalStore(assinar, () => state)
}
export function useUsuario(): Usuario | null {
  return useSyncExternalStore(assinar, () => usuario)
}
export function useConexao(): Conexao {
  return useSyncExternalStore(assinar, () => conexao)
}
