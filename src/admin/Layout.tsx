import { useEffect } from 'react'
import { NavLink, Navigate, Outlet, useNavigate } from 'react-router-dom'
import { manterAgenda, verificarPrazos } from '../actions'
import { entrar, restaurarDadosDeExemplo, useStore, useUsuario } from '../store'
import { SimboloG } from '../ui'
import { hoje } from '../util'

export default function AdminLayout() {
  const u = useUsuario()
  const s = useStore()
  const nav = useNavigate()
  useEffect(() => {
    verificarPrazos()
    manterAgenda()
  }, [])
  if (!u || u.papel === 'aluno') return <Navigate to="/" replace />

  const casos = s.casos.filter((c) => c.status === 'aberto').length
  const msgs = s.mensagens.filter((m) => !m.enviada).length
  const fila = s.pacientes.filter((p) => p.status === 'fila').length
  const hojeN = s.sessoes.filter((x) => x.data === hoje()).length
  const itens: [string, string, number?][] = [
    ['/admin', 'Início'],
    ['/admin/agenda', 'Agenda', hojeN || undefined],
    ['/admin/fila', 'Fila de espera'],
    ['/admin/importar', 'Importar inscrições'],
    ['/admin/compatibilidade', 'Compatibilidade'],
    ['/admin/casos', 'Casos', casos || undefined],
    ['/admin/mensagens', 'Mensagens', msgs || undefined],
  ]
  const cad: [string, string][] = [
    ['/admin/pacientes', 'Pacientes'],
    ['/admin/alunos', 'Alunos'],
    ['/admin/supervisores', 'Supervisores'],
    ['/admin/configuracoes', 'Configurações'],
    ['/admin/log', 'Log de acesso'],
  ]
  return (
    <div className="app">
      <aside className="side">
        <div className="brand">
          <div className="brand-mark">
            <SimboloG />
          </div>
          <div>
            <b>Agenda SEP</b>
            <span className="small muted">Serviço-Escola de Psicologia</span>
          </div>
        </div>
        <nav className="nav" aria-label="Painel">
          {itens.map(([to, t, n]) => (
            <NavLink key={to} to={to} end={to === '/admin'}>
              {t}
              {n ? <span className="count">{to === '/admin/agenda' ? n : n}</span> : null}
            </NavLink>
          ))}
          <div className="nav-sep" />
          {cad.map(([to, t]) => (
            <NavLink key={to} to={to}>
              {t}
            </NavLink>
          ))}
          <div className="nav-sep" />
        </nav>
        <div className="side-foot stack" style={{ gap: 6, marginTop: 'auto', padding: '8px' }}>
          <span className="small muted">
            {u.nome} · {fila} na fila
          </span>
          <button className="btn sm" onClick={() => (entrar(null), nav('/'))}>
            Sair
          </button>
          <button
            className="btn sm ghost"
            title="Apaga as alterações feitas neste navegador e volta aos dados fictícios iniciais"
            onClick={() => restaurarDadosDeExemplo()}
          >
            Restaurar dados de exemplo
          </button>
        </div>
      </aside>
      <main className="main">
        <div className="main-inner">
          <div className="demo-bar">
            <b>Versão de testes</b> com dados fictícios. WhatsApp e e-mails ficam em “Mensagens” para envio manual.
          </div>
          <Outlet />
        </div>
      </main>
    </div>
  )
}
