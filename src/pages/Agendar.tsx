import { useEffect, useState, type ChangeEvent } from 'react'
import { Link } from 'react-router-dom'
import { inscreverPaciente, type DadosInscricao } from '../actions'
import { useStore } from '../store'
import { Chips, Field, SlotGrid, TopoPublico } from '../ui'
import { FAIXAS_RENDA, GENEROS, ehMenor, linkFormulario, slotCurto, soDigitos } from '../util'

type SimNao = '' | 'sim' | 'nao'
const vazio = {
  nome: '', nascimento: '', telefone: '', email: '', genero: '', renda: '',
  emergNome: '', emergTel: '', responsavel: '',
  categorias: [] as string[], motivo: '',
  atendPsico: '' as SimNao, acompPsiq: '' as SimNao,
  temDiag: '' as SimNao, diagnostico: '', temMed: '' as SimNao, medicamento: '', temEnc: '' as SimNao, encaminhamento: '',
  urgencia: '' as '' | 'baixa' | 'media' | 'alta',
  ehGran: '' as SimNao, curso: '', periodo: '', turno: '',
  foto: null as string | null, aceite: false,
}

function reduzirFoto(file: File): Promise<string> {
  return new Promise((ok, erro) => {
    const r = new FileReader()
    r.onerror = erro
    r.onload = () => {
      const img = new Image()
      img.onerror = erro
      img.onload = () => {
        const lado = 320
        const k = Math.min(1, lado / Math.max(img.width, img.height))
        const c = document.createElement('canvas')
        c.width = Math.round(img.width * k)
        c.height = Math.round(img.height * k)
        c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height)
        ok(c.toDataURL('image/jpeg', 0.82))
      }
      img.src = String(r.result)
    }
    r.readAsDataURL(file)
  })
}

const PASSOS = ['Horários', 'Seus dados', 'Saúde e motivo', 'Revisão']

/** Com o Google Forms configurado, a inscrição é só por ele: este endereço redireciona. */
export default function Agendar() {
  const s = useStore()
  const link = linkFormulario(s.config)
  useEffect(() => {
    if (link) window.location.replace(link)
  }, [link])
  if (link)
    return (
      <div className="public">
        <div className="public-inner">
          <TopoPublico />
          <div className="card stack">
            <h1>Abrindo o formulário de inscrição…</h1>
            <p>
              Se não abrir sozinho, <a href={link}>clique aqui para fazer a inscrição</a>.
            </p>
          </div>
        </div>
      </div>
    )
  return <FormularioInterno />
}

