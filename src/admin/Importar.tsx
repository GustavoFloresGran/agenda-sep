import { useEffect, useState, type ChangeEvent } from 'react'
import { Link } from 'react-router-dom'
import { importarInscricoes } from '../actions'
import { exemploCSV, interpretar, type LinhaImportada } from '../importForm'
import { nomeCat } from '../lookup'
import { chamar, noServidor } from '../backend'
import { esperarSalvamento, setPendentes, useStore } from '../store'
import { Badge, toast } from '../ui'
import { fmtDataHora, idade, linkFormulario, slotCurto } from '../util'

export default function Importar() {
  const s = useStore()
  const [arquivo, setArquivo] = useState('')
  const [linhas, setLinhas] = useState<LinhaImportada[] | null>(null)
  const [faltando, setFaltando] = useState<string[]>([])
  const [feitas, setFeitas] = useState<number | null>(null)
  const [buscando, setBuscando] = useState(false)
  const [limpeza, setLimpeza] = useState('')
  const [confirmando, setConfirmando] = useState('')

  // No painel da equipe, as respostas são lidas direto da planilha do formulário.
  async function buscarRespostas() {
    setBuscando(true)
    try {
      const linhas = await chamar<string[][]>('respostasNovas')
      carregar(linhas, 'planilha do formulário')
      const risco = s.categorias.filter((c) => c.triagem).map((c) => c.nome)
      const comRisco = linhas.slice(1).filter((l) => l.some((cel) => risco.some((r) => String(cel).includes(r)))).length
      setPendentes(Math.max(0, linhas.length - 1), comRisco)
    } catch (e) {
      toast(`Não foi possível ler a planilha: ${e instanceof Error ? e.message : e}`)
    } finally {
      setBuscando(false)
    }
  }
  useEffect(() => {
    if (noServidor) buscarRespostas()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const ja = new Set(s.pacientes.map((p) => p.origemForm).filter(Boolean))
  const novas = (linhas ?? []).filter((l) => l.dados && !ja.has(l.origemId))
  const repetidas = (linhas ?? []).filter((l) => ja.has(l.origemId)).length
  const comErro = (linhas ?? []).filter((l) => l.erros.length).length

  function carregar(texto: string | string[][], nome: string) {
    const r = interpretar(texto, s.categorias)
    setArquivo(nome)
    setLinhas(r.linhas)
    setFaltando(r.faltando)
    setFeitas(null)
  }
  async function onArquivo(e: ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (f) carregar(await f.text(), f.name)
  }
  function baixarExemplo() {
    const url = URL.createObjectURL(new Blob([exemploCSV()], { type: 'text/csv;charset=utf-8' }))
    const a = Object.assign(document.createElement('a'), { href: url, download: 'exemplo-respostas-formulario.csv' })
    a.click()
    URL.revokeObjectURL(url)
  }
  /** Resposta que não pode ser importada (ex.: sem autorização LGPD): sai da planilha e do formulário. */
  async function descartar(l: LinhaImportada) {
    // Dois cliques: o primeiro só pede a confirmação.
    if (confirmando !== l.origemId) return setConfirmando(l.origemId)
    setConfirmando('')
    try {
      const r = await chamar<{ planilha: number; formulario: number }>('removerRespostas', [l.origemId])
      setLimpeza(`Resposta descartada: ${r.planilha} linha apagada da planilha e ${r.formulario} do formulário.`)
      buscarRespostas()
    } catch (e) {
      toast(`Não foi possível descartar: ${e instanceof Error ? e.message : e}`)
    }
  }

  function importar() {
    const n = importarInscricoes(novas.map((l) => ({ dados: l.dados!, entrada: l.entrada, origemId: l.origemId })))
    setFeitas(n)
    toast(`${n} inscrição(ões) colocada(s) na fila`)
    if (noServidor) {
      // Minimização (LGPD): o que já entrou no banco sai da planilha e do formulário.
      const ids = (linhas ?? []).filter((l) => l.dados && (ja.has(l.origemId) || novas.includes(l))).map((l) => l.origemId)
      // Só apaga do formulário depois de confirmar que as inscrições foram gravadas no banco.
      esperarSalvamento()
        .then(() => chamar<{ planilha: number; formulario: number }>('removerRespostas', ids))
        .then((r) => {
          setLimpeza(`${r.planilha} linha(s) apagada(s) da planilha e ${r.formulario} resposta(s) apagada(s) do formulário.`)
          buscarRespostas()
        })
        .catch((e) => setLimpeza(`Atenção: as respostas não foram apagadas da planilha (${e instanceof Error ? e.message : e}). Apague manualmente.`))
    }
  }

  return (
    <>
      <div className="page-h">
        <div>
          <h1>Importar inscrições</h1>
          <p className="sub">Respostas do formulário público (Google Forms) entram na fila de espera pela ordem em que foram enviadas.</p>
        </div>
      </div>

      {noServidor ? (
        <section className="card stack">
          <p>
            As respostas do formulário são lidas direto da planilha. Ao importar, elas entram na fila e são <b>apagadas da planilha e do formulário</b>, para os dados de saúde ficarem só no banco do sistema.
          </p>
          <div className="row">
            <button className="btn primary" disabled={buscando} onClick={buscarRespostas}>
              {buscando ? 'Lendo a planilha…' : 'Atualizar respostas'}
            </button>
          </div>
          {limpeza && <p className="aviso small">{limpeza}</p>}
        </section>
      ) : (
      <section className="card stack">
        <ol className="small" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.7 }}>
          <li>
            Abra a planilha <b>Agenda SEP — Respostas da inscrição</b> no seu Drive.
          </li>
          <li>
            Clique em <b>Arquivo → Fazer download → Valores separados por vírgula (.csv)</b>.
          </li>
          <li>Escolha o arquivo baixado abaixo e confira a prévia antes de importar.</li>
          <li>
            Depois de importar, <b>apague as linhas importadas da planilha</b> e o arquivo .csv baixado. Assim os dados de saúde não ficam guardados em dois lugares.
          </li>
        </ol>
        <div className="row">
          <label className="btn primary">
            Escolher arquivo .csv
            <input id="csv" type="file" accept=".csv,text/csv" onChange={onArquivo} style={{ display: 'none' }} />
          </label>
          <button className="btn" onClick={baixarExemplo}>
            Baixar CSV de exemplo (fictício)
          </button>
          <button className="btn" onClick={() => carregar(exemploCSV(), 'exemplo (fictício)')}>
            Testar com o exemplo
          </button>
        </div>
        <p className="small muted">O arquivo é lido só neste navegador. Nada é enviado para servidores.</p>
        {linkFormulario(s.config) ? (
          <p className="small">
            Formulário público:{' '}
            <a href={linkFormulario(s.config)} target="_blank" rel="noreferrer">
              {linkFormulario(s.config)}
            </a>
          </p>
        ) : (
          <p className="aviso small">
            O link do formulário ainda não foi cadastrado. Coloque em <Link to="/admin/configuracoes">Configurações → Geral</Link> para a página inicial mandar os pacientes para ele.
          </p>
        )}
      </section>
      )}

      {faltando.length > 0 && (
        <p className="aviso crit">
          O arquivo <b>{arquivo}</b> não parece ser a planilha do formulário. Colunas não encontradas: {faltando.join('; ')}.
        </p>
      )}

      {linhas && !faltando.length && (
        <section className="stack">
          <div className="row">
            <b>{arquivo}</b>
            <Badge tom="ok">{novas.length} nova(s)</Badge>
            {repetidas > 0 && <Badge>{repetidas} já importada(s)</Badge>}
            {comErro > 0 && <Badge tom="crit">{comErro} com erro</Badge>}
            <span className="spacer" />
            <button className="btn primary" disabled={!novas.length} onClick={importar}>
              Colocar {novas.length} na fila
            </button>
          </div>
          {feitas !== null && (
            <p className="aviso warn">
              {feitas} inscrição(ões) importada(s). Veja na <Link to="/admin/fila">Fila de espera</Link>
              {s.casos.some((c) => c.status === 'aberto' && c.tipo === 'triagem') && (
                <>
                  {' '}e confira os <Link to="/admin/casos">Casos de triagem</Link>
                </>
              )}
              {noServidor ? '.' : '. Agora apague essas linhas da planilha do Google.'}
            </p>
          )}
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Linha</th>
                  <th>Enviado em</th>
                  <th>Nome</th>
                  <th>Motivos</th>
                  <th>Horários</th>
                  <th>Situação</th>
                </tr>
              </thead>
              <tbody>
                {linhas.map((l) => {
                  const d = l.dados
                  const repetida = ja.has(l.origemId)
                  return (
                    <tr key={l.linha + l.origemId}>
                      <td className="num">{l.linha}</td>
                      <td className="num small">{fmtDataHora(l.entrada)}</td>
                      <td>
                        <b>{d?.nome ?? '—'}</b>
                        {d && (
                          <div className="small muted num">
                            {idade(d.nascimento)} anos{d.responsavel ? ' · menor' : ''}
                          </div>
                        )}
                      </td>
                      <td className="small">{d?.categorias.map((c) => nomeCat(s, c)).join('; ')}</td>
                      <td className="small num">{d?.disponibilidade.slice().sort().map(slotCurto).join(', ')}</td>
                      <td className="small">
                        <div className="stack" style={{ gap: 4 }}>
                          {repetida ? (
                            <Badge>Já importada</Badge>
                          ) : l.erros.length ? (
                            <Badge tom="crit">Não será importada</Badge>
                          ) : (
                            <Badge tom="ok">Pronta</Badge>
                          )}
                          {d?.categorias.some((c) => s.categorias.find((x) => x.id === c)?.triagem) && <Badge tom="crit">Triagem de risco</Badge>}
                          {[...l.erros, ...l.avisos].map((t) => (
                            <span key={t}>{t}</span>
                          ))}
                          {noServidor && l.erros.length > 0 && !repetida && (
                            <button className={confirmando === l.origemId ? 'btn sm danger' : 'btn sm'} onClick={() => descartar(l)}>
                              {confirmando === l.origemId ? 'Confirmar: apagar da planilha e do formulário' : 'Descartar resposta'}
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
        </section>
      )}
    </>
  )
}
