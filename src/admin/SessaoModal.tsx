import { useState } from 'react'
import { Link } from 'react-router-dom'
import { cancelarSessao, confirmarSessao, registrarSessao } from '../actions'
import { detalheSessao, nomeSala, nomeSup } from '../lookup'
import { contagemFaltas } from '../rules'
import { useStore } from '../store'
import { Modal, StatusSessao, toast } from '../ui'
import { fmtData } from '../util'

type Acao = null | 'falta_paciente' | 'falta_aluno' | 'cancelar'

export default function SessaoModal({ id, onClose }: { id: string; onClose: () => void }) {
  const s = useStore()
  const x = s.sessoes.find((y) => y.id === id)
  const [acao, setAcao] = useState<Acao>(null)
  const [just, setJust] = useState(false)
  const [antecedencia, setAntecedencia] = useState(true)
  const [obs, setObs] = useState('')
  if (!x) return null
  const { v, p, a } = detalheSessao(s, x)
  const faltas = contagemFaltas(s, p.id)
  const aberta = x.status === 'agendada' || x.status === 'confirmada'

  function aplicar() {
    if (acao === 'cancelar') cancelarSessao(x!.id, antecedencia, just, obs)
    else if (acao) registrarSessao(x!.id, acao, { justificada: just, obs })
    toast('Sessão atualizada')
    setAcao(null)
    onClose()
  }

  return (
    <Modal titulo={`Sessão ${x.numero} · ${p.nome}`} onClose={onClose}>
      <dl className="kv">
        <dt>Data</dt>
        <dd className="num">
          {fmtData(x.data)}, {x.hora}h às {x.hora}h50
        </dd>
        <dt>Sala</dt>
        <dd>{nomeSala(s, x.salaId)}</dd>
        <dt>Estagiário(a)</dt>
        <dd>{a.nome}</dd>
        <dt>Supervisor(a)</dt>
        <dd>{nomeSup(s, v.supervisorId)}</dd>
        <dt>Situação</dt>
        <dd>
          <StatusSessao x={x} /> {x.lembreteEnviado && x.status === 'agendada' ? <span className="small muted">lembrete enviado</span> : null}
        </dd>
        <dt>Faltas do paciente</dt>
        <dd className="num">
          {faltas.seguidas} seguida(s) · {faltas.noSemestre} no semestre (limite: 2 seguidas ou 3 no semestre)
        </dd>
        {x.obs && (
          <>
            <dt>Observação</dt>
            <dd>{x.obs}</dd>
          </>
        )}
      </dl>

      {!acao && (
        <div className="row">
          {x.status === 'agendada' && (
            <button className="btn" onClick={() => (confirmarSessao(x.id), toast('Presença confirmada pelo paciente'))}>
              Paciente confirmou
            </button>
          )}
          <button className="btn primary" onClick={() => (registrarSessao(x.id, 'realizada'), toast('Presença registrada'), onClose())}>
            Registrar presença
          </button>
          <button className="btn danger" onClick={() => (setAcao('falta_paciente'), setJust(false))}>
            Falta do paciente
          </button>
          <button className="btn danger" onClick={() => (setAcao('falta_aluno'), setJust(false))}>
            Falta do aluno
          </button>
          {aberta && (
            <button className="btn" onClick={() => setAcao('cancelar')}>
              Paciente cancelou
            </button>
          )}
          <span className="spacer" />
          <Link className="btn ghost" to={`/admin/pacientes/${p.id}`} onClick={onClose}>
            Abrir cadastro
          </Link>
        </div>
      )}

      {acao && (
        <div className="card stack" style={{ background: 'var(--surface-2)' }}>
          <h3>{acao === 'falta_paciente' ? 'Registrar falta do paciente' : acao === 'falta_aluno' ? 'Registrar falta do aluno' : 'Cancelamento pelo paciente'}</h3>
          {acao === 'cancelar' && (
            <label className="check">
              <input id="antecedencia" type="checkbox" checked={antecedencia} onChange={(e) => setAntecedencia(e.target.checked)} />
              Avisou com pelo menos 24h de antecedência
            </label>
          )}
          {(acao !== 'cancelar' || !antecedencia) && (
            <label className="check">
              <input id="justificada" type="checkbox" checked={just} onChange={(e) => setJust(e.target.checked)} />
              {acao === 'falta_aluno'
                ? 'Justificada (emergência, doença infectocontagiosa ou luto)'
                : 'Justificada com atestado médico ou declaração (anexar à pasta)'}
            </label>
          )}
          <label className="field">
            <span>Observação</span>
            <input id="obs" type="text" value={obs} onChange={(e) => setObs(e.target.value)} />
          </label>
          {acao === 'cancelar' && !antecedencia && !just && <p className="aviso warn small">Cancelamento com menos de 24h e sem documento conta como falta não justificada.</p>}
          {acao === 'falta_aluno' && !just && (
            <p className="aviso warn small">O RT e o supervisor recebem e-mail. Na 2ª falta não justificada, o cadastro do aluno é desabilitado.</p>
          )}
          <div className="row">
            <button className="btn primary" onClick={aplicar}>
              Salvar
            </button>
            <button className="btn" onClick={() => setAcao(null)}>
              Voltar
            </button>
          </div>
        </div>
      )}
    </Modal>
  )
}
