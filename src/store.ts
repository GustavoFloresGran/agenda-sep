import { useSyncExternalStore } from 'react'
import type { State, Usuario } from './types'
import { criarDadosIniciais } from './seed'
import { agoraISO, uid } from './util'

// Camada de dados da fase de testes: tudo fica no navegador (localStorage).
// Na versão com Supabase, só este arquivo e o actions.ts mudam: as telas continuam iguais.

const CHAVE = 'sep-agenda:v1'
const CHAVE_USUARIO = 'sep-agenda:usuario'

function ler<T>(chave: string): T | null {
  try {
    const t = localStorage.getItem(chave)
    return t ? (JSON.parse(t) as T) : null
  } catch {
    return null
  }
}
function gravar(chave: string, valor: unknown) {
  try {
    if (valor === null) localStorage.removeItem(chave)
    else localStorage.setItem(chave, JSON.stringify(valor))
  } catch {
    /* armazenamento indisponível: segue só em memória */
  }
}

let state: State = ler<State>(CHAVE) ?? criarDadosIniciais()
let usuario: Usuario | null = ler<Usuario>(CHAVE_USUARIO)
const ouvintes = new Set<() => void>()
const avisar = () => ouvintes.forEach((f) => f())

export const getState = () => state
export const getUsuario = () => usuario

/** Aplica uma alteração sobre uma cópia do estado e salva. */
export function alterar(fn: (s: State) => void) {
  const copia = structuredClone(state)
  fn(copia)
  state = copia
  gravar(CHAVE, state)
  avisar()
}

export function registrarLog(s: State, acao: string, alvo: string) {
  s.logs.unshift({ id: uid(), em: agoraISO(), usuario: usuario?.nome ?? 'Página pública', acao, alvo })
  if (s.logs.length > 500) s.logs.length = 500
}

export function entrar(u: Usuario | null) {
  usuario = u
  gravar(CHAVE_USUARIO, u)
  avisar()
}

export function restaurarDadosDeExemplo() {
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
