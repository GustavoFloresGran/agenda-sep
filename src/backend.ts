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

/** Chama uma função do Code.gs. Argumentos e resposta trafegam como texto JSON. */
export function chamar<T>(fn: string, arg?: unknown): Promise<T> {
  return new Promise((ok, erro) => {
    const r = window.google!.script!.run!.withSuccessHandler((x) => ok((typeof x === 'string' ? JSON.parse(x) : x) as T)).withFailureHandler(erro)
    const f = r[fn] as (this: Runner, a?: string) => void
    if (arg === undefined) f.call(r)
    else f.call(r, JSON.stringify(arg))
  })
}
