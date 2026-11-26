import { useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { proporPar, transferirPaciente } from '../actions'
import { nomeAb, nomeCat, nomeSup } from '../lookup'
import { compatibilidade, filaOrdenada, pacientesDoAluno, salaLivre } from '../rules'
import { useStore } from '../store'
import type { Slot } from '../types'
import { Avatar, Badge, Modal, Score, SlotGrid, Urgencia, toast } from '../ui'
import { addDays, ehMenor, fmtData, hoje, proximaData, slotDia, slotLabel } from '../util'

export default function Compat() {
  const s = useStore()
  const nav = useNavigate()
  const [params, setParams] = useSearchParams()
  const modoTransf = params.get('modo') === 'transferir'
  const fila = filaOrdenada(s)
  const pacienteId = params.get('paciente') ?? fila[0]?.id ?? ''
  const p = s.pacientes.find((x) => x.id === pacienteId)
  const vAtual = s.vinculos.find((v) => v.pacienteId === pacienteId && (v.status === 'ativo' || v.status === 'aguardando'))
  const [escolha, setEscolha] = useState<string | null>(null)

  const lista = useMemo(() => {
    if (!p) return []
    return s.alunos
      .filter((a) => !modoTransf || a.id !== vAtual?.alunoId)
      .map((a) => ({ a, c: compatibilidade(s, p, a, { ignorarVinculo: modoTransf ? vAtual?.id : undefined }) }))
      .sort((x, y) => Number(y.c.ok) - Number(x.c.ok) || y.c.nota - x.c.nota)
  }, [s, p, modoTransf, vAtual])

  const candidatos = modoTransf
    ? s.pacientes.filter((x) => x.status === 'atendimento')
    : fila

  return (
    <>
      <div className="page-h">
        <div>
          <h1>{modoTransf ? 'Transferir paciente' : 'Compatibilidade'}</h1>
          <p className="sub">
            {modoTransf
              ? 'Escolha o novo estagiário. O paciente continua em atendimento e recebe aviso por WhatsApp.'
              : 'Escolha o paciente e veja os estagiários compatíveis. Confirme o par depois do aval do supervisor.'}
          </p>
        </div>
      </div>

      <div className="row">
        <label className="field" style={{ minWidth: 260, flex: 1, maxWidth: 480 }}>
          <span>Paciente</span>
          <select id="compat-paciente" value={pacienteId} onChange={(e) => setParams({ paciente: e.target.value, ...(modoTransf ? { modo: 'transferir' } : {}) })}>
            {p && !candidatos.includes(p) && <option value={p.id}>{p.nome}</option>}
            {candidatos.map((x, i) => (
              <option key={x.id} value={x.id}>
                {modoTransf ? '' : `${i + 1}. `}
                {x.nome}
              </option>
            ))}
          </select>
        </label>
      </div>

      {!p ? (
        <p className="vazio card">Nenhum paciente na fila.</p>
      ) : (
        <>
          <section className="card">
            <div className="row" style={{ alignItems: 'flex-start' }}>
              <Avatar nome={p.nome} foto={p.foto} lg />
              <div className="stack" style={{ gap: 6, flex: 1, minWidth: 220 }}>
                <div className="row">
                  <h2>{p.nome}</h2>
                  <Urgencia u={p.urgencia} />
                  {ehMenor(p.nascimento) && <Badge tom="info">Menor de idade: sala infantil</Badge>}
                </div>
                <p className="small">
                  <b>Abordagem sugerida:</b> {nomeAb(s, p.abordagemId)} {p.abordagemManual && <span className="muted">(definida pela Secretária)</span>}
                </p>
                <p className="small">
                  <b>Motivos:</b> {p.categorias.map((c) => nomeCat(s, c)).join('; ')}
                </p>
                {p.motivo && <p className="small muted">“{p.motivo}”</p>}
              </div>
              <div style={{ minWidth: 280, flex: 1, maxWidth: 360 }}>
                <span className="eyebrow">Disponibilidade do paciente</span>
                <SlotGrid valor={p.disponibilidade} somenteLeitura idBase="cp" />
              </div>
            </div>
          </section>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Nota</th>
                  <th>Estagiário(a)</th>
                  <th>Abordagem</th>
                  <th>Pacientes</th>
                  <th>Horários em comum</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {lista.map(({ a, c }) => (
                  <tr key={a.id} style={{ opacity: c.ok ? 1 : 0.55 }}>
                    <td>{c.ok ? <Score v={c.nota} /> : <Badge>fora</Badge>}</td>
                    <td>
                      <b>{a.nome}</b>
                      <div className="small muted">
                        {a.periodo}º período · {nomeSup(s, a.supervisorId)}
                      </div>
                    </td>
                    <td>{nomeAb(s, a.abordagemId)}</td>
                    <td className="num">
                      {pacientesDoAluno(s, a.id).length}/{s.config.limitePacientesAluno}
                    </td>
                    <td className="small">
                      {c.ok ? (
                        <>
                          {c.horarios.map(slotLabel).join(' · ')}
                          <div className="muted num">
                            abordagem +{c.partes.abordagem} · demandas +{c.partes.demandas} · horários +{c.partes.horarios}
                          </div>
                        </>
                      ) : (
                        <span className="muted">{c.motivo}</span>
                      )}
                    </td>
                    <td>
                      {c.ok && (
                        <button className="btn primary sm" onClick={() => setEscolha(a.id)}>
                          {modoTransf ? 'Transferir' : 'Escolher'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {p && escolha && (
        <ConfirmarPar
          pacienteId={p.id}
          alunoId={escolha}
          horarios={lista.find((x) => x.a.id === escolha)!.c.horarios}
          transferir={modoTransf}
          ignorar={modoTransf ? vAtual?.id : undefined}
          onClose={() => setEscolha(null)}
          onDone={() => nav(modoTransf ? `/admin/pacientes/${p.id}` : '/admin')}
        />
      )}
    </>
  )
}

function ConfirmarPar({ pacienteId, alunoId, horarios, transferir, ignorar, onClose, onDone }: { pacienteId: string; alunoId: string; horarios: Slot[]; transferir: boolean; ignorar?: string; onClose: () => void; onDone: () => void }) {
  const s = useStore()
  const p = s.pacientes.find((x) => x.id === pacienteId)!
  const a = s.alunos.find((x) => x.id === alunoId)!
  const [sl, setSl] = useState(horarios[0])
  const menor = ehMenor(p.nascimento)
  const salaSug = salaLivre(s, sl, menor, ignorar)
  const [salaId, setSalaId] = useState(salaSug?.id ?? '')
  const data = proximaData(slotDia(sl), addDays(hoje(), transferir ? 1 : 2))
  const [primeira, setPrimeira] = useState(data)
  const [aval, setAval] = useState(false)

  const ocupadas = new Set(s.vinculos.filter((v) => (v.status === 'ativo' || v.status === 'aguardando') && v.slot === sl && v.id !== ignorar).map((v) => v.salaId))

  function confirmar() {
    if (transferir) transferirPaciente(p.id, a.id, sl, salaId, primeira)
    else proporPar(p.id, a.id, sl, salaId, primeira)
    toast(transferir ? 'Paciente transferido. Mensagens prontas em Mensagens.' : 'Proposta criada. WhatsApp para o paciente pronto em Mensagens.')
    onDone()
  }
  return (
    <Modal titulo={`${p.nome} com ${a.nome}`} onClose={onClose}>
      <label className="field">
        <span>Horário semanal</span>
        <select
          id="par-horario"
          value={sl}
          onChange={(e) => {
            const v = e.target.value
            setSl(v)
            setSalaId(salaLivre(s, v, menor, ignorar)?.id ?? '')
            setPrimeira(proximaData(slotDia(v), addDays(hoje(), transferir ? 1 : 2)))
          }}
        >
          {horarios.map((h) => (
            <option key={h} value={h}>
              {slotLabel(h)}
            </option>
          ))}
        </select>
      </label>
      <div className="grid2">
        <label className="field">
          <span>Sala</span>
          <select id="par-sala" value={salaId} onChange={(e) => setSalaId(e.target.value)}>
            {s.salas.map((x) => (
              <option key={x.id} value={x.id} disabled={ocupadas.has(x.id)}>
                {x.nome}
                {ocupadas.has(x.id) ? ' (ocupada)' : ''}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Primeira sessão</span>
          <input
            id="par-data"
            type="date"
            value={primeira}
            onChange={(e) => {
              const v = e.target.value
              if (v) setPrimeira(proximaData(slotDia(sl), v))
            }}
          />
          <small>Sempre cai no dia da semana do horário: {fmtData(primeira)}</small>
        </label>
      </div>
      <label className="check">
        <input id="par-aval" type="checkbox" checked={aval} onChange={(e) => setAval(e.target.checked)} />
        O supervisor ({nomeSup(s, a.supervisorId)}) deu o aval para este caso.
      </label>
      {!transferir && <p className="small muted">O paciente recebe WhatsApp pedindo confirmação em até {s.config.horasResposta}h. Quando ele confirmar, o aluno recebe e-mail e as sessões semanais entram na agenda.</p>}
      <div className="row">
        <button className="btn primary" disabled={!aval || !salaId} onClick={confirmar}>
          {transferir ? 'Confirmar transferência' : 'Confirmar par e avisar paciente'}
        </button>
        <button className="btn" onClick={onClose}>
          Cancelar
        </button>
      </div>
    </Modal>
  )
}
