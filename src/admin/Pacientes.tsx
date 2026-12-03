import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { alterarDoc, encerrarPaciente, reativarPaciente, registrarVisualizacao, salvarPaciente } from '../actions'
import { nomeAb, nomeAluno, nomeCat, nomeSala, nomeSup } from '../lookup'
import { contagemFaltas, docsPendentes } from '../rules'
import { excluirDadosPaciente, useStore } from '../store'
import type { DocItem, Paciente, StatusPaciente as SP } from '../types'
import { Avatar, Badge, Modal, SlotGrid, StatusPaciente, StatusSessao, Urgencia, toast } from '../ui'
import { fmtData, fmtDataHora, fmtTelefone, idade, slotLabel } from '../util'
import SessaoModal from './SessaoModal'

export function Pacientes() {
  const s = useStore()
  const nav = useNavigate()
  const [q, setQ] = useState('')
  const [st, setSt] = useState<'' | SP>('')
  const lista = useMemo(
    () =>
      s.pacientes
        .filter((p) => (!st || p.status === st) && p.nome.toLowerCase().includes(q.toLowerCase()))
        .sort((a, b) => a.nome.localeCompare(b.nome)),
    [s, q, st],
  )
  return (
    <>
      <div className="page-h">
        <div>
          <h1>Pacientes</h1>
          <p className="sub">{s.pacientes.length} cadastro(s). Novos pacientes entram pela página pública de inscrição.</p>
        </div>
        <span className="spacer" />
        <Link className="btn" to="/agendar">
          Abrir página de inscrição
        </Link>
      </div>
      <div className="row">
        <input id="busca-paciente" type="text" placeholder="Buscar por nome" value={q} onChange={(e) => setQ(e.target.value)} style={{ maxWidth: 280 }} />
        <select id="filtro-status" value={st} onChange={(e) => setSt(e.target.value as SP)} style={{ width: 'auto' }}>
          <option value="">Todas as situações</option>
          <option value="fila">Na fila</option>
          <option value="aguardando">Aguardando confirmação</option>
          <option value="atendimento">Em atendimento</option>
          <option value="desabilitado">Desabilitado por faltas</option>
          <option value="encerrado">Encerrado</option>
        </select>
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Paciente</th>
              <th>Situação</th>
              <th>Estagiário(a)</th>
              <th>Documentos pendentes</th>
            </tr>
          </thead>
          <tbody>
            {lista.map((p) => {
              const v = s.vinculos.find((x) => x.pacienteId === p.id && (x.status === 'ativo' || x.status === 'aguardando'))
              const pend = docsPendentes(p.docs).length
              return (
                <tr key={p.id} className="clicavel" onClick={() => nav(`/admin/pacientes/${p.id}`)}>
                  <td>
                    <div className="row" style={{ flexWrap: 'nowrap' }}>
                      <Avatar nome={p.nome} foto={p.foto} />
                      <div>
                        <b>{p.nome}</b>
                        <div className="small muted num">
                          {idade(p.nascimento)} anos · {fmtTelefone(p.telefone)}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td>
                    <StatusPaciente s={p.status} />
                  </td>
                  <td>{v ? nomeAluno(s, v.alunoId) : <span className="muted">—</span>}</td>
                  <td>{pend ? <Badge tom="warn">{pend} pendente(s)</Badge> : <Badge tom="ok">Em dia</Badge>}</td>
                </tr>
              )
            })}
            {lista.length === 0 && (
              <tr>
                <td colSpan={4} className="vazio">
                  Nenhum paciente encontrado.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  )
}

export function DocsChecklist({ docs, onChange }: { docs: DocItem[]; onChange: (tipo: string, st: DocItem['status']) => void }) {
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Documento</th>
            <th>Situação</th>
            <th>Registrado por</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {docs.map((d) => (
            <tr key={d.tipo}>
              <td>{d.tipo}</td>
              <td>{d.status === 'entregue' ? <Badge tom="ok">Entregue</Badge> : d.status === 'pendente' ? <Badge tom="warn">Pendente</Badge> : <Badge>Não se aplica</Badge>}</td>
              <td className="small muted">{d.por ? `${d.por} · ${fmtDataHora(d.em)}` : '—'}</td>
              <td>
                <select id={`doc-${d.tipo}`} value={d.status} onChange={(e) => onChange(d.tipo, e.target.value as DocItem['status'])} style={{ width: 'auto' }} aria-label={`Situação de ${d.tipo}`}>
                  <option value="pendente">Pendente</option>
                  <option value="entregue">Entregue</option>
                  <option value="na">Não se aplica</option>
                </select>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function PacienteDetalhe() {
  const { id } = useParams()
  const s = useStore()
  const [aba, setAba] = useState<'cadastro' | 'docs' | 'sessoes'>('cadastro')
  const [sessao, setSessao] = useState<string | null>(null)
  const [encerrar, setEncerrar] = useState(false)
  const [editar, setEditar] = useState(false)
  const [excluir, setExcluir] = useState(false)
  useEffect(() => {
    if (id && s.pacientes.some((p) => p.id === id)) registrarVisualizacao(id)
  }, [id]) // eslint-disable-line react-hooks/exhaustive-deps
  const p = s.pacientes.find((x) => x.id === id)
  if (!p) return <p className="vazio card">Paciente não encontrado.</p>
  const vinculos = s.vinculos.filter((v) => v.pacienteId === p.id)
  const vAtual = vinculos.find((v) => v.status === 'ativo' || v.status === 'aguardando')
  const sessoes = s.sessoes.filter((x) => vinculos.some((v) => v.id === x.vinculoId)).sort((a, b) => b.data.localeCompare(a.data))
  const faltas = contagemFaltas(s, p.id)
  const casosAbertos = s.casos.filter((c) => c.status === 'aberto' && c.pacienteId === p.id)

  return (
    <>
      <div className="page-h">
        <Avatar nome={p.nome} foto={p.foto} lg />
        <div style={{ minWidth: 0 }}>
          <Link to="/admin/pacientes" className="small" style={{ textDecoration: 'none' }}>
            ← Pacientes
          </Link>
          <h1>{p.nome}</h1>
          <div className="row" style={{ marginTop: 6 }}>
            <StatusPaciente s={p.status} />
            <Urgencia u={p.urgencia} />
            {p.responsavel && <Badge tom="info">Menor de idade</Badge>}
            {casosAbertos.length > 0 && <Badge tom="crit">{casosAbertos.length} caso(s) aberto(s)</Badge>}
          </div>
        </div>
        <span className="spacer" />
        <div className="row">
          {p.status === 'fila' && (
            <Link className="btn primary" to={`/admin/compatibilidade?paciente=${p.id}`}>
              Ver compatíveis
            </Link>
          )}
          {p.status === 'atendimento' && (
            <Link className="btn" to={`/admin/compatibilidade?paciente=${p.id}&modo=transferir`}>
              Transferir
            </Link>
          )}
          {(p.status === 'desabilitado' || p.status === 'encerrado') && (
            <button className="btn" onClick={() => (reativarPaciente(p.id), toast('Paciente voltou ao fim da fila'))}>
              Reativar (fim da fila)
            </button>
          )}
          {p.status !== 'encerrado' && (
            <button className="btn danger" onClick={() => setEncerrar(true)}>
              Encerrar atendimento
            </button>
          )}
          {p.status === 'encerrado' && p.nome !== 'Paciente excluído (LGPD)' && (
            <button className="btn danger" onClick={() => setExcluir(true)}>
              Excluir dados (LGPD)
            </button>
          )}
        </div>
      </div>

      {vAtual && (
        <div className="aviso">
          {vAtual.status === 'aguardando' ? 'Proposta aguardando resposta: ' : 'Em atendimento: '}
          <b>{slotLabel(vAtual.slot)}</b>, {nomeSala(s, vAtual.salaId)}, com {nomeAluno(s, vAtual.alunoId)} (supervisão: {nomeSup(s, vAtual.supervisorId)}). Início {fmtData(vAtual.primeiraData)}.
        </div>
      )}

      <div className="tabs" role="tablist">
        {(
          [
            ['cadastro', 'Cadastro'],
            ['docs', `Documentos (${docsPendentes(p.docs).length} pendentes)`],
            ['sessoes', `Sessões e faltas (${faltas.seguidas} seguida(s), ${faltas.noSemestre} no semestre)`],
          ] as const
        ).map(([k, t]) => (
          <button key={k} role="tab" aria-selected={aba === k} onClick={() => setAba(k)}>
            {t}
          </button>
        ))}
      </div>

      {aba === 'cadastro' && (
        <div className="grid2" style={{ alignItems: 'start' }}>
          <section className="card stack">
            <div className="card-h" style={{ margin: 0 }}>
              <h2>Dados pessoais</h2>
              <span className="spacer" />
              <button className="btn sm" onClick={() => setEditar(true)}>
                Editar abordagem e urgência
              </button>
            </div>
            <dl className="kv">
              <dt>Nascimento</dt>
              <dd className="num">
                {fmtData(p.nascimento)} ({idade(p.nascimento)} anos)
              </dd>
              {p.responsavel && (
                <>
                  <dt>Responsável legal</dt>
                  <dd>{p.responsavel}</dd>
                </>
              )}
              <dt>WhatsApp</dt>
              <dd className="num">{fmtTelefone(p.telefone)}</dd>
              <dt>E-mail</dt>
              <dd>{p.email}</dd>
              <dt>Gênero</dt>
              <dd>{p.genero}</dd>
              <dt>Renda familiar</dt>
              <dd>{p.renda}</dd>
              <dt>Emergência</dt>
              <dd className="num">
                {p.emergNome} · {fmtTelefone(p.emergTel)}
              </dd>
              <dt>Aluno do Gran</dt>
              <dd>{p.alunoGran ? `${p.alunoGran.curso}, ${p.alunoGran.periodo} período, ${p.alunoGran.turno}` : 'Não'}</dd>
              <dt>Inscrição</dt>
              <dd className="num">{fmtDataHora(p.criadoEm)}</dd>
              <dt>Na fila desde</dt>
              <dd className="num">{fmtDataHora(p.entradaFila)}</dd>
            </dl>
          </section>
          <section className="card stack">
            <h2>Demanda e saúde</h2>
            <dl className="kv">
              <dt>Motivos</dt>
              <dd>{p.categorias.map((c) => nomeCat(s, c)).join('; ')}</dd>
              <dt>Relato</dt>
              <dd>{p.motivo || '—'}</dd>
              <dt>Abordagem</dt>
              <dd>
                {nomeAb(s, p.abordagemId)} {p.abordagemManual ? <span className="muted small">(definida pela Secretária)</span> : <span className="muted small">(sugestão do sistema)</span>}
              </dd>
              <dt>Atendimento psicológico antes</dt>
              <dd>{p.atendPsico ? 'Sim' : 'Não'}</dd>
              <dt>Acompanhamento psiquiátrico</dt>
              <dd>{p.acompPsiq ? 'Sim' : 'Não'}</dd>
              <dt>Diagnóstico</dt>
              <dd>{p.diagnostico ?? 'Não'}</dd>
              <dt>Medicamento</dt>
              <dd>{p.medicamento ?? 'Não'}</dd>
              <dt>Encaminhamento</dt>
              <dd>{p.encaminhamento ?? 'Não'}</dd>
            </dl>
            <span className="eyebrow">Disponibilidade</span>
            <SlotGrid valor={p.disponibilidade} somenteLeitura idBase="pd" />
          </section>
        </div>
      )}

      {aba === 'docs' && <DocsChecklist docs={p.docs} onChange={(t, st) => alterarDoc('pacientes', p.id, t, st)} />}

      {aba === 'sessoes' && (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Nº</th>
                <th>Data</th>
                <th>Estagiário(a)</th>
                <th>Situação</th>
                <th>Observação</th>
              </tr>
            </thead>
            <tbody>
              {sessoes.length === 0 && (
                <tr>
                  <td colSpan={5} className="vazio">
                    Nenhuma sessão ainda.
                  </td>
                </tr>
              )}
              {sessoes.map((x) => {
                const v = vinculos.find((y) => y.id === x.vinculoId)!
                return (
                  <tr key={x.id} className="clicavel" onClick={() => setSessao(x.id)}>
                    <td className="num">{x.numero}</td>
                    <td className="num">
                      {fmtData(x.data)} {x.hora}h
                    </td>
                    <td>{nomeAluno(s, v.alunoId)}</td>
                    <td>
                      <StatusSessao x={x} />
                    </td>
                    <td className="small muted">{x.obs}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {sessao && <SessaoModal id={sessao} onClose={() => setSessao(null)} />}
      {encerrar && <EncerrarModal p={p} onClose={() => setEncerrar(false)} />}
      {editar && <EditarModal p={p} onClose={() => setEditar(false)} />}
      {excluir && <ExcluirModal p={p} onClose={() => setExcluir(false)} />}
    </>
  )
}

/** Pedido de exclusão (LGPD): só para atendimento encerrado, com o nome digitado como confirmação. */
function ExcluirModal({ p, onClose }: { p: Paciente; onClose: () => void }) {
  const [nome, setNome] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const [erro, setErro] = useState('')
  async function confirmar() {
    setOcupado(true)
    setErro('')
    try {
      await excluirDadosPaciente(p.id, nome)
      toast('Dados pessoais excluídos')
      onClose()
    } catch (e) {
      setErro(String(e instanceof Error ? e.message : e).replace(/^(Error|Exception):\s*/, ''))
      setOcupado(false)
    }
  }
  return (
    <Modal titulo="Excluir dados pessoais (LGPD)" onClose={onClose}>
      <p>
        Use só quando a pessoa pedir a exclusão e o Jurídico & DPO tiver confirmado que os registros podem ser apagados. <b>Não dá para desfazer.</b>
      </p>
      <p className="small muted">
        Saem nome, contatos, dados de saúde, responsável, foto, documentos, casos e mensagens deste paciente, e o nome dele no histórico. Ficam as sessões e os vínculos, sem identificação, para a estatística do serviço.
      </p>
      <label className="field">
        <span>Para confirmar, digite o nome completo: {p.nome}</span>
        <input id="exc-nome" type="text" value={nome} onChange={(e) => setNome(e.target.value)} />
      </label>
      {erro && <p className="aviso crit small">{erro}</p>}
      <div className="row">
        <button className="btn danger" disabled={ocupado || nome.trim() !== p.nome.trim()} onClick={confirmar}>
          {ocupado ? 'Excluindo…' : 'Excluir definitivamente'}
        </button>
        <button className="btn" onClick={onClose}>
          Cancelar
        </button>
      </div>
    </Modal>
  )
}

function EncerrarModal({ p, onClose }: { p: Paciente; onClose: () => void }) {
  const [motivo, setMotivo] = useState('Alta psicológica')
  const [obs, setObs] = useState('')
  return (
    <Modal titulo={`Encerrar atendimento de ${p.nome}`} onClose={onClose}>
      <label className="field">
        <span>Motivo</span>
        <select id="enc-motivo" value={motivo} onChange={(e) => setMotivo(e.target.value)}>
          <option>Alta psicológica</option>
          <option>Desistência do paciente</option>
          <option>Encaminhado para a rede (CAPS, UBS, psiquiatria)</option>
          <option>Desligado por faltas</option>
          <option>Outro</option>
        </select>
      </label>
      <label className="field">
        <span>Observação</span>
        <input id="enc-obs" type="text" value={obs} onChange={(e) => setObs(e.target.value)} />
      </label>
      <p className="small muted">As sessões futuras saem da agenda. O aluno deve entregar o Formulário de Movimentação e o documento de encerramento.</p>
      <div className="row">
        <button className="btn danger" onClick={() => (encerrarPaciente(p.id, obs ? `${motivo}: ${obs}` : motivo), toast('Atendimento encerrado'), onClose())}>
          Encerrar
        </button>
        <button className="btn" onClick={onClose}>
          Cancelar
        </button>
      </div>
    </Modal>
  )
}

function EditarModal({ p, onClose }: { p: Paciente; onClose: () => void }) {
  const s = useStore()
  const [ab, setAb] = useState(p.abordagemId ?? '')
  const [urg, setUrg] = useState(p.urgencia)
  return (
    <Modal titulo="Abordagem e urgência" onClose={onClose}>
      <label className="field">
        <span>Abordagem</span>
        <select id="ed-ab" value={ab} onChange={(e) => setAb(e.target.value)}>
          <option value="">A definir</option>
          {s.abordagens
            .filter((a) => a.ativa)
            .map((a) => (
              <option key={a.id} value={a.id}>
                {a.nome}
              </option>
            ))}
        </select>
      </label>
      <label className="field">
        <span>Urgência</span>
        <select id="ed-urg" value={urg} onChange={(e) => setUrg(e.target.value as Paciente['urgencia'])}>
          <option value="baixa">Baixa</option>
          <option value="media">Média</option>
          <option value="alta">Alta</option>
        </select>
      </label>
      <div className="row">
        <button
          className="btn primary"
          onClick={() => (salvarPaciente(p.id, { abordagemId: ab || null, abordagemManual: ab !== p.abordagemId || p.abordagemManual, urgencia: urg }), toast('Cadastro atualizado'), onClose())}
        >
          Salvar
        </button>
        <button className="btn" onClick={onClose}>
          Cancelar
        </button>
      </div>
    </Modal>
  )
}
