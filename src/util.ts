import type { Slot } from './types'

export const DIAS = ['', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta']
export const DIAS_CURTOS = ['', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex']
/** Sessões de 50 min começando de hora em hora, dentro do funcionamento (17h às 21h). */
export const HORAS = [17, 18, 19, 20]

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4)

export const slot = (dia: number, hora: number): Slot => `${dia}-${hora}`
export const slotDia = (s: Slot) => Number(s.split('-')[0])
export const slotHora = (s: Slot) => Number(s.split('-')[1])
export const slotLabel = (s: Slot) => `${DIAS[slotDia(s)]}, ${slotHora(s)}h`
export const slotCurto = (s: Slot) => `${DIAS_CURTOS[slotDia(s)]} ${slotHora(s)}h`

/** Data local no formato YYYY-MM-DD. */
export function isoDate(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}
export function parseDate(s: string): Date {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d)
}
export function addDays(s: string, n: number): string {
  const d = parseDate(s)
  d.setDate(d.getDate() + n)
  return isoDate(d)
}
export const hoje = () => isoDate(new Date())
export const agoraISO = () => new Date().toISOString()

/** Dia da semana no padrão da grade (1 = seg ... 7 = dom). */
export function diaSemana(s: string): number {
  const w = parseDate(s).getDay()
  return w === 0 ? 7 : w
}
/** Próxima data (a partir de `desde`, inclusive) que cai no dia da semana pedido. */
export function proximaData(dia: number, desde: string): string {
  let d = desde
  for (let i = 0; i < 7; i++) {
    if (diaSemana(d) === dia) return d
    d = addDays(d, 1)
  }
  return d
}
/** Segunda-feira da semana de uma data. */
export function inicioSemana(s: string): string {
  return addDays(s, 1 - diaSemana(s))
}

export function fmtData(s?: string): string {
  if (!s) return '—'
  const d = s.length > 10 ? new Date(s) : parseDate(s)
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' })
}
export function fmtDataCurta(s: string): string {
  return parseDate(s).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })
}
export function fmtDataHora(s?: string): string {
  if (!s) return '—'
  return new Date(s).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })
}

export function idade(nascimento: string): number {
  const n = parseDate(nascimento)
  const h = new Date()
  let a = h.getFullYear() - n.getFullYear()
  const m = h.getMonth() - n.getMonth()
  if (m < 0 || (m === 0 && h.getDate() < n.getDate())) a--
  return a
}
export const ehMenor = (nascimento: string) => !!nascimento && idade(nascimento) < 18

/** Semestre letivo de uma data: "2026.2". */
export function semestre(s: string): string {
  const d = parseDate(s)
  return `${d.getFullYear()}.${d.getMonth() < 6 ? 1 : 2}`
}

export const soDigitos = (t: string) => t.replace(/\D/g, '')
export function fmtTelefone(t: string): string {
  const d = soDigitos(t)
  if (d.length === 11) return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`
  if (d.length === 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`
  return t
}
/** Link de conversa do WhatsApp com a mensagem já escrita (gratuito, sem API). */
export function linkWhatsapp(telefone: string, texto: string): string {
  let d = soDigitos(telefone)
  if (d.length <= 11) d = '55' + d
  return `https://wa.me/${d}?text=${encodeURIComponent(texto)}`
}

export const primeiroNome = (n: string) => n.trim().split(/\s+/)[0] ?? n

export const FAIXAS_RENDA = [
  'Até R$ 1.000',
  'De R$ 1.000 a R$ 2.000',
  'De R$ 2.000 a R$ 3.000',
  'De R$ 3.000 a R$ 4.000',
  'De R$ 4.000 a R$ 5.000',
  'Acima de R$ 5.000',
]
/** Formulário público de inscrição (Google Forms) criado em 02/12/2026. Pode ser trocado em Configurações > Geral. */
export const FORMULARIO_PADRAO = 'https://docs.google.com/forms/d/e/1FAIpQLSdHUHswOv6JR-sCtseu5ujmd22lpDvZCaNkfNEEuxElCiyP-g/viewform'
/** Link do formulário em uso: o da configuração ou o padrão. Vazio = página de inscrição do próprio sistema. */
export const linkFormulario = (c: { formularioUrl?: string }) => {
  const u = c.formularioUrl ?? FORMULARIO_PADRAO
  return /^https:\/\//i.test(u) ? u : '' // só endereços https (evita links "javascript:")
}

export const GENEROS = ['Feminino', 'Masculino', 'Não binário', 'Outro', 'Prefiro não informar']
