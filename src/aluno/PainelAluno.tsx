import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { AlunoForm } from '../admin/Equipe'
import { nomeAb, nomeSala, nomeSup } from '../lookup'
import { contagemFaltas, faltasDoAluno, pacientesDoAluno } from '../rules'
import { noServidor, temSessaoPorCodigo } from '../backend'
import { entrar, sairDaSessao, useStore, useUsuario } from '../store'
import { Avatar, Badge, LogoGran, StatusPaciente, StatusSessao } from '../ui'
import { fmtData, hoje, idade, slotLabel } from '../util'

export default function PainelAluno() {
  const u = useUsuario()
  const s = useStore()
  const nav = useNavigate()
  const [aba, setAba] = useState<'pacientes' | 'cadastro'>('pacientes')
  const a = s.alunos.find((x) => x.id === u?.alunoId)
  if (!u || u.papel !== 'aluno' || !a) return <Navigate to="/" replace />

  const vinculos = s.vinculos.filter((v) => v.alunoId === a.id).sort((x, y) => (y.inicio ?? y.propostoEm).localeCompare(x.inicio ?? x.propostoEm))
  const abertos = pacientesDoAluno(s, a.id)
  const faltas = faltasDoAluno(s, a.id).length
  const h = hoje()

  return (
    <div className="public">
      <div className="public-inner" style={{ maxWidth: 960 }}>
        <header className="row">
          <LogoGran />
          <div style={{ paddingLeft: 14, borderLeft: '2px solid var(--brand-2)' }}>
            <h1>Olá, {a.nome.split(' ')[0]}</h1>
            <p className="muted small">
              {a.periodo}º período · {nomeAb(s, a.abordagemId)} · supervisão de {nomeSup(s, a.supervisorId)}
            </p>
          </div>
          <span className="spacer" />
          {!noServidor && (
            <button className="btn" onClick={() => (entrar(null), nav('/'))}>
              Sair
            </button>
          )}
          {noServidor && temSessaoPorCodigo() && (
            <button className="btn" onClick={() => sairDaSessao()}>
              Sair
            </button>
          )}
        </header>
        <div className="demo-bar">
          {noServidor ? <b>Painel do estagiário (prova de conceito)</b> : <><b>Versão de testes</b> com dados fictícios.</>}
        </div>
        {a.status === 'desabilitado' && <p className="aviso crit">Seu cadastro está desabilitado até segunda ordem. Procure o RT e seu supervisor.</p>}
        {faltas === 1 && a.status === 'ativo' && <p className="aviso warn">Você tem 1 falta registrada. A próxima falta não justificada desabilita o cadastro.</p>}

        <div className="stats">
          <div className="stat">
            <div className="v">
              {abertos.length}/{s.config.limitePacientesAluno}
            </div>
            <div className="muted">pacientes</div>
          </div>
          <div className="stat">
            <div className="v">{a.disponibilidade.length}</div>
            <div className="muted">horários disponíveis</div>
          </div>
          <div className={`stat ${faltas ? 'alerta' : ''}`}>
            <div className="v">{faltas}</div>
            <div className="muted">faltas suas</div>
          </div>
        </div>

        <div className="tabs" role="tablist">
          <button role="tab" aria-selected={aba === 'pacientes'} onClick={() => setAba('pacientes')}>
            Meus pacientes
          </button>
          <button role="tab" aria-selected={aba === 'cadastro'} onClick={() => setAba('cadastro')}>
            Disponibilidade e demandas
          </button>
        </div>

        {aba === 'pacientes' && (
          <div className="stack">
            {vinculos.length === 0 && <p className="vazio card">Você ainda não tem pacientes. Quando a Secretária confirmar um caso, ele aparece aqui e você recebe um e-mail.</p>}
            {vinculos.map((v) => {
              const p = s.pacientes.find((x) => x.id === v.pacienteId)!
              const sess = s.sessoes.filter((x) => x.vinculoId === v.id).sort((x, y) => x.data.localeCompare(y.data))
              const prox = sess.filter((x) => x.data >= h && (x.status === 'agendada' || x.status === 'confirmada')).slice(0, 3)
              const ult = sess.filter((x) => x.data < h).slice(-4).reverse()
              const f = contagemFaltas(s, p.id)
              return (
                <section key={v.id} className="card stack" style={{ gap: 10, opacity: v.status === 'encerrado' || v.status === 'recusado' ? 0.7 : 1 }}>
                  <div className="row">
                    <Avatar nome={p.nome} foto={p.foto} />
                    <div>
                      <h2>{p.nome}</h2>
                      <p className="small muted num">
                        {idade(p.nascimento)} anos · {slotLabel(v.slot)} · {nomeSala(s, v.salaId)}
                      </p>
                    </div>
                    <span className="spacer" />
                    {v.status === 'aguardando' ? <Badge tom="warn">Aguardando confirmação do paciente</Badge> : v.status === 'ativo' ? <StatusPaciente s={p.status} /> : <Badge>Encerrado: {v.motivoFim}</Badge>}
                  </div>
                  {v.status === 'ativo' && (
                    <>
                      <p className="small num">
                        Faltas do paciente: {f.seguidas} seguida(s), {f.noSemestre} no semestre. {p.responsavel ? `Responsável: ${p.responsavel}.` : ''}
                      </p>
                      <div className="grid2">
                        <div>
                          <span className="eyebrow">Próximas sessões</span>
                          {prox.map((x) => (
                            <div key={x.id} className="row small num" style={{ marginTop: 4 }}>
                              {fmtData(x.data)} {x.hora}h <StatusSessao x={x} />
                            </div>
                          ))}
                        </div>
                        <div>
                          <span className="eyebrow">Últimas sessões</span>
                          {ult.length === 0 && <p className="small muted">Ainda não houve sessões.</p>}
                          {ult.map((x) => (
                            <div key={x.id} className="row small num" style={{ marginTop: 4 }}>
                              {fmtData(x.data)} <StatusSessao x={x} />
                            </div>
                          ))}
                        </div>
                      </div>
                    </>
                  )}
                </section>
              )
            })}
          </div>
        )}

        {aba === 'cadastro' && (
          <section className="card">
            <AlunoForm inicial={a} proprio onSalvo={() => setAba('pacientes')} />
          </section>
        )}
      </div>
    </div>
  )
}
