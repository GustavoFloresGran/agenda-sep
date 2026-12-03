import { useEffect } from 'react'
import { NavLink, Navigate, Outlet, useNavigate } from 'react-router-dom'
import { manterAgenda, verificarPrazos } from '../actions'
import { noServidor } from '../backend'
import { entrar, restaurarDadosDeExemplo, useConexao, useStore, useUsuario } from '../store'
import { SimboloG } from '../ui'
import { hoje } from '../util'

export default function AdminLayout() {
  const u = useUsuario()
  const s = useStore()
  const nav = useNavigate()
  const con = useConexao()
  const pendentes = con.tipo === 'ok' ? con.pendentes : 0
  const riscoPendente = con.tipo === 'ok' ? con.riscoPendente : 0
  const avisoRespostas = con.tipo === 'ok' ? con.avisoRespostas : ''
  const cadastrosAlunos = con.tipo === 'ok' ? con.cadastrosAlunos : 0
  const podeEditar = u?.papel === 'secretaria'
  useEffect(() => {
    if (!podeEditar) return
    verificarPrazos()
    manterAgenda()
  }, [podeEditar])
  if (!u || u.papel === 'aluno') return <Navigate to="/" replace />

  const casos = s.casos.filter((c) => c.status === 'aberto').length
  const msgs = s.mensagens.filter((m) => !m.enviada).length
  const fila = s.pacientes.filter((p) => p.status === 'fila').length
  const hojeN = s.sessoes.filter((x) => x.data === hoje()).length
  const itens: [string, string, number?][] = [
    ['/admin', 'Início'],
    ['/admin/agenda', 'Agenda', hojeN || undefined],
    ['/admin/fila', 'Fila de espera'],
    ['/admin/importar', 'Importar inscrições', pendentes || undefined],
    ['/admin/compatibilidade', 'Compatibilidade'],
    ['/admin/casos', 'Casos', casos || undefined],
    ['/admin/mensagens', 'Mensagens', msgs || undefined],
  ]
  const cad: [string, string, number?][] = [
    ['/admin/pacientes', 'Pacientes'],
    ['/admin/alunos', 'Alunos'],
    ['/admin/cadastros-alunos', 'Cadastros de alunos', cadastrosAlunos || undefined],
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
          {cad.map(([to, t, n]) => (
            <NavLink key={to} to={to}>
              {t}
              {n ? <span className="count">{n}</span> : null}
            </NavLink>
          ))}
          <div className="nav-sep" />
        </nav>
        <div className="side-foot stack" style={{ gap: 6, marginTop: 'auto', padding: '8px' }}>
          <span className="small muted">
            {u.nome} · {fila} na fila
          </span>
          {!noServidor && (
            <>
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
            </>
          )}
        </div>
      </aside>
      <main className="main">
        <div className="main-inner">
          <div className="demo-bar">
            {noServidor ? (
              <>
                <b>Painel da equipe</b> (prova de conceito). Dados na planilha-banco do SEP. WhatsApp e e-mails ficam em “Mensagens” para envio manual.
              </>
            ) : (
              <>
                <b>Versão de testes</b> com dados fictícios. WhatsApp e e-mails ficam em “Mensagens” para envio manual.
              </>
            )}
          </div>
          {avisoRespostas && <div className="aviso crit">{avisoRespostas}</div>}
          {riscoPendente > 0 && (
            <div className="aviso crit">
              <b>
                {riscoPendente} inscrição(ões) com sinal de risco ainda não importada(s).
              </b>{' '}
              Importe agora e avalie o Caso de triagem (POP 9.2). <NavLink to="/admin/importar">Importar inscrições</NavLink>
            </div>
          )}
          <Outlet />
        </div>
      </main>
    </div>
  )
}
