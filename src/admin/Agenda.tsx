import { useMemo, useState } from 'react'
import { detalheSessao, nomeSala } from '../lookup'
import { useStore } from '../store'
import { DIAS_CURTOS, HORAS, addDays, fmtDataCurta, hoje, inicioSemana, primeiroNome } from '../util'
import SessaoModal from './SessaoModal'

export default function Agenda() {
  const s = useStore()
  const [semana, setSemana] = useState(inicioSemana(hoje()))
  const [aluno, setAluno] = useState('')
  const [sala, setSala] = useState('')
  const [aberta, setAberta] = useState<string | null>(null)
  const dias = [0, 1, 2, 3, 4].map((i) => addDays(semana, i))

  const sessoes = useMemo(
    () =>
      s.sessoes.filter((x) => {
        if (x.data < dias[0] || x.data > dias[4]) return false
        const { v } = detalheSessao(s, x)
        return (!aluno || v.alunoId === aluno) && (!sala || x.salaId === sala)
      }),
    [s, semana, aluno, sala], // eslint-disable-line react-hooks/exhaustive-deps
  )

  return (
    <>
      <div className="page-h">
        <div>
          <h1>Agenda</h1>
          <p className="sub num">
            Semana de {fmtDataCurta(dias[0])} a {fmtDataCurta(dias[4])}
          </p>
        </div>
        <span className="spacer" />
        <div className="row">
          <button className="btn" onClick={() => setSemana(addDays(semana, -7))}>
            ← Anterior
          </button>
          <button className="btn" onClick={() => setSemana(inicioSemana(hoje()))}>
            Esta semana
          </button>
          <button className="btn" onClick={() => setSemana(addDays(semana, 7))}>
            Próxima →
          </button>
        </div>
      </div>
      <div className="row">
        <select id="filtro-aluno" value={aluno} onChange={(e) => setAluno(e.target.value)} style={{ width: 'auto' }}>
          <option value="">Todos os estagiários</option>
          {s.alunos.map((a) => (
            <option key={a.id} value={a.id}>
              {a.nome}
            </option>
          ))}
        </select>
        <select id="filtro-sala" value={sala} onChange={(e) => setSala(e.target.value)} style={{ width: 'auto' }}>
          <option value="">Todas as salas</option>
          {s.salas.map((a) => (
            <option key={a.id} value={a.id}>
              {a.nome}
            </option>
          ))}
        </select>
        <span className="small muted">Clique numa sessão para registrar presença, falta ou cancelamento.</span>
      </div>
      <div className="table-wrap" style={{ padding: 10 }}>
        <div className="week">
          <span />
          {dias.map((d, i) => (
            <div key={d} className="hd" style={{ fontWeight: d === hoje() ? 700 : 600, color: d === hoje() ? 'var(--accent)' : 'var(--muted)', textAlign: 'center', fontSize: '0.82rem' }}>
              {DIAS_CURTOS[i + 1]} {fmtDataCurta(d)}
            </div>
          ))}
          {HORAS.map((h) => (
            <Linha key={h} h={h} dias={dias} sessoes={sessoes} abrir={setAberta} />
          ))}
        </div>
      </div>
      <p className="small muted">Borda verde: confirmada · azul: agendada · vermelha: falta · riscada: cancelada.</p>
      {aberta && <SessaoModal id={aberta} onClose={() => setAberta(null)} />}
    </>
  )

  function Linha({ h, dias, sessoes, abrir }: { h: number; dias: string[]; sessoes: typeof s.sessoes; abrir: (id: string) => void }) {
    return (
      <>
        <span className="hr num" style={{ fontSize: '0.82rem', color: 'var(--muted)', paddingTop: 6 }}>
          {h}h
        </span>
        {dias.map((d) => (
          <div key={d} className="cell">
            {sessoes
              .filter((x) => x.data === d && x.hora === h)
              .map((x) => {
                const { p, a } = detalheSessao(s, x)
                return (
                  <button key={x.id} className={`sess ${x.status}`} onClick={() => abrir(x.id)}>
                    <b>{primeiroNome(p.nome)}</b> · {primeiroNome(a.nome)}
                    <br />
                    <span className="muted">{nomeSala(s, x.salaId)}</span>
                  </button>
                )
              })}
          </div>
        ))}
      </>
    )
  }
}
