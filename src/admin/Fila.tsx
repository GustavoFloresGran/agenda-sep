import { Link, useNavigate } from 'react-router-dom'
import { nomeAb, nomeCat } from '../lookup'
import { filaOrdenada } from '../rules'
import { useStore } from '../store'
import { Avatar, Badge, Urgencia } from '../ui'
import { fmtData, idade, slotCurto } from '../util'

export default function Fila() {
  const s = useStore()
  const nav = useNavigate()
  const fila = filaOrdenada(s)
  const triagem = new Set(s.casos.filter((c) => c.status === 'aberto' && c.tipo === 'triagem').map((c) => c.pacienteId))
  return (
    <>
      <div className="page-h">
        <div>
          <h1>Fila de espera</h1>
          <p className="sub">Ordem: urgência, depois data de entrada. {fila.length} paciente(s).</p>
        </div>
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>#</th>
              <th>Paciente</th>
              <th>Motivos</th>
              <th>Abordagem sugerida</th>
              <th>Horários</th>
              <th>Na fila desde</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {fila.length === 0 && (
              <tr>
                <td colSpan={7} className="vazio">
                  Ninguém na fila. Novas inscrições da página pública aparecem aqui.
                </td>
              </tr>
            )}
            {fila.map((p, i) => (
              <tr key={p.id} className="clicavel" onClick={() => nav(`/admin/pacientes/${p.id}`)}>
                <td className="num">{i + 1}</td>
                <td>
                  <div className="row" style={{ flexWrap: 'nowrap' }}>
                    <Avatar nome={p.nome} foto={p.foto} />
                    <div>
                      <b>{p.nome}</b>
                      <div className="small muted num">{idade(p.nascimento)} anos{p.responsavel ? ' · menor' : ''}</div>
                      <div className="row" style={{ gap: 4, marginTop: 4 }}>
                        <Urgencia u={p.urgencia} />
                        {triagem.has(p.id) && <Badge tom="crit">Triagem pendente</Badge>}
                      </div>
                    </div>
                  </div>
                </td>
                <td className="small">{p.categorias.map((c) => nomeCat(s, c)).join('; ')}</td>
                <td>{nomeAb(s, p.abordagemId)}</td>
                <td className="small num">{p.disponibilidade.slice().sort().map(slotCurto).join(', ')}</td>
                <td className="num">{fmtData(p.entradaFila)}</td>
                <td onClick={(e) => e.stopPropagation()}>
                  <Link className="btn primary sm" to={`/admin/compatibilidade?paciente=${p.id}`}>
                    Ver compatíveis
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}
