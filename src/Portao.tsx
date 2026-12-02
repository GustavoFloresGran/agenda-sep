import { useEffect, type ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { noServidor } from './backend'
import { conectar, inicializarBanco, useConexao, useUsuario } from './store'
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
