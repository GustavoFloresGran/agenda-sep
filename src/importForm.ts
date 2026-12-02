// Importação das respostas do Google Forms (planilha baixada em CSV).
// Tudo roda no navegador da Secretária: o arquivo não é enviado para nenhum servidor.
// Os títulos abaixo precisam ser iguais aos do formulário (google/criar-formulario.gs).
import type { DadosInscricao } from './actions'
import type { Categoria, Slot, Urgencia } from './types'
import { DIAS, ehMenor, isoDate, slot, soDigitos } from './util'

export const T = {
  carimbo: 'Carimbo de data/hora',
  horarios: 'Quando você pode vir?',
  nome: 'Nome completo',
  nascimento: 'Data de nascimento',
  telefone: 'Telefone com WhatsApp',
  email: 'E-mail',
  genero: 'Gênero',
  renda: 'Renda familiar mensal',
  emergNome: 'Contato de emergência: nome',
  emergTel: 'Contato de emergência: telefone',
  menor: 'Você tem menos de 18 anos?',
  responsavel: 'Nome do responsável legal',
  gran: 'Você é aluno(a) do Gran?',
  curso: 'Curso',
  periodo: 'Período',
  turno: 'Turno',
  categorias: 'O que te traz até aqui?',
  motivo: 'Conte com suas palavras',
  atendPsico: 'Já fez atendimento psicológico?',
  acompPsiq: 'Já fez acompanhamento psiquiátrico?',
  diagnostico: 'Tem algum diagnóstico?',
  medicamento: 'Usa algum medicamento?',
  encaminhamento: 'Foi encaminhado(a) por algum profissional ou instituição?',
  urgencia: 'Quanto você sente que precisa de atendimento agora?',
  aceite: 'Autorização (LGPD)',
} as const

const URGENCIAS: Record<string, Urgencia> = {
  'posso esperar': 'baixa',
  'gostaria de começar logo': 'media',
  'preciso com urgência': 'alta',
}

/** Lê CSV (vírgula ou ponto e vírgula), com campos entre aspas e quebras de linha dentro das respostas. */
export function lerCSV(texto: string): string[][] {
  const t = texto.replace(/^\uFEFF/, '')
  const primeira = t.split(/\r?\n/, 1)[0] ?? ''
  const sep = (primeira.match(/;/g)?.length ?? 0) > (primeira.match(/,/g)?.length ?? 0) ? ';' : ','
  const linhas: string[][] = []
  let linha: string[] = []
  let campo = ''
  let aspas = false
  for (let i = 0; i < t.length; i++) {
    const c = t[i]
    if (aspas) {
      if (c === '"' && t[i + 1] === '"') {
        campo += '"'
        i++
      } else if (c === '"') aspas = false
      else campo += c
    } else if (c === '"') aspas = true
    else if (c === sep) {
      linha.push(campo)
      campo = ''
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && t[i + 1] === '\n') i++
      linha.push(campo)
      linhas.push(linha)
      linha = []
      campo = ''
    } else campo += c
  }
  if (campo !== '' || linha.length) {
    linha.push(campo)
    linhas.push(linha)
  }
  return linhas.filter((l) => l.some((x) => x.trim() !== ''))
}

/** Datas do Google: "02/12/2026", "02/12/2026 14:58:01", "2026-12-02" ou "12/02/2026" (planilha em inglês). */
function lerData(v: string): { data: string; hora: string } | null {
  const s = v.trim()
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?)?/)
  if (m) return montar(+m[1], +m[2], +m[3], m[4], m[5], m[6])
  m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{2})(?::(\d{2}))?)?/)
  if (!m) return null
  let [d, mes] = [+m[1], +m[2]]
  if (mes > 12 && d <= 12) [d, mes] = [mes, d] // formato americano
  return montar(+m[3], mes, d, m[4], m[5], m[6])
}
function montar(a: number, mes: number, d: number, h?: string, mi?: string, se?: string) {
  if (mes < 1 || mes > 12 || d < 1 || d > 31) return null
  const dt = new Date(a, mes - 1, d, Number(h ?? 0), Number(mi ?? 0), Number(se ?? 0))
  if (dt.getMonth() !== mes - 1) return null
  return { data: isoDate(dt), hora: dt.toISOString() }
}

