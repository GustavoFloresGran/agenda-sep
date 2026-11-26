import { useState } from 'react'
import { alterarDoc, reativarAluno, salvarAluno, salvarSupervisor } from '../actions'
import { nomeAb, nomePac, nomeSup } from '../lookup'
import { docsPendentes, faltasDoAluno, pacientesDoAluno } from '../rules'
import { useStore } from '../store'
import type { Aluno, Supervisor } from '../types'
import { Badge, Chips, Field, Modal, SlotGrid, toast } from '../ui'
import { fmtTelefone, slotLabel, soDigitos } from '../util'
import { DocsChecklist } from './Pacientes'

/** Formulário do aluno: usado pela Secretária e pelo próprio aluno (sem campos administrativos). */
export function AlunoForm({ inicial, onSalvo, proprio }: { inicial?: Aluno; onSalvo: () => void; proprio?: boolean }) {
  const s = useStore()
  const [a, setA] = useState<Partial<Aluno>>(
    inicial ?? { nome: '', email: '', telefone: '', periodo: 9, supervisorId: '', abordagemId: '', disponibilidade: [], demandasAtende: [], demandasNaoAtende: [] },
  )
  const [erro, setErro] = useState('')
  const set = <K extends keyof Aluno>(k: K, v: Aluno[K]) => setA((x) => ({ ...x, [k]: v }))
  const sup = s.supervisores.find((x) => x.id === a.supervisorId)
  const abordagensSup = s.abordagens.filter((x) => sup?.abordagens.includes(x.id))
  const cats = s.categorias.filter((c) => !c.triagem)

  function salvar() {
    if (!a.nome?.trim() || !a.email?.trim() || soDigitos(a.telefone ?? '').length < 10) return setErro('Preencha nome, e-mail institucional e telefone com DDD.')
    if (!a.supervisorId || !a.abordagemId) return setErro('Escolha o supervisor e a abordagem.')
    if (!a.disponibilidade?.length) return setErro('Marque pelo menos um horário disponível.')
    if (!inicial && s.alunos.some((x) => x.email.toLowerCase() === a.email!.toLowerCase())) return setErro('Já existe um aluno com este e-mail.')
    salvarAluno(a)
    toast('Cadastro salvo')
    onSalvo()
  }

  return (
    <div className="stack">
      <div className="grid2">
        <Field label="Nome completo">
          <input id="al-nome" type="text" value={a.nome} onChange={(e) => set('nome', e.target.value)} disabled={proprio} />
        </Field>
        <Field label="E-mail institucional" dica="É com ele que o aluno entra no sistema.">
          <input id="al-email" type="email" value={a.email} onChange={(e) => set('email', e.target.value)} disabled={proprio} />
        </Field>
        <Field label="Telefone">
          <input id="al-tel" type="tel" value={a.telefone} onChange={(e) => set('telefone', e.target.value)} />
        </Field>
        <Field label="Período">
          <select id="al-periodo" value={a.periodo} onChange={(e) => set('periodo', Number(e.target.value) as 9 | 10)} disabled={proprio}>
            <option value={9}>9º período</option>
            <option value={10}>10º período</option>
          </select>
        </Field>
        <Field label="Supervisor(a)">
          <select id="al-sup" value={a.supervisorId} onChange={(e) => setA((x) => ({ ...x, supervisorId: e.target.value, abordagemId: '' }))} disabled={proprio}>
            <option value="">Selecione</option>
            {s.supervisores
              .filter((x) => x.ativo)
              .map((x) => (
                <option key={x.id} value={x.id}>
                  {x.nome}
                </option>
              ))}
          </select>
        </Field>
        <Field label="Abordagem" dica="Só as abordagens do supervisor escolhido.">
          <select id="al-ab" value={a.abordagemId} onChange={(e) => set('abordagemId', e.target.value)} disabled={!sup}>
            <option value="">Selecione</option>
            {abordagensSup.map((x) => (
              <option key={x.id} value={x.id}>
                {x.nome}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <div>
        <h3>Disponibilidade para atender</h3>
        <p className="small muted">Horários em que pode atender no SEP toda semana.</p>
      </div>
      <SlotGrid valor={a.disponibilidade ?? []} onChange={(v) => set('disponibilidade', v)} idBase="al-disp" />
      <div className="stack" style={{ gap: 6 }}>
        <h3>Demandas que deseja atender</h3>
        <Chips
          opcoes={cats}
          valor={a.demandasAtende ?? []}
          onChange={(v) => setA((x) => ({ ...x, demandasAtende: v, demandasNaoAtende: (x.demandasNaoAtende ?? []).filter((d) => !v.includes(d)) }))}
        />
      </div>
      <div className="stack" style={{ gap: 6 }}>
        <h3>Demandas que não deseja atender</h3>
        <p className="small muted">Pacientes com essas demandas não aparecem como compatíveis.</p>
        <Chips
          neg
          opcoes={cats}
          valor={a.demandasNaoAtende ?? []}
          onChange={(v) => setA((x) => ({ ...x, demandasNaoAtende: v, demandasAtende: (x.demandasAtende ?? []).filter((d) => !v.includes(d)) }))}
        />
      </div>
      {erro && <p className="aviso crit small">{erro}</p>}
      <div className="row">
        <button className="btn primary" onClick={salvar}>
          Salvar
        </button>
      </div>
    </div>
  )
}

export function Alunos() {
  const s = useStore()
  const [edit, setEdit] = useState<Aluno | 'novo' | null>(null)
  const [docs, setDocs] = useState<string | null>(null)
  const alDocs = s.alunos.find((x) => x.id === docs)
  return (
    <>
      <div className="page-h">
        <div>
          <h1>Alunos estagiários</h1>
          <p className="sub">Cadastrar um aluno libera o acesso dele pelo e-mail institucional.</p>
        </div>
        <span className="spacer" />
        <button className="btn primary" onClick={() => setEdit('novo')}>
          Cadastrar aluno
        </button>
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Aluno</th>
              <th>Supervisor · abordagem</th>
              <th>Pacientes</th>
              <th>Faltas</th>
              <th>Documentos</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {s.alunos.map((a) => {
              const vs = pacientesDoAluno(s, a.id)
              const f = faltasDoAluno(s, a.id).length
              const pend = docsPendentes(a.docs).length
              return (
                <tr key={a.id}>
                  <td>
                    <b>{a.nome}</b> {a.status === 'desabilitado' && <Badge tom="crit">Desabilitado</Badge>}
                    <div className="small muted">
                      {a.periodo}º período · {a.email} · {fmtTelefone(a.telefone)}
                    </div>
                  </td>
                  <td className="small">
                    {nomeSup(s, a.supervisorId)}
                    <div className="muted">{nomeAb(s, a.abordagemId)}</div>
                  </td>
                  <td className="small">
                    <span className="num">
                      {vs.length}/{s.config.limitePacientesAluno}
                    </span>
                    {vs.map((v) => (
                      <div key={v.id} className="muted">
                        {nomePac(s, v.pacienteId)} · {slotLabel(v.slot)}
                      </div>
                    ))}
                  </td>
                  <td>{f ? <Badge tom={f >= 2 ? 'crit' : 'warn'}>{f}</Badge> : <span className="muted">0</span>}</td>
                  <td>
                    <button className="btn ghost sm" onClick={() => setDocs(a.id)}>
                      {pend ? <Badge tom="warn">{pend} pendente(s)</Badge> : <Badge tom="ok">Em dia</Badge>}
                    </button>
                  </td>
                  <td>
                    <div className="row" style={{ flexWrap: 'nowrap' }}>
                      <button className="btn sm" onClick={() => setEdit(a)}>
                        Editar
                      </button>
                      {a.status === 'desabilitado' && (
                        <button className="btn sm" onClick={() => (reativarAluno(a.id), toast('Aluno reativado'))}>
                          Reativar
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      {edit && (
        <Modal titulo={edit === 'novo' ? 'Cadastrar aluno' : `Editar ${edit.nome}`} onClose={() => setEdit(null)} wide>
          <AlunoForm inicial={edit === 'novo' ? undefined : edit} onSalvo={() => setEdit(null)} />
        </Modal>
      )}
      {alDocs && (
        <Modal titulo={`Documentos de ${alDocs.nome}`} onClose={() => setDocs(null)}>
          <DocsChecklist docs={alDocs.docs} onChange={(t, st) => alterarDoc('alunos', alDocs.id, t, st)} />
        </Modal>
      )}
    </>
  )
}

function SupervisorForm({ inicial, onSalvo }: { inicial?: Supervisor; onSalvo: () => void }) {
  const s = useStore()
  const [x, setX] = useState<Partial<Supervisor>>(inicial ?? { nome: '', email: '', telefone: '', crp: '', abordagens: [] })
  const [erro, setErro] = useState('')
  function salvar() {
    if (!x.nome?.trim() || !x.email?.trim() || !x.crp?.trim()) return setErro('Preencha nome, e-mail e CRP.')
    if (!x.abordagens?.length) return setErro('Marque pelo menos uma abordagem.')
    salvarSupervisor(x)
    toast('Supervisor salvo')
    onSalvo()
  }
  return (
    <div className="stack">
      <div className="grid2">
        <Field label="Nome completo">
          <input id="sv-nome" type="text" value={x.nome} onChange={(e) => setX({ ...x, nome: e.target.value })} />
        </Field>
        <Field label="E-mail">
          <input id="sv-email" type="email" value={x.email} onChange={(e) => setX({ ...x, email: e.target.value })} />
        </Field>
        <Field label="Telefone">
          <input id="sv-tel" type="tel" value={x.telefone} onChange={(e) => setX({ ...x, telefone: e.target.value })} />
        </Field>
        <Field label="CRP" dica="Ex.: 08/12345">
          <input id="sv-crp" type="text" value={x.crp} onChange={(e) => setX({ ...x, crp: e.target.value })} />
        </Field>
      </div>
      <div className="stack" style={{ gap: 6 }}>
        <h3>Abordagens que supervisiona</h3>
        <Chips opcoes={s.abordagens.filter((a) => a.ativa)} valor={x.abordagens ?? []} onChange={(v) => setX({ ...x, abordagens: v })} />
      </div>
      {erro && <p className="aviso crit small">{erro}</p>}
      <div className="row">
        <button className="btn primary" onClick={salvar}>
          Salvar
        </button>
      </div>
    </div>
  )
}

export function Supervisores() {
  const s = useStore()
  const [edit, setEdit] = useState<Supervisor | 'novo' | null>(null)
  const [docs, setDocs] = useState<string | null>(null)
  const svDocs = s.supervisores.find((x) => x.id === docs)
  return (
    <>
      <div className="page-h">
        <div>
          <h1>Supervisores</h1>
          <p className="sub">Professores psicólogos responsáveis pelos alunos. Eles não acessam o sistema; recebem avisos por e-mail.</p>
        </div>
        <span className="spacer" />
        <button className="btn primary" onClick={() => setEdit('novo')}>
          Cadastrar supervisor
        </button>
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Supervisor</th>
              <th>CRP</th>
              <th>Abordagens</th>
              <th>Alunos vinculados</th>
              <th>Documentos</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {s.supervisores.map((x) => {
              const al = s.alunos.filter((a) => a.supervisorId === x.id)
              const pend = docsPendentes(x.docs).length
              return (
                <tr key={x.id}>
                  <td>
                    <b>{x.nome}</b>
                    <div className="small muted">
                      {x.email} · {fmtTelefone(x.telefone)}
                    </div>
                  </td>
                  <td className="num">{x.crp}</td>
                  <td className="small">{x.abordagens.map((a) => nomeAb(s, a)).join(', ')}</td>
                  <td className="small">
                    {al.length === 0 ? (
                      <span className="muted">Nenhum</span>
                    ) : (
                      al.map((a) => (
                        <div key={a.id}>
                          {a.nome} <span className="muted">({pacientesDoAluno(s, a.id).length} pac.)</span>
                        </div>
                      ))
                    )}
                  </td>
                  <td>
                    <button className="btn ghost sm" onClick={() => setDocs(x.id)}>
                      {pend ? <Badge tom="warn">{pend} pendente(s)</Badge> : <Badge tom="ok">Em dia</Badge>}
                    </button>
                  </td>
                  <td>
                    <button className="btn sm" onClick={() => setEdit(x)}>
                      Editar
                    </button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      {edit && (
        <Modal titulo={edit === 'novo' ? 'Cadastrar supervisor' : `Editar ${edit.nome}`} onClose={() => setEdit(null)}>
          <SupervisorForm inicial={edit === 'novo' ? undefined : edit} onSalvo={() => setEdit(null)} />
        </Modal>
      )}
      {svDocs && (
        <Modal titulo={`Documentos de ${svDocs.nome}`} onClose={() => setDocs(null)}>
          <DocsChecklist docs={svDocs.docs} onChange={(t, st) => alterarDoc('supervisores', svDocs.id, t, st)} />
        </Modal>
      )}
    </>
  )
}
