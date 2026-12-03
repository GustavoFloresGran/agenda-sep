import { useState } from 'react'
import { alterar, registrarLog, useStore } from '../store'
import type { Papel, TipoSala } from '../types'
import { Badge, Chips, Field, toast } from '../ui'
import { fmtDataHora, linkFormulario, uid } from '../util'

type Aba = 'fluxo' | 'categorias' | 'abordagens' | 'salas' | 'usuarios' | 'geral'

export default function Config() {
  const [aba, setAba] = useState<Aba>('fluxo')
  const abas: [Aba, string][] = [
    ['fluxo', 'Fluxograma'],
    ['categorias', 'Categorias de demanda'],
    ['abordagens', 'Abordagens'],
    ['salas', 'Salas'],
    ['usuarios', 'Usuários e permissões'],
    ['geral', 'Geral'],
  ]
  return (
    <>
      <div className="page-h">
        <div>
          <h1>Configurações</h1>
          <p className="sub">Tudo aqui é editável pela Secretária e vale para o sistema inteiro.</p>
        </div>
      </div>
      <div className="tabs" role="tablist">
        {abas.map(([k, t]) => (
          <button key={k} role="tab" aria-selected={aba === k} onClick={() => setAba(k)}>
            {t}
          </button>
        ))}
      </div>
      {aba === 'fluxo' && <Fluxograma />}
      {aba === 'categorias' && <Categorias />}
      {aba === 'abordagens' && <Abordagens />}
      {aba === 'salas' && <Salas />}
      {aba === 'usuarios' && <Usuarios />}
      {aba === 'geral' && <Geral />}
    </>
  )
}

/** Fluxograma gerado a partir da tabela de categorias: categoria → abordagem principal (e secundárias). */
function Fluxograma() {
  const s = useStore()
  const abs = s.abordagens.filter((a) => a.ativa)
  const triagem = s.categorias.filter((c) => c.triagem)
  const semAb = s.categorias.filter((c) => !c.triagem && c.abordagens.length === 0)
  return (
    <div className="stack">
      <p className="muted">
        O paciente marca as categorias na inscrição. Cada categoria aponta para uma abordagem principal (em destaque) e, às vezes, secundárias. A abordagem que soma mais pontos vira a sugestão; a Secretária confirma ou troca.
      </p>
      <div className="grid2" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))' }}>
        {abs.map((a) => {
          const principais = s.categorias.filter((c) => c.abordagens[0] === a.id)
          const secundarias = s.categorias.filter((c) => c.abordagens.indexOf(a.id) > 0)
          return (
            <section key={a.id} className="card stack" style={{ gap: 8 }}>
              <h2>{a.nome}</h2>
              <p className="small muted">{a.descricao}</p>
              <span className="eyebrow">Ligação principal</span>
              <div className="chips">
                {principais.map((c) => (
                  <span key={c.id} className="chip" aria-pressed="true">
                    {c.nome}
                  </span>
                ))}
                {principais.length === 0 && <span className="small muted">Nenhuma</span>}
              </div>
              <span className="eyebrow">Ligação secundária</span>
              <div className="chips">
                {secundarias.map((c) => (
                  <span key={c.id} className="chip">
                    {c.nome}
                  </span>
                ))}
                {secundarias.length === 0 && <span className="small muted">Nenhuma</span>}
              </div>
            </section>
          )
        })}
        <section className="card stack" style={{ gap: 8, borderColor: 'var(--warn)' }}>
          <h2>Triagem e encaminhamento</h2>
          <p className="small muted">Marca urgência alta e abre um Caso para a Secretária avaliar o encaminhamento (POP 9.2).</p>
          <div className="chips">
            {triagem.map((c) => (
              <span key={c.id} className="chip neg" aria-pressed="true">
                {c.nome}
              </span>
            ))}
          </div>
          {semAb.length > 0 && (
            <>
              <span className="eyebrow">Secretária define</span>
              <div className="chips">
                {semAb.map((c) => (
                  <span key={c.id} className="chip">
                    {c.nome}
                  </span>
                ))}
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  )
}

