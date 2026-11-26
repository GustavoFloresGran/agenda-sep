import { useState } from 'react'
import { Link } from 'react-router-dom'
import { encerrarPaciente, reativarAluno, reativarPaciente, resolverCaso } from '../actions'
import { nomeAluno, nomePac } from '../lookup'
import { ROTULO_CASO } from '../rules'
import { useStore } from '../store'
import type { Caso } from '../types'
import { Badge, toast } from '../ui'
import { fmtDataHora } from '../util'

const TOM: Record<Caso['tipo'], 'crit' | 'warn' | 'info'> = {
  triagem: 'crit',
  faltas_paciente: 'warn',
  falta_aluno: 'warn',
  aluno_desabilitado: 'crit',
  transferencia: 'warn',
  sem_resposta: 'info',
}

export default function Casos() {
  const s = useStore()
  const [aba, setAba] = useState<'aberto' | 'resolvido'>('aberto')
  const lista = s.casos.filter((c) => c.status === aba)
  return (
    <>
      <div className="page-h">
        <div>
          <h1>Casos</h1>
          <p className="sub">Situações que pedem uma decisão da Secretária. Cada decisão fica registrada.</p>
        </div>
      </div>
      <div className="tabs" role="tablist">
        <button role="tab" aria-selected={aba === 'aberto'} onClick={() => setAba('aberto')}>
          Abertos ({s.casos.filter((c) => c.status === 'aberto').length})
        </button>
        <button role="tab" aria-selected={aba === 'resolvido'} onClick={() => setAba('resolvido')}>
          Resolvidos
        </button>
      </div>
      {lista.length === 0 && <p className="vazio card">{aba === 'aberto' ? 'Nenhum caso aberto.' : 'Nenhum caso resolvido ainda.'}</p>}
      <div className="stack" style={{ gap: 10 }}>
        {lista.map((c) => (
          <CasoCard key={c.id} c={c} />
        ))}
      </div>
    </>
  )
}

function CasoCard({ c }: { c: Caso }) {
  const s = useStore()
  const [nota, setNota] = useState('')
  const p = c.pacienteId ? s.pacientes.find((x) => x.id === c.pacienteId) : undefined
  const a = c.alunoId ? s.alunos.find((x) => x.id === c.alunoId) : undefined
  const fechar = (d: string) => (resolverCaso(c.id, nota ? `${d}. ${nota}` : d), toast('Caso resolvido'))

  return (
    <article className="card stack" style={{ gap: 10 }}>
      <div className="row">
        <Badge tom={TOM[c.tipo]}>{ROTULO_CASO[c.tipo]}</Badge>
        <span className="small muted num">aberto em {fmtDataHora(c.abertoEm)}</span>
        <span className="spacer" />
        {p && (
          <Link className="btn ghost sm" to={`/admin/pacientes/${p.id}`}>
            {nomePac(s, p.id)}
          </Link>
        )}
        {a && <span className="small muted">Aluno: {nomeAluno(s, a.id)}</span>}
      </div>
      <p>{c.descricao}</p>
      {c.status === 'resolvido' ? (
        <p className="small">
          <b>Decisão:</b> {c.decisao} <span className="muted num">({fmtDataHora(c.resolvidoEm)})</span>
        </p>
      ) : (
        <>
          <input id={`nota-${c.id}`} type="text" placeholder="Observação da decisão (opcional)" value={nota} onChange={(e) => setNota(e.target.value)} />
          <div className="row">
            {c.tipo === 'faltas_paciente' && p && (
              <>
                <button className="btn primary sm" onClick={() => (reativarPaciente(p.id, c.id), toast('Paciente voltou ao fim da fila'))}>
                  Reativar (fim da fila)
                </button>
                <button className="btn danger sm" onClick={() => (encerrarPaciente(p.id, 'Desligado por faltas', c.id), toast('Cadastro encerrado'))}>
                  Encerrar cadastro
                </button>
              </>
            )}
            {c.tipo === 'transferencia' && p && (
              <Link className="btn primary sm" to={`/admin/compatibilidade?paciente=${p.id}&modo=transferir`}>
                Escolher novo estagiário
              </Link>
            )}
            {c.tipo === 'aluno_desabilitado' && a && (
              <>
                {a.status === 'desabilitado' && (
                  <button className="btn sm" onClick={() => (reativarAluno(a.id), fechar('Aluno reativado'))}>
                    Reativar aluno
                  </button>
                )}
                <button className="btn primary sm" onClick={() => fechar('Reunião com Coordenação, RT e supervisor agendada')}>
                  Reunião agendada
                </button>
              </>
            )}
            {c.tipo === 'falta_aluno' && (
              <button className="btn primary sm" onClick={() => fechar('Notificação feita e reposição marcada')}>
                Notificação feita e reposição marcada
              </button>
            )}
            {c.tipo === 'triagem' && p && (
              <>
                <button className="btn primary sm" onClick={() => fechar('Avaliado: segue na fila com prioridade')}>
                  Segue na fila com prioridade
                </button>
                <button className="btn sm" onClick={() => (encerrarPaciente(p.id, `Encaminhado para a rede (${nota || 'CAPS/UBS'})`, c.id), toast('Encaminhamento registrado'))}>
                  Encaminhado para a rede
                </button>
              </>
            )}
            {c.tipo === 'sem_resposta' && (
              <button className="btn primary sm" onClick={() => fechar('Ciente')}>
                Ciente
              </button>
            )}
            <span className="spacer" />
            <button className="btn ghost sm" onClick={() => fechar('Resolvido')}>
              Marcar como resolvido
            </button>
          </div>
        </>
      )}
    </article>
  )
}