const simNao = (v: string) => v.trim().toLowerCase().startsWith('s')
const norm = (v: string) => v.trim().toLowerCase()

export interface LinhaImportada {
  linha: number
  origemId: string
  entrada: string
  dados: DadosInscricao | null
  /** Impedem a importação. */
  erros: string[]
  /** Importa, mas a Secretária deve conferir. */
  avisos: string[]
}

/** Aceita o texto do CSV ou as linhas já lidas da planilha (painel no Apps Script). */
export function interpretar(texto: string | string[][], categorias: Categoria[]): { linhas: LinhaImportada[]; faltando: string[] } {
  const todas = typeof texto === 'string' ? lerCSV(texto) : texto.map((l) => l.map(String))
  // Ignora linhas antes do cabeçalho (ex.: "## Sheet name: ..." em algumas exportações).
  const ini = todas.findIndex((l) => l.some((h) => h.trim() === T.carimbo))
  const [cab, ...corpo] = ini >= 0 ? todas.slice(ini) : todas
  if (!cab) return { linhas: [], faltando: ['arquivo vazio'] }
  const col = (titulo: string) => cab.findIndex((h) => h.trim() === titulo)
  const obrigatorias = [T.carimbo, T.nome, T.nascimento, T.telefone, T.categorias]
  const faltando: string[] = obrigatorias.filter((t) => col(t) < 0)
  if (!cab.some((h) => h.startsWith(T.horarios))) faltando.push(T.horarios)
  if (faltando.length) return { linhas: [], faltando }

  const colsHorario = cab
    .map((h, i) => ({ i, dia: DIAS.indexOf((h.match(/\[(.+)\]\s*$/)?.[1] ?? '').trim()) }))
    .filter((x) => cab[x.i].startsWith(T.horarios) && x.dia > 0)

  const linhas = corpo.map((r, k): LinhaImportada => {
    const v = (titulo: string) => {
      const i = col(titulo)
      return i >= 0 ? (r[i] ?? '').trim() : ''
    }
    const erros: string[] = []
    const avisos: string[] = []
    const carimbo = lerData(v(T.carimbo))
    const telefone = v(T.telefone)
    const origemId = `${v(T.carimbo)}|${soDigitos(telefone)}`

    const nome = v(T.nome)
    if (!nome) erros.push('Sem nome')
    if (soDigitos(telefone).length < 10) erros.push('Telefone sem DDD ou incompleto')
    const nasc = lerData(v(T.nascimento))
    if (!nasc) erros.push('Data de nascimento inválida')
    if (col(T.aceite) >= 0 && !v(T.aceite)) erros.push('Sem autorização LGPD')

    const disponibilidade: Slot[] = []
    for (const c of colsHorario)
      for (const h of (r[c.i] ?? '').matchAll(/(\d{1,2})\s*h/g)) {
        const hora = Number(h[1])
        if (hora >= 17 && hora <= 20) disponibilidade.push(slot(c.dia, hora))
      }
    if (!disponibilidade.length) avisos.push('Não marcou horários')

    // Os nomes das categorias têm vírgulas, então a resposta é comparada por nome, não dividida.
    let resto = v(T.categorias)
    const cats: string[] = []
    for (const c of [...categorias].sort((a, b) => b.nome.length - a.nome.length))
      if (resto.includes(c.nome)) {
        cats.push(c.id)
        resto = resto.replace(c.nome, '')
      }
    if (resto.replace(/[,;\s]/g, '')) avisos.push(`Motivo não reconhecido: "${resto.replace(/^[,;\s]+|[,;\s]+$/g, '')}"`)
    if (!cats.length) erros.push('Nenhum motivo reconhecido')

    const menor = nasc ? ehMenor(nasc.data) : false
    const responsavel = v(T.responsavel)
    if (menor && !responsavel) avisos.push('Menor de idade sem responsável informado')
    if (nasc && !menor && simNao(v(T.menor))) avisos.push('Disse ter menos de 18, mas a data indica maior de idade')
    const emergTel = v(T.emergTel)
    if (soDigitos(emergTel) && soDigitos(emergTel) === soDigitos(telefone)) avisos.push('Contato de emergência com o mesmo telefone')

    const gran = simNao(v(T.gran))
    const urg = URGENCIAS[norm(v(T.urgencia))]
    if (!urg) avisos.push('Urgência não informada (ficou média)')
    const texto = (t: string) => {
      const x = v(t)
      return x && !/^(n[aã]o|nenhum|nenhuma|-)$/i.test(x) ? x : null
    }

    const dados: DadosInscricao | null =
      erros.length === 0
        ? {
            nome,
            nascimento: nasc!.data,
            telefone,
            email: v(T.email),
            genero: v(T.genero),
            renda: v(T.renda),
            emergNome: v(T.emergNome),
            emergTel,
            categorias: cats,
            motivo: v(T.motivo),
            atendPsico: simNao(v(T.atendPsico)),
            acompPsiq: simNao(v(T.acompPsiq)),
            diagnostico: texto(T.diagnostico),
            medicamento: texto(T.medicamento),
            encaminhamento: texto(T.encaminhamento),
            disponibilidade,
            responsavel: menor ? responsavel || null : null,
            urgencia: urg ?? 'media',
            alunoGran: gran ? { curso: v(T.curso), periodo: v(T.periodo), turno: v(T.turno) } : null,
            foto: null,
          }
        : null
    return { linha: k + 2, origemId, entrada: carimbo?.hora ?? new Date().toISOString(), dados, erros, avisos }
  })
  return { linhas, faltando: [] }
}

