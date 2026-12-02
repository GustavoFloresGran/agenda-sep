import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { noServidor } from './backend'
import { conectar, confirmarCodigo, inicializarBanco, pedirCodigo, useConexao, useUsuario } from './store'
import { TopoPublico } from './ui'

function Tela({ titulo, children }: { titulo: string; children?: ReactNode }) {
  return (
    <div className="public">
      <div className="public-inner">
        <TopoPublico />
        <div className="card stack">
          <h1>{titulo}</h1>
          {children}
        </div>
      </div>
    </div>
  )
}

/** Login dos alunos (e-mail de outra organização do Google): código de 6 dígitos enviado ao e-mail. */
function LoginCodigo({ aviso }: { aviso?: string }) {
  const [email, setEmail] = useState('')
  const [codigo, setCodigo] = useState('')
  const [etapa, setEtapa] = useState<'email' | 'codigo'>('email')
  const [ocupado, setOcupado] = useState(false)
  const [erro, setErro] = useState('')
  const msg = (e: unknown) => String(e instanceof Error ? e.message : e).replace(/^Error:\s*/, '').replace(/^Exception:\s*/, '')

  async function enviarEmail(e: FormEvent) {
    e.preventDefault()
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setErro('Digite seu e-mail institucional.')
    setOcupado(true)
    setErro('')
    try {
      await pedirCodigo(email.trim())
      setEtapa('codigo')
    } catch (x) {
      setErro(msg(x))
    } finally {
      setOcupado(false)
    }
  }
  async function enviarCodigo(e: FormEvent) {
    e.preventDefault()
    setOcupado(true)
    setErro('')
    try {
      await confirmarCodigo(email.trim(), codigo)
    } catch (x) {
      setErro(msg(x))
      setOcupado(false)
    }
  }

  return (
    <Tela titulo="Painel do estagiário">
      {aviso && <p className="aviso warn small">{aviso}</p>}
      {etapa === 'email' ? (
        <form className="stack" onSubmit={enviarEmail}>
          <p>Digite seu e-mail institucional. Vamos enviar um código de acesso para ele.</p>
          <label className="field">
            <span>E-mail institucional</span>
            <input id="login-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nome@faculdadegran.edu.br" />
          </label>
          <div className="row">
            <button className="btn primary" disabled={ocupado}>
              {ocupado ? 'Enviando…' : 'Enviar código'}
            </button>
          </div>
        </form>
      ) : (
        <form className="stack" onSubmit={enviarCodigo}>
          <p>
            Se <b>{email}</b> tiver acesso liberado, você vai receber um código de 6 dígitos em alguns instantes. Confira também a caixa de spam. O código vale 10 minutos.
          </p>
          <label className="field">
            <span>Código</span>
            <input id="login-codigo" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={codigo} onChange={(e) => setCodigo(e.target.value.replace(/\D/g, ''))} />
          </label>
          <div className="row">
            <button className="btn primary" disabled={ocupado || codigo.length !== 6}>
              {ocupado ? 'Conferindo…' : 'Entrar'}
            </button>
            <button type="button" className="btn" onClick={() => (setEtapa('email'), setCodigo(''), setErro(''))}>
              Usar outro e-mail
            </button>
          </div>
        </form>
      )}
      {erro && <p className="aviso crit small">{erro}</p>}
      <p className="small muted">Equipe do SEP: use o link da equipe, com a conta @gran.com.</p>
    </Tela>
  )
}

/** No painel da equipe (Apps Script): carrega os dados do servidor e decide para onde a pessoa vai. */
export default function Portao({ children }: { children: ReactNode }) {
  const c = useConexao()
  const u = useUsuario()
  const loc = useLocation()
  useEffect(() => {
    if (noServidor) conectar()
  }, [])

  if (!noServidor) return <>{children}</>
  if (c.tipo === 'carregando') return <Tela titulo="Carregando…" />
  if (c.tipo === 'login') return <LoginCodigo aviso={c.aviso} />
  if (c.tipo === 'erro')
    return (
      <Tela titulo="Não foi possível abrir o painel">
        <p className="aviso crit">{c.mensagem}</p>
        <div className="row">
          <button className="btn primary" onClick={() => conectar()}>
            Tentar de novo
          </button>
        </div>
      </Tela>
    )
  if (c.tipo === 'semAcesso')
    return (
      <Tela titulo="Acesso não liberado">
        <p>
          A conta <b>{c.email}</b> não tem acesso ao sistema do Serviço-Escola. Peça à Secretária para liberar seu acesso.
        </p>
        <p className="small muted">Se você entrou com a conta errada, troque de conta no Google e abra o link de novo.</p>
      </Tela>
    )
  if (c.tipo === 'vazio')
    return (
      <Tela titulo="Banco de dados vazio">
        {c.dono ? (
          <>
            <p>Este é o primeiro acesso. Para testar, o banco pode começar com os dados fictícios da versão de testes. A sua conta ({c.email}) fica como Secretária.</p>
            <div className="row">
              <button className="btn primary" onClick={() => inicializarBanco()}>
                Criar banco com dados fictícios
              </button>
            </div>
          </>
        ) : (
          <p>O sistema ainda não foi configurado. Fale com o administrador.</p>
        )}
      </Tela>
    )
  if (!u) return <Tela titulo="Acesso não liberado" />
  // Sem página pública aqui: cada perfil vai direto para o seu painel.
  const destino = u.papel === 'aluno' ? '/aluno' : '/admin'
  if (loc.pathname === '/' || loc.pathname === '/agendar' || !loc.pathname.startsWith(destino)) return <Navigate to={destino} replace />
  return <>{children}</>
}
