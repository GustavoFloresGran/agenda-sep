import { useEffect, useState } from 'react'
import { chamar, noServidor } from '../backend'
import { nomeAb, nomeCat } from '../lookup'
import { conectar, mensagemErro, useStore } from '../store'
import { Badge, toast } from '../ui'
import { slotCurto } from '../util'

// Cadastros de estagiários enviados pelo Google Forms. O servidor confere cada resposta
// (domínio do e-mail, supervisor, horários, demandas); aqui a Secretária só aprova ou recusa.

interface Linha {
  id: string
  linha: number
  enviadoEm: string
  erros: string[]
  avisos: string[]
  aluno: null | {
    nome: string
    email: string
    telefone: string
    periodo: number
    supervisorNome: string
    abordagemId: string
    disponibilidade: string[]
    demandasAtende: string[]
    demandasNaoAtende: string[]
  }
}
interface Resposta {
  existe: boolean
  linhas: Linha[]
  link?: string
}

export default function CadastrosAlunos() {
  const s = useStore()
  const [dados, setDados] = useState<Resposta | null>(null)
  const [erro, setErro] = useState('')
  const [ocupado, setOcupado] = useState('')
  const [confirmando, setConfirmando] = useState('')

  async function buscar() {
    setErro('')
    try {
      setDados(await chamar<Resposta>('cadastrosAlunos'))
    } catch (e) {
      setErro(mensagemErro(e))
    }
  }
  useEffect(() => {
    if (noServidor) buscar()
  }, [])

  async function decidir(l: Linha, aprovar: boolean) {
    // Recusar apaga a resposta: pede um segundo clique.
    if (!aprovar && confirmando !== l.id) return setConfirmando(l.id)
    setConfirmando('')
    setOcupado(l.id)
    try {
      await chamar(aprovar ? 'aprovarCadastroAluno' : 'recusarCadastroAluno', { id: l.id })
      toast(aprovar ? `${l.aluno?.nome} cadastrado(a), com acesso ao portal de estágio` : 'Cadastro recusado e apagado')
      await conectar() // traz o aluno novo para o painel
      await buscar()
    } catch (e) {
      toast(mensagemErro(e).replace(/^(Error|Exception):\s*/, ''))
    } finally {
      setOcupado('')
    }
  }

  return (
    <>
      <div className="page-h">
        <div>
          <h1>Cadastros de alunos</h1>
          <p className="sub">Estagiários que preencheram o formulário de cadastro. O acesso ao portal de estágio só é criado quando você aprova.</p>
        </div>
      </div>

      {!noServidor ? (
        <p className="aviso">Disponível no painel da equipe (Google). Na versão de testes, cadastre alunos em Alunos → Novo aluno.</p>
      ) : (
        <>
          <section className="card stack">
            <p className="small">
              O e-mail vem da conta Google com que o aluno respondeu, e precisa ser @faculdadegran.edu.br. Ao aprovar, o aluno entra no portal de estágio com código enviado a esse e-mail. Aprovada ou recusada, a resposta sai da planilha e do formulário.
            </p>
            <div className="row">
              <button className="btn" onClick={buscar}>
                Atualizar lista
              </button>
              {dados?.link && (
                <a className="btn ghost" href={dados.link} target="_blank" rel="noreferrer">
                  Abrir o formulário
                </a>
              )}
            </div>
          </section>

          {erro && <p className="aviso crit">{erro}</p>}
          {dados && !dados.existe && (
            <p className="aviso">O formulário de cadastro de alunos ainda não foi criado. O administrador deve executar criarFormularioAlunos no editor do Apps Script.</p>
          )}
          {dados?.existe && dados.linhas.length === 0 && <p className="vazio card">Nenhum cadastro esperando aprovação.</p>}

          {dados?.linhas.map((l) => {
            const a = l.aluno
            return (
              <section key={l.id} className="card stack">
                <div className="row">
                  <b>{a?.nome ?? `Resposta da linha ${l.linha}`}</b>
                  {a ? <Badge tom="ok">Pronto para aprovar</Badge> : <Badge tom="crit">Não pode ser aprovado</Badge>}
                  <span className="spacer" />
                  <span className="small muted num">enviado em {l.enviadoEm}</span>
                </div>
                {a && (
                  <div className="small" style={{ lineHeight: 1.7 }}>
                    <div>
                      {a.email} · {a.telefone} · {a.periodo}º período
                    </div>
                    <div>
                      Supervisão: {a.supervisorNome} · abordagem {nomeAb(s, a.abordagemId)}
                    </div>
                    <div>Horários: {a.disponibilidade.length ? a.disponibilidade.map((x) => slotCurto(x as never)).join(', ') : 'nenhum'}</div>
                    <div>Atende: {a.demandasAtende.map((c) => nomeCat(s, c)).join('; ')}</div>
                    {a.demandasNaoAtende.length > 0 && <div>Não atende: {a.demandasNaoAtende.map((c) => nomeCat(s, c)).join('; ')}</div>}
                  </div>
                )}
                {[...l.erros, ...l.avisos].length > 0 && (
                  <ul className="small" style={{ margin: 0, paddingLeft: 18 }}>
                    {l.erros.map((t) => (
                      <li key={t}>
                        <b>{t}</b>
                      </li>
                    ))}
                    {l.avisos.map((t) => (
                      <li key={t}>{t}</li>
                    ))}
                  </ul>
                )}
                <div className="row">
                  {a && (
                    <button className="btn primary" disabled={!!ocupado} onClick={() => decidir(l, true)}>
                      {ocupado === l.id ? 'Salvando…' : 'Aprovar e criar acesso'}
                    </button>
                  )}
                  <button className={confirmando === l.id ? 'btn danger' : 'btn'} disabled={!!ocupado} onClick={() => decidir(l, false)}>
                    {confirmando === l.id ? 'Confirmar: apagar esta resposta' : 'Recusar'}
                  </button>
                </div>
              </section>
            )
          })}
        </>
      )}
    </>
  )
}