function Categorias() {
  const s = useStore()
  const [nova, setNova] = useState('')
  const upd = (id: string, f: (c: (typeof s.categorias)[number]) => void) =>
    alterar((st) => {
      const c = st.categorias.find((x) => x.id === id)!
      f(c)
      registrarLog(st, 'Editou categoria de demanda', c.nome)
    })
  return (
    <div className="stack">
      <p className="small muted">A ordem das abordagens importa: a primeira marcada é a ligação principal. Para trocar a principal, desmarque e marque de novo na ordem desejada.</p>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Categoria (como o paciente vê)</th>
              <th>Abordagens ligadas</th>
              <th>Triagem</th>
            </tr>
          </thead>
          <tbody>
            {s.categorias.map((c) => (
              <tr key={c.id}>
                <td style={{ minWidth: 240 }}>
                  <input id={`cat-${c.id}`} type="text" defaultValue={c.nome} onBlur={(e) => e.target.value !== c.nome && upd(c.id, (x) => (x.nome = e.target.value))} aria-label="Nome da categoria" />
                  {c.observacao && <div className="small muted">{c.observacao}</div>}
                </td>
                <td>
                  {c.triagem ? (
                    <span className="small muted">Não sugere abordagem</span>
                  ) : (
                    <Chips opcoes={s.abordagens.filter((a) => a.ativa)} valor={c.abordagens} onChange={(v) => upd(c.id, (x) => (x.abordagens = v))} />
                  )}
                  {!c.triagem && c.abordagens.length > 0 && <div className="small muted">Principal: {s.abordagens.find((a) => a.id === c.abordagens[0])?.nome}</div>}
                </td>
                <td>
                  <label className="check">
                    <input id={`tri-${c.id}`} type="checkbox" checked={c.triagem} onChange={(e) => upd(c.id, (x) => (x.triagem = e.target.checked))} /> Risco
                  </label>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="row">
        <input id="nova-cat" type="text" placeholder="Nova categoria" value={nova} onChange={(e) => setNova(e.target.value)} style={{ maxWidth: 360 }} />
        <button
          className="btn primary"
          disabled={!nova.trim()}
          onClick={() => {
            alterar((st) => {
              st.categorias.push({ id: 'c' + uid(), nome: nova.trim(), abordagens: [], triagem: false })
              registrarLog(st, 'Criou categoria de demanda', nova.trim())
            })
            setNova('')
            toast('Categoria criada')
          }}
        >
          Adicionar categoria
        </button>
      </div>
    </div>
  )
}

function Abordagens() {
  const s = useStore()
  const [nome, setNome] = useState('')
  const [desc, setDesc] = useState('')
  return (
    <div className="stack">
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Abordagem</th>
              <th>Descrição</th>
              <th>Uso</th>
              <th>Ativa</th>
            </tr>
          </thead>
          <tbody>
            {s.abordagens.map((a) => (
              <tr key={a.id}>
                <td>
                  <b>{a.nome}</b>
                </td>
                <td className="small">{a.descricao}</td>
                <td className="small muted num">
                  {s.alunos.filter((x) => x.abordagemId === a.id).length} aluno(s) · {s.supervisores.filter((x) => x.abordagens.includes(a.id)).length} supervisor(es)
                </td>
                <td>
                  <label className="check">
                    <input
                      id={`ab-${a.id}`}
                      type="checkbox"
                      checked={a.ativa}
                      onChange={(e) =>
                        alterar((st) => {
                          st.abordagens.find((x) => x.id === a.id)!.ativa = e.target.checked
                          registrarLog(st, e.target.checked ? 'Ativou abordagem' : 'Desativou abordagem', a.nome)
                        })
                      }
                    />
                    {a.ativa ? 'Sim' : 'Não'}
                  </label>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <section className="card stack">
        <h2>Cadastrar nova abordagem</h2>
        <div className="grid2">
          <Field label="Nome">
            <input id="ab-nome" type="text" value={nome} onChange={(e) => setNome(e.target.value)} />
          </Field>
          <Field label="Descrição curta">
            <input id="ab-desc" type="text" value={desc} onChange={(e) => setDesc(e.target.value)} />
          </Field>
        </div>
        <div className="row">
          <button
            className="btn primary"
            disabled={!nome.trim()}
            onClick={() => {
              alterar((st) => {
                st.abordagens.push({ id: 'ab-' + uid(), nome: nome.trim(), descricao: desc.trim(), ativa: true })
                registrarLog(st, 'Criou abordagem', nome.trim())
              })
              setNome('')
              setDesc('')
              toast('Abordagem criada. Ligue-a às categorias e aos supervisores.')
            }}
          >
            Adicionar
          </button>
        </div>
      </section>
    </div>
  )
}

function Salas() {
  const s = useStore()
  const [nome, setNome] = useState('')
  const [tipo, setTipo] = useState<TipoSala>('comum')
  return (
    <div className="stack">
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Sala</th>
              <th>Tipo</th>
              <th>Horários ocupados</th>
            </tr>
          </thead>
          <tbody>
            {s.salas.map((x) => (
              <tr key={x.id}>
                <td>{x.nome}</td>
                <td>{x.tipo === 'comum' ? 'Comum' : x.tipo === 'espelho' ? 'Com espelho unidirecional' : 'Infantil (caixa lúdica)'}</td>
                <td className="num">
                  {s.vinculos.filter((v) => v.salaId === x.id && (v.status === 'ativo' || v.status === 'aguardando')).length} de 20
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="row">
        <input id="sala-nome" type="text" placeholder="Nome da sala" value={nome} onChange={(e) => setNome(e.target.value)} style={{ maxWidth: 240 }} />
        <select id="sala-tipo" value={tipo} onChange={(e) => setTipo(e.target.value as TipoSala)} style={{ width: 'auto' }}>
          <option value="comum">Comum</option>
          <option value="espelho">Com espelho</option>
          <option value="infantil">Infantil</option>
        </select>
        <button
          className="btn primary"
          disabled={!nome.trim()}
          onClick={() => {
            alterar((st) => {
              st.salas.push({ id: 'sl-' + uid(), nome: nome.trim(), tipo })
              registrarLog(st, 'Criou sala', nome.trim())
            })
            setNome('')
          }}
        >
          Adicionar sala
        </button>
      </div>
    </div>
  )
}

const ROTULO_PAPEL: Record<Papel, string> = { secretaria: 'Secretária (acesso total)', aluno: 'Aluno (só o próprio cadastro e pacientes)', leitura: 'Somente leitura (vê tudo, inclusive dados de saúde)' }

function Usuarios() {
  const s = useStore()
  const [nome, setNome] = useState('')
  const [email, setEmail] = useState('')
  const [papel, setPapel] = useState<Papel>('leitura')
  return (
    <div className="stack">
      <p className="small muted">
        Alunos ganham acesso automaticamente ao serem cadastrados. Aqui a Secretária cria acessos para outras pessoas (RT, supervisores, equipe) quando houver necessidade.
      </p>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Pessoa</th>
              <th>Permissão</th>
              <th>Acesso</th>
            </tr>
          </thead>
          <tbody>
            {s.usuarios.map((u) => (
              <tr key={u.id}>
                <td>
                  <b>{u.nome}</b>
                  <div className="small muted">{u.email}</div>
                </td>
                <td>
                  <select
                    id={`papel-${u.id}`}
                    value={u.papel}
                    disabled={u.papel === 'aluno'}
                    style={{ width: 'auto' }}
                    onChange={(e) =>
                      alterar((st) => {
                        st.usuarios.find((x) => x.id === u.id)!.papel = e.target.value as Papel
                        registrarLog(st, `Mudou permissão para ${e.target.value}`, u.nome)
                      })
                    }
                  >
                    {(Object.keys(ROTULO_PAPEL) as Papel[]).map((p) => (
                      <option key={p} value={p} disabled={p === 'aluno'}>
                        {ROTULO_PAPEL[p]}
                      </option>
                    ))}
                  </select>
                </td>
                <td>
                  <button
                    className="btn sm"
                    onClick={() =>
                      alterar((st) => {
                        const x = st.usuarios.find((y) => y.id === u.id)!
                        x.ativo = !x.ativo
                        registrarLog(st, x.ativo ? 'Liberou acesso' : 'Bloqueou acesso', u.nome)
                      })
                    }
                  >
                    {u.ativo ? <Badge tom="ok">Liberado</Badge> : <Badge tom="crit">Bloqueado</Badge>}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <section className="card stack">
        <h2>Criar acesso</h2>
        <div className="grid2">
          <Field label="Nome">
            <input id="us-nome" type="text" value={nome} onChange={(e) => setNome(e.target.value)} />
          </Field>
          <Field label="E-mail institucional">
            <input id="us-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </Field>
          <Field label="Permissão">
            <select id="us-papel" value={papel} onChange={(e) => setPapel(e.target.value as Papel)}>
              <option value="leitura">{ROTULO_PAPEL.leitura}</option>
              <option value="secretaria">{ROTULO_PAPEL.secretaria}</option>
            </select>
          </Field>
        </div>
        <div className="row">
          <button
            className="btn primary"
            disabled={!nome.trim() || !email.includes('@')}
            onClick={() => {
              alterar((st) => {
                st.usuarios.push({ id: uid(), nome: nome.trim(), email: email.trim(), papel, ativo: true })
                registrarLog(st, `Criou acesso (${papel})`, nome.trim())
              })
              setNome('')
              setEmail('')
              toast('Acesso criado')
            }}
          >
            Criar acesso
          </button>
        </div>
      </section>
    </div>
  )
}

function Geral() {
  const s = useStore()
  const c = s.config
  const set = (k: keyof typeof c, v: string | number) =>
    alterar((st) => {
      ;(st.config as unknown as Record<string, string | number>)[k] = v
      registrarLog(st, `Alterou configuração: ${k}`, String(v))
    })
  return (
    <section className="card stack">
      <div className="grid2">
        <Field label="Responsável Técnico (nome)">
          <input id="cfg-rt" type="text" defaultValue={c.rtNome} onBlur={(e) => set('rtNome', e.target.value)} />
        </Field>
        <Field label="E-mail do RT" dica="Recebe os avisos de falta de aluno.">
          <input id="cfg-rtemail" type="email" defaultValue={c.rtEmail} onBlur={(e) => set('rtEmail', e.target.value)} />
        </Field>
        <Field label="E-mail do SEP">
          <input id="cfg-email" type="email" defaultValue={c.emailSep} onBlur={(e) => set('emailSep', e.target.value)} />
        </Field>
        <Field label="WhatsApp do SEP">
          <input id="cfg-wpp" type="tel" defaultValue={c.whatsappSep} onBlur={(e) => set('whatsappSep', e.target.value)} />
        </Field>
        <Field label="Limite de pacientes por aluno">
          <input id="cfg-limite" type="number" min={1} max={10} defaultValue={c.limitePacientesAluno} onBlur={(e) => set('limitePacientesAluno', Number(e.target.value) || 3)} />
        </Field>
        <Field label="Link do formulário de inscrição (Google Forms)" dica="O botão de inscrição da página inicial abre este link. Deixe vazio para usar a página de inscrição do próprio sistema.">
          <input id="cfg-form" type="url" defaultValue={linkFormulario(c)} placeholder="https://docs.google.com/forms/d/e/.../viewform" onBlur={(e) => set('formularioUrl', e.target.value.trim())} />
        </Field>
        <Field label="Prazo de resposta do paciente (horas)">
          <input id="cfg-prazo" type="number" min={1} max={168} defaultValue={c.horasResposta} onBlur={(e) => set('horasResposta', Number(e.target.value) || 24)} />
        </Field>
      </div>
      <p className="small muted">Alterações são salvas ao sair do campo. Última alteração registrada no Log: {fmtDataHora(s.logs.find((l) => l.acao.startsWith('Alterou configuração'))?.em)}</p>
    </section>
  )
}
