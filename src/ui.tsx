import { useEffect, useState, type ReactNode } from 'react'
import type { Paciente, Sessao, Slot } from './types'
import { ROTULO_STATUS_PACIENTE, ROTULO_STATUS_SESSAO, ROTULO_URGENCIA } from './rules'
import { DIAS_CURTOS, HORAS, slot } from './util'

export function Badge({ tom, children }: { tom?: 'ok' | 'warn' | 'crit' | 'info' | 'accent'; children: ReactNode }) {
  return <span className={`badge ${tom ?? ''}`}>{children}</span>
}

const TOM_PACIENTE = { fila: 'info', aguardando: 'warn', atendimento: 'ok', desabilitado: 'crit', encerrado: undefined } as const
export const StatusPaciente = ({ s }: { s: Paciente['status'] }) => <Badge tom={TOM_PACIENTE[s]}>{ROTULO_STATUS_PACIENTE[s]}</Badge>

const TOM_SESSAO = { agendada: 'info', confirmada: 'ok', cancelada: undefined, realizada: 'accent', falta_paciente: 'crit', falta_aluno: 'crit' } as const
export const StatusSessao = ({ x }: { x: Sessao }) => (
  <Badge tom={TOM_SESSAO[x.status]}>
    {ROTULO_STATUS_SESSAO[x.status]}
    {x.justificada ? ' (justificada)' : ''}
  </Badge>
)
export const Urgencia = ({ u }: { u: Paciente['urgencia'] }) => (
  <Badge tom={u === 'alta' ? 'crit' : u === 'media' ? 'warn' : undefined}>Urgência {ROTULO_URGENCIA[u].toLowerCase()}</Badge>
)

export function Avatar({ nome, foto, lg }: { nome: string; foto?: string | null; lg?: boolean }) {
  const ini = nome
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase()
  return <div className={`avatar ${lg ? 'lg' : ''}`}>{foto ? <img src={foto} alt="" /> : ini}</div>
}

export function Score({ v }: { v: number }) {
  return <span className={`score ${v >= 70 ? 'hi' : v >= 40 ? 'mid' : ''}`}>{v}</span>
}

/** Grade seg–sex × 17h–20h. `marcados` destaca horários (ex.: disponibilidade do outro lado). */
export function SlotGrid({
  valor,
  onChange,
  marcados,
  somenteLeitura,
  idBase = 'grade',
}: {
  valor: Slot[]
  onChange?: (v: Slot[]) => void
  marcados?: Slot[]
  somenteLeitura?: boolean
  idBase?: string
}) {
  const alterna = (s: Slot) => onChange?.(valor.includes(s) ? valor.filter((x) => x !== s) : [...valor, s])
  return (
    <div className="slotgrid" role="group" aria-label="Dias e horários">
      <span />
      {[1, 2, 3, 4, 5].map((d) => (
        <span key={d} className="hd">
          {DIAS_CURTOS[d]}
        </span>
      ))}
      {HORAS.map((h) => (
        <Linha key={h} h={h} valor={valor} marcados={marcados} alterna={alterna} somenteLeitura={somenteLeitura} idBase={idBase} />
      ))}
    </div>
  )
}
function Linha({ h, valor, marcados, alterna, somenteLeitura, idBase }: { h: number; valor: Slot[]; marcados?: Slot[]; alterna: (s: Slot) => void; somenteLeitura?: boolean; idBase: string }) {
  return (
    <>
      <span className="hr">
        {h}h–{h}h50
      </span>
      {[1, 2, 3, 4, 5].map((d) => {
        const s = slot(d, h)
        const on = valor.includes(s)
        const marc = marcados?.includes(s)
        return (
          <button
            key={s}
            id={`${idBase}-${s}`}
            type="button"
            className={`slot ${!on && marc ? 'marcado' : ''}`}
            aria-pressed={on}
            disabled={somenteLeitura}
            onClick={() => alterna(s)}
            aria-label={`${DIAS_CURTOS[d]} ${h}h`}
          >
            {on ? '✓' : marc ? '•' : ''}
          </button>
        )
      })}
    </>
  )
}

export function Chips<T extends string>({ opcoes, valor, onChange, neg }: { opcoes: { id: T; nome: string }[]; valor: T[]; onChange: (v: T[]) => void; neg?: boolean }) {
  return (
    <div className="chips">
      {opcoes.map((o) => (
        <button
          key={o.id}
          type="button"
          className={`chip ${neg ? 'neg' : ''}`}
          aria-pressed={valor.includes(o.id)}
          onClick={() => onChange(valor.includes(o.id) ? valor.filter((x) => x !== o.id) : [...valor, o.id])}
        >
          {o.nome}
        </button>
      ))}
    </div>
  )
}

export function Modal({ titulo, onClose, children, wide }: { titulo: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  useEffect(() => {
    const f = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', f)
    return () => window.removeEventListener('keydown', f)
  }, [onClose])
  return (
    <div className="modal-bg" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`modal ${wide ? 'wide' : ''}`} role="dialog" aria-modal="true" aria-label={titulo}>
        <div className="row">
          <h2>{titulo}</h2>
          <span className="spacer" />
          <button className="btn ghost sm" onClick={onClose} aria-label="Fechar">
            Fechar
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

let mostrarToast: (t: string) => void = () => {}
export const toast = (t: string) => mostrarToast(t)
export function ToastHost() {
  const [t, setT] = useState<string | null>(null)
  useEffect(() => {
    let h: number
    mostrarToast = (x) => {
      setT(x)
      clearTimeout(h)
      h = window.setTimeout(() => setT(null), 3200)
    }
  }, [])
  return t ? (
    <div className="toast" role="status">
      {t}
    </div>
  ) : null
}

export function Field({ label, children, dica, erro }: { label: string; children: ReactNode; dica?: string; erro?: string }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
      {dica && <small>{dica}</small>}
      {erro && <span className="erro">{erro}</span>}
    </label>
  )
}

export async function copiar(texto: string) {
  try {
    await navigator.clipboard.writeText(texto)
    toast('Texto copiado')
  } catch {
    toast('Não foi possível copiar. Selecione o texto e copie manualmente.')
  }
}