function FormularioInterno() {
  const s = useStore()
  const [passo, setPasso] = useState(0)
  const [disp, setDisp] = useState<string[]>([])
  const [f, setF] = useState(vazio)
  const [erros, setErros] = useState<Record<string, string>>({})
  const [enviado, setEnviado] = useState(false)
  const set = <K extends keyof typeof vazio>(k: K, v: (typeof vazio)[K]) => setF((x) => ({ ...x, [k]: v }))
  const menor = ehMenor(f.nascimento)

  function validar(p: number) {
    const e: Record<string, string> = {}
    const req = (k: keyof typeof vazio, msg = 'Preencha este campo') => {
      if (!String(f[k] ?? '').trim()) e[k] = msg
    }
    if (p === 0 && disp.length === 0) e.disp = 'Marque pelo menos um horário em que você pode vir.'
    if (p === 1) {
      ;(['nome', 'nascimento', 'email', 'genero', 'renda', 'emergNome'] as const).forEach((k) => req(k))
      if (soDigitos(f.telefone).length < 10) e.telefone = 'Informe o telefone com DDD'
      if (soDigitos(f.emergTel).length < 10) e.emergTel = 'Informe o telefone com DDD'
      else if (soDigitos(f.emergTel) === soDigitos(f.telefone)) e.emergTel = 'Use um número diferente do seu'
      if (f.email && !/^\S+@\S+\.\S+$/.test(f.email)) e.email = 'E-mail inválido'
      if (menor) req('responsavel', 'Obrigatório para menores de 18 anos')
      if (!f.ehGran) e.ehGran = 'Escolha uma opção'
      if (f.ehGran === 'sim') (['curso', 'periodo', 'turno'] as const).forEach((k) => req(k))
      if (!f.foto) e.foto = 'Envie uma foto para o cadastro'
    }
    if (p === 2) {
      if (f.categorias.length === 0) e.categorias = 'Marque pelo menos um motivo'
      ;(['atendPsico', 'acompPsiq', 'temDiag', 'temMed', 'temEnc', 'urgencia'] as const).forEach((k) => req(k, 'Escolha uma opção'))
      if (f.temDiag === 'sim') req('diagnostico', 'Conte qual é o diagnóstico')
      if (f.temMed === 'sim') req('medicamento', 'Conte qual medicamento')
      if (f.temEnc === 'sim') req('encaminhamento', 'Conte quem encaminhou')
      if (f.categorias.includes('c17') && !f.motivo.trim()) e.motivo = 'Descreva o motivo'
    }
    if (p === 3 && !f.aceite) e.aceite = 'É preciso concordar para enviar'
    setErros(e)
    return Object.keys(e).length === 0
  }
  const avancar = () => validar(passo) && (setPasso(passo + 1), window.scrollTo(0, 0))

  function enviar() {
    if (!validar(3)) return
    const d: DadosInscricao = {
      nome: f.nome.trim(), nascimento: f.nascimento, telefone: f.telefone, email: f.email.trim(), genero: f.genero, renda: f.renda,
      emergNome: f.emergNome, emergTel: f.emergTel, categorias: f.categorias, motivo: f.motivo,
      atendPsico: f.atendPsico === 'sim', acompPsiq: f.acompPsiq === 'sim',
      diagnostico: f.temDiag === 'sim' ? f.diagnostico : null, medicamento: f.temMed === 'sim' ? f.medicamento : null,
      encaminhamento: f.temEnc === 'sim' ? f.encaminhamento : null, disponibilidade: disp,
      responsavel: menor ? f.responsavel : null, urgencia: (f.urgencia || 'media') as 'baixa',
      alunoGran: f.ehGran === 'sim' ? { curso: f.curso, periodo: f.periodo, turno: f.turno } : null, foto: f.foto,
    }
    inscreverPaciente(d)
    setEnviado(true)
    window.scrollTo(0, 0)
  }

  async function onFoto(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      set('foto', await reduzirFoto(file))
    } catch {
      setErros((x) => ({ ...x, foto: 'Não foi possível ler a imagem. Tente outra foto.' }))
    }
  }

  const SimNaoField = ({ k, label }: { k: 'atendPsico' | 'acompPsiq' | 'temDiag' | 'temMed' | 'temEnc' | 'ehGran'; label: string }) => (
    <fieldset className="field" style={{ border: 0, padding: 0, margin: 0 }}>
      <span>{label}</span>
      <div className="row">
        {(['sim', 'nao'] as const).map((v) => (
          <label key={v} className="check">
            <input type="radio" name={k} id={`${k}-${v}`} checked={f[k] === v} onChange={() => set(k, v)} /> {v === 'sim' ? 'Sim' : 'Não'}
          </label>
        ))}
      </div>
      {erros[k] && <span className="erro">{erros[k]}</span>}
    </fieldset>
  )

  if (enviado)
    return (
      <div className="public">
        <div className="public-inner">
          <TopoPublico />
          <div className="card stack">
            <span className="eyebrow">Inscrição recebida</span>
            <h1>Obrigado, {f.nome.split(' ')[0]}. Você entrou na fila de atendimento.</h1>
            <p>
              Quando houver um(a) estagiário(a) disponível em um dos horários que você marcou, a secretaria do Serviço-Escola vai mandar uma mensagem no WhatsApp <b>{f.telefone}</b> com o dia, o horário e a sala. Você terá 24 horas para confirmar.
            </p>
            <p className="muted">
              Dúvidas: {s.config.emailSep} · WhatsApp {s.config.whatsappSep}
            </p>
            <p className="aviso warn small">
              Se você está pensando em se machucar ou em tirar a própria vida, não espere pelo agendamento: ligue 188 (CVV, gratuito, 24 horas) ou 192 (SAMU), ou vá a um pronto-atendimento.
            </p>
            <div className="row">
              <Link className="btn" to="/">
                Voltar ao início
              </Link>
            </div>
          </div>
        </div>
      </div>
    )

  return (
    <div className="public">
      <div className="public-inner">
        <header className="stack" style={{ gap: 8 }}>
          <TopoPublico />
          <Link to="/" className="small" style={{ textDecoration: 'none', marginTop: 6 }}>
            ← Voltar ao início
          </Link>
          <h1>Inscrição para atendimento psicológico</h1>
          <p className="muted">
            Atendimento gratuito feito por estagiários do 9º e 10º período, com supervisão de professores psicólogos. Sessões de até 50 minutos, uma vez por semana, de segunda a sexta, das 17h às 21h.
          </p>
          <div className="steps" aria-label="Etapas">
            {PASSOS.map((p, i) => (
              <span key={p} className={i === passo ? 'on' : ''}>
                {i + 1}. {p}
              </span>
            ))}
          </div>
        </header>

        {passo === 0 && (
          <section className="card stack">
            <div>
              <h2>Quando você pode vir?</h2>
              <p className="muted">Marque todos os horários possíveis. Quanto mais opções, mais rápido encontramos um horário para você.</p>
            </div>
            <SlotGrid valor={disp} onChange={setDisp} idBase="disp" />
            <p className="small muted">{disp.length ? `${disp.length} horário(s): ${disp.sort().map(slotCurto).join(', ')}` : 'Nenhum horário marcado'}</p>
            {erros.disp && <p className="aviso crit small">{erros.disp}</p>}
          </section>
        )}

        {passo === 1 && (
          <section className="card stack">
            <h2>Seus dados</h2>
            <div className="grid2">
              <Field label="Nome completo" erro={erros.nome}>
                <input id="nome" type="text" value={f.nome} onChange={(e) => set('nome', e.target.value)} autoComplete="name" />
              </Field>
              <Field label="Data de nascimento" erro={erros.nascimento}>
                <input id="nascimento" type="date" value={f.nascimento} onChange={(e) => set('nascimento', e.target.value)} />
              </Field>
              <Field label="Telefone com WhatsApp" erro={erros.telefone} dica="Com DDD. É por aqui que vamos falar com você.">
                <input id="telefone" type="tel" value={f.telefone} onChange={(e) => set('telefone', e.target.value)} autoComplete="tel" placeholder="(41) 90000-0000" />
              </Field>
              <Field label="E-mail" erro={erros.email}>
                <input id="email" type="email" value={f.email} onChange={(e) => set('email', e.target.value)} autoComplete="email" />
              </Field>
              <Field label="Gênero" erro={erros.genero}>
                <select id="genero" value={f.genero} onChange={(e) => set('genero', e.target.value)}>
                  <option value="">Selecione</option>
                  {GENEROS.map((g) => (
                    <option key={g}>{g}</option>
                  ))}
                </select>
              </Field>
              <Field label="Renda familiar mensal" erro={erros.renda}>
                <select id="renda" value={f.renda} onChange={(e) => set('renda', e.target.value)}>
                  <option value="">Selecione</option>
                  {FAIXAS_RENDA.map((g) => (
                    <option key={g}>{g}</option>
                  ))}
                </select>
              </Field>
            </div>
            {menor && (
              <Field label="Nome do responsável legal" erro={erros.responsavel} dica="Você tem menos de 18 anos, então o responsável assina os documentos no primeiro atendimento.">
                <input id="responsavel" type="text" value={f.responsavel} onChange={(e) => set('responsavel', e.target.value)} />
              </Field>
            )}
            <h3>Contato de emergência</h3>
            <div className="grid2">
              <Field label="Nome do contato" erro={erros.emergNome}>
                <input id="emergNome" type="text" value={f.emergNome} onChange={(e) => set('emergNome', e.target.value)} />
              </Field>
              <Field label="Telefone do contato" erro={erros.emergTel} dica="Precisa ser diferente do seu telefone.">
                <input id="emergTel" type="tel" value={f.emergTel} onChange={(e) => set('emergTel', e.target.value)} placeholder="(41) 90000-0000" />
              </Field>
            </div>
            <SimNaoField k="ehGran" label="Você é aluno(a) do Gran?" />
            {f.ehGran === 'sim' && (
              <div className="grid2">
                <Field label="Curso" erro={erros.curso}>
                  <input id="curso" type="text" value={f.curso} onChange={(e) => set('curso', e.target.value)} />
                </Field>
                <Field label="Período" erro={erros.periodo}>
                  <input id="periodo" type="text" value={f.periodo} onChange={(e) => set('periodo', e.target.value)} placeholder="Ex.: 3º" />
                </Field>
                <Field label="Turno" erro={erros.turno}>
                  <select id="turno" value={f.turno} onChange={(e) => set('turno', e.target.value)}>
                    <option value="">Selecione</option>
                    <option>Manhã</option>
                    <option>Tarde</option>
                    <option>Noite</option>
                    <option>EAD</option>
                  </select>
                </Field>
              </div>
            )}
            <Field label="Foto para o cadastro" erro={erros.foto} dica="Uma foto do rosto, para a secretaria reconhecer você na recepção.">
              <div className="row">
                {f.foto && <img src={f.foto} alt="Prévia da foto" style={{ width: 64, height: 64, objectFit: 'cover', borderRadius: 8 }} />}
                <input id="foto" type="file" accept="image/*" onChange={onFoto} />
              </div>
            </Field>
          </section>
        )}

        {passo === 2 && (
          <section className="card stack">
            <div>
              <h2>O que te traz até aqui?</h2>
              <p className="muted">Marque o que mais combina com o que você está vivendo. Pode marcar mais de um.</p>
            </div>
            <Chips opcoes={s.categorias} valor={f.categorias} onChange={(v) => set('categorias', v)} />
            {erros.categorias && <span className="erro small" style={{ color: 'var(--crit)' }}>{erros.categorias}</span>}
            {f.categorias.some((c) => s.categorias.find((x) => x.id === c)?.triagem) && (
              <p className="aviso warn small">
                Obrigado por contar. Sua inscrição terá prioridade. Se você estiver em risco agora, ligue 188 (CVV, gratuito, 24 horas) ou 192 (SAMU).
              </p>
            )}
            <Field label="Conte com suas palavras (opcional)" erro={erros.motivo}>
              <textarea id="motivo" value={f.motivo} onChange={(e) => set('motivo', e.target.value)} />
            </Field>
            <div className="grid2">
              <SimNaoField k="atendPsico" label="Já fez atendimento psicológico?" />
              <SimNaoField k="acompPsiq" label="Já fez acompanhamento psiquiátrico?" />
              <SimNaoField k="temDiag" label="Tem algum diagnóstico (de qualquer origem)?" />
              <SimNaoField k="temMed" label="Usa algum medicamento?" />
              <SimNaoField k="temEnc" label="Foi encaminhado(a) por algum profissional ou instituição?" />
            </div>
            {f.temDiag === 'sim' && (
              <Field label="Qual diagnóstico?" erro={erros.diagnostico}>
                <input id="diagnostico" type="text" value={f.diagnostico} onChange={(e) => set('diagnostico', e.target.value)} />
              </Field>
            )}
            {f.temMed === 'sim' && (
              <Field label="Qual medicamento?" erro={erros.medicamento}>
                <input id="medicamento" type="text" value={f.medicamento} onChange={(e) => set('medicamento', e.target.value)} />
              </Field>
            )}
            {f.temEnc === 'sim' && (
              <Field label="Quem encaminhou?" erro={erros.encaminhamento} dica="Ex.: escola, UBS, Delegacia da Mulher, médico.">
                <input id="encaminhamento" type="text" value={f.encaminhamento} onChange={(e) => set('encaminhamento', e.target.value)} />
              </Field>
            )}
            <fieldset className="field" style={{ border: 0, padding: 0, margin: 0 }}>
              <span>Quanto você sente que precisa de atendimento agora?</span>
              <div className="row">
                {(
                  [
                    ['baixa', 'Posso esperar'],
                    ['media', 'Gostaria de começar logo'],
                    ['alta', 'Preciso com urgência'],
                  ] as const
                ).map(([v, t]) => (
                  <label key={v} className="check">
                    <input type="radio" name="urgencia" id={`urg-${v}`} checked={f.urgencia === v} onChange={() => set('urgencia', v)} /> {t}
                  </label>
                ))}
              </div>
              {erros.urgencia && <span className="erro">{erros.urgencia}</span>}
            </fieldset>
          </section>
        )}

        {passo === 3 && (
          <section className="card stack">
            <h2>Confira e envie</h2>
            <dl className="kv">
              <dt>Nome</dt>
              <dd>{f.nome}</dd>
              <dt>WhatsApp</dt>
              <dd>{f.telefone}</dd>
              <dt>Horários</dt>
              <dd>{disp.sort().map(slotCurto).join(', ')}</dd>
              <dt>Motivos</dt>
              <dd>{f.categorias.map((c) => s.categorias.find((x) => x.id === c)?.nome).join('; ')}</dd>
              {menor && (
                <>
                  <dt>Responsável</dt>
                  <dd>{f.responsavel}</dd>
                </>
              )}
            </dl>
            <label className="check">
              <input id="aceite" type="checkbox" checked={f.aceite} onChange={(e) => set('aceite', e.target.checked)} />
              <span>
                Autorizo o Serviço-Escola de Psicologia a guardar estes dados para organizar meu atendimento, conforme a LGPD. Os dados são vistos apenas pela equipe do serviço. No primeiro atendimento vou assinar o contrato, o TCLE e o termo LGPD.
              </span>
            </label>
            {erros.aceite && <span className="erro small" style={{ color: 'var(--crit)' }}>{erros.aceite}</span>}
          </section>
        )}

        <div className="row">
          {passo > 0 && (
            <button className="btn" onClick={() => setPasso(passo - 1)}>
              Voltar
            </button>
          )}
          <span className="spacer" />
          {passo < 3 ? (
            <button className="btn primary" onClick={avancar}>
              Continuar
            </button>
          ) : (
            <button className="btn primary" onClick={enviar}>
              Enviar inscrição
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
