import { useState } from 'react'
import { Link } from 'react-router-dom'
import { gerarLembretes, respostaPaciente } from '../actions'
import { detalheSessao, nomeAluno, nomePac, nomeSala } from '../lookup'
import { filaOrdenada, ROTULO_CASO } from '../rules'
import { useStore } from '../store'
import { Avatar, StatusSessao, toast } from '../ui'
import { addDays, fmtData, fmtDataHora, hoje, slotLabel } from '../util'
import SessaoModal from './SessaoModal'

export default function Painel() {
  const s = useStore()
  const [aberta, setAberta] = useState<string | null>(null)
  const h = hoje()
  const amanha = addDays(h, 1)
  const deHoje = s.sessoes.filter((x) => x.data === h).sort((a, b) => a.hora - b.hora)
  const deAmanha = s.sessoes.filter((x) => x.data === amanha)
  const semLembrete = deAmanha.filter((x) => x.status === 'agendada' && !x.lembreteEnviado).length
  const aguardando = s.vinculos.filter((v) => v.status === 'aguardando')
  const casos = s.casos.filter((c) => c.status === 'aberto')
  const fila = filaOrdenada(s)
  const urgentes = fila.filter((p) => p.urgencia === 'alta').length
  const prazo = s.config.horasResposta * 3600 * 1000

  return (
    <>
      <div className="page-h">
        <div>
          <span className="eyebrow">{new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long' })}</span>
          <h1>Início</h1>
        </div>
      </div>

      <div className="stats">
        <Link to="/admin/agenda" className="stat">
          <div className="v">{deHoje.length}</div>
          <div className="muted">sessões hoje</div>
        </Link>
        <Link to="/admin/fila" className={`stat ${urgentes ? 'alerta' : ''}`}>
          <div className="v">{fila.length}</div>
          <div className="muted">na fila · {urgentes} com urgência alta</div>
        </Link>
        <Link to="/admin/casos" className={`stat ${casos.length ? 'alerta' : ''}`}>
          <div className="v">{casos.length}</div>
          <div className="muted">casos para decidir</div>
        </Link>
        <div className="stat">
          <div className="v">{aguardando.length}</div>
          <div className="muted">aguardando resposta do paciente</div>
        </div>
      </div>

      <section className="card">
        <div className="card-h">
          <h2>Confirmações de amanhã</h2>
          <span className="muted small num">
            {fmtData(amanha)} · {deAmanha.length} sessão(ões)
          </span>
          <span className="spacer" />
          <button
            className="btn primary"
            disabled={!semLembrete}
            onClick={() => {
              const n = gerarLembretes(amanha)
              toast(`${n} mensagem(ns) de confirmação prontas em Mensagens`)
            }}
          >
            {semLembrete ? `Gerar ${semLembrete} lembrete(s) de WhatsApp` : deAmanha.length ? 'Lembretes já gerados' : 'Nenhuma sessão amanhã'}
          </button>
        </div>
        <p className="small muted">Envie no primeiro horário do dia. Quando o paciente responder, marque a sessão como confirmada ou cancelada na Agenda.</p>
      </section>

      <section className="card">
        <div className="card-h">
          <h2>Hoje</h2>
        </div>
        {deHoje.length === 0 ? (
          <p className="vazio">Nenhuma sessão marcada para hoje.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Hora</th>
                  <th>Paciente</th>
                  <th>Estagiário(a)</th>
                  <th>Sala</th>
                  <th>Situação</th>
                </tr>
              </thead>
              <tbody>
                {deHoje.map((x) => {
                  const { p, a } = detalheSessao(s, x)
                  return (
                    <tr key={x.id} className="clicavel" onClick={() => setAberta(x.id)}>
                      <td className="num">{x.hora}h</td>
                      <td>{p.nome}</td>
                      <td>{a.nome}</td>
                      <td>{nomeSala(s, x.salaId)}</td>
                      <td>
                        <StatusSessao x={x} />
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="card">
        <div className="card-h">
          <h2>Aguardando resposta do paciente</h2>
          <span className="small muted">prazo de {s.config.horasResposta}h; depois disso o horário é liberado</span>
        </div>
        {aguardando.length === 0 ? (
          <p className="vazio">Nenhuma proposta pendente.</p>
        ) : (
          <div className="stack" style={{ gap: 10 }}>
            {aguardando.map((v) => {
              const restante = Math.max(0, prazo - (Date.now() - Date.parse(v.propostoEm)))
              const p = s.pacientes.find((x) => x.id === v.pacienteId)!
              return (
                <div key={v.id} className="row" style={{ borderBottom: '1px solid var(--line)', paddingBottom: 10 }}>
                  <Avatar nome={p.nome} foto={p.foto} />
                  <div style={{ minWidth: 0 }}>
                    <b>{nomePac(s, v.pacienteId)}</b> com {nomeAluno(s, v.alunoId)}
                    <div className="small muted num">
                      {slotLabel(v.slot)}, a partir de {fmtData(v.primeiraData)} · proposto {fmtDataHora(v.propostoEm)} · faltam {Math.ceil(restante / 36e5)}h
                    </div>
                  </div>
                  <span className="spacer" />
                  <button className="btn primary sm" onClick={() => (respostaPaciente(v.id, true), toast('Confirmado. E-mail ao aluno pronto em Mensagens.'))}>
                    Paciente confirmou
                  </button>
                  <button className="btn sm" onClick={() => (respostaPaciente(v.id, false), toast('Paciente voltou para a fila'))}>
                    Recusou
                  </button>
                </div>
              )
            })}
          </div>
        )}
      </section>

      {casos.length > 0 && (
        <section className="card">
          <div className="card-h">
            <h2>Casos abertos</h2>
            <span className="spacer" />
            <Link to="/admin/casos" className="btn sm">
              Ver todos
            </Link>
          </div>
          <ul className="stack" style={{ gap: 6, margin: 0, paddingLeft: 18 }}>
            {casos.slice(0, 5).map((c) => (
              <li key={c.id}>
                <b>{ROTULO_CASO[c.tipo]}:</b> {c.descricao}
              </li>
            ))}
          </ul>
        </section>
      )}
      {aberta && <SessaoModal id={aberta} onClose={() => setAberta(null)} />}
    </>
  )
}
