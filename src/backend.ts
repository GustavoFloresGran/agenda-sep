// Ponte com o servidor do Google Apps Script (apps-script/Code.gs).
// Quando o painel é aberto pelo endereço do Apps Script, `google.script.run` existe e
// os dados vêm da planilha-banco. No GitHub Pages ele não existe e o sistema usa o
// armazenamento do navegador com dados fictícios (versão de testes).

interface Runner {
  withSuccessHandler(f: (r: unknown) => void): Runner
  withFailureHandler(f: (e: Error) => void): Runner
  [fn: string]: unknown
}
declare global {
  interface Window {
    google?: { script?: { run?: Runner } }
  }
}

export const noServidor = typeof window !== 'undefined' && !!window.google?.script?.run

// Sessão do login por código (alunos de outra organização do Google). Dura só enquanto a aba
// estiver aberta; quem entra com a conta Google da organização não usa.
const CHAVE_SESSAO = 'sep-agenda:sessao'
let sessao: string | null = (() => {
  try {
    return sessionStorage.getItem(CHAVE_SESSAO)
  } catch {
    return null
  }
})()
export const temSessaoPorCodigo = () => !!sessao
export function definirSessao(t: string | null) {
  sessao = t
  try {
    if (t) sessionStorage.setItem(CHAVE_SESSAO, t)
    else sessionStorage.removeItem(CHAVE_SESSAO)
  } catch {
    /* sem sessionStorage: a sessão fica só em memória */
  }
}

/** Chama uma função do Code.gs. Vai como texto JSON {t: sessão, d: dados}; a resposta também é JSON. */
export function chamar<T>(fn: string, arg?: unknown): Promise<T> {
  return new Promise((ok, erro) => {
    const r = window.google!.script!.run!.withSuccessHandler((x) => ok((typeof x === 'string' ? JSON.parse(x) : x) as T)).withFailureHandler(erro)
    // Porta única do servidor: `api` só aceita as operações listadas em ROTAS (Code.gs).
    const f = r.api as (this: Runner, fn: string, a: string) => void
    f.call(r, fn, JSON.stringify({ t: sessao, d: arg }))
  })
}