/** CSV fictício no mesmo formato da planilha do Forms, para testar sem o Google. */
export function exemploCSV(): string {
  const cab = [
    T.carimbo,
    ...DIAS.slice(1).map((d) => `${T.horarios} [${d}]`),
    T.nome, T.nascimento, T.telefone, T.email, T.genero, T.renda, T.emergNome, T.emergTel, T.menor,
    T.responsavel, T.gran, T.curso, T.periodo, T.turno, T.categorias, T.motivo, T.atendPsico, T.acompPsiq,
    T.diagnostico, T.medicamento, T.encaminhamento, T.urgencia, T.aceite,
  ]
  const aceite = 'Autorizo o Serviço-Escola de Psicologia a guardar estes dados...'
  const linhas = [
    ['01/12/2026 09:14:22', '18h, 19h', '', '18h', '', '17h', 'Mariana Teste da Silva (exemplo)', '12/04/1996', '(41) 90000-1111', 'mariana@exemplo.com', 'Feminino', 'De R$ 1.000 a R$ 2.000', 'João (exemplo)', '(41) 90000-2222', 'Não', '', 'Não', '', '', '', 'Ansiedade, nervosismo ou crises de pânico, Problemas de sono', 'Não consigo dormir antes das provas.', 'Não', 'Não', '', '', '', 'Gostaria de começar logo', aceite],
    ['01/12/2026 10:02:05', '', '17h', '', '17h, 18h', '', 'Pedro Exemplo Souza', '03/08/2013', '(41) 90000-3333', 'familia.souza@exemplo.com', 'Masculino', 'Até R$ 1.000', 'Carla Souza (exemplo)', '(41) 90000-4444', 'Sim', 'Carla Souza (exemplo)', 'Não', '', '', '', 'Comportamento da criança ou do adolescente (birras, agressividade), Dificuldades escolares', 'A escola pediu avaliação.', 'Não', 'Não', '', '', 'Escola municipal', 'Gostaria de começar logo', aceite],
    ['02/12/2026 08:40:51', '19h, 20h', '19h, 20h', '', '', '', 'Ana Exemplo Rocha', '21/01/2001', '41 90000-5555', 'ana.r@exemplo.com', 'Prefiro não informar', 'De R$ 2.000 a R$ 3.000', 'Lúcia (exemplo)', '41 90000-6666', 'Não', '', 'Sim', 'Direito', '5º', 'Noite', 'Tristeza, desânimo ou depressão, Pensamentos de morte ou de se machucar', '', 'Sim', 'Sim', 'Depressão', 'Sertralina', '', 'Preciso com urgência', aceite],
    ['02/12/2026 11:20:00', '', '', '', '', '', 'Linha com problema (exemplo)', '31/02/1990', '4199', '', '', '', '', '', 'Não', '', 'Não', '', '', '', 'Medos e fobias', '', 'Não', 'Não', '', '', '', '', ''],
  ]
  const q = (x: string) => (/[",\n;]/.test(x) ? `"${x.replace(/"/g, '""')}"` : x)
  return [cab, ...linhas].map((l) => l.map(q).join(',')).join('\r\n')
}
