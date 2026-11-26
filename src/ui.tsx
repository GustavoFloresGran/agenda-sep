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

/** Logo Gran (versão positiva). O vermelho fica fixo; o restante segue a tinta do tema (marinho no claro, branco no escuro). */
export function LogoGran({ className = 'logo-gran' }: { className?: string }) {
  const ink = 'var(--logo-ink)'
  return (
    <svg className={className} viewBox="0 0 281 74" role="img" aria-label="Gran" xmlns="http://www.w3.org/2000/svg">
      <path d="M265.812 5.18696V52.7185L240.127 9.27864L239.35 7.99414L239.345 8.00095C237.098 4.50473 233.538 2.99055 229.067 2.99055C223.455 2.99055 218.454 6.70794 218.454 13.0964V69.6484H232.64V22.1151C241.461 37.0238 250.281 51.9325 259.102 66.8395L259.107 66.8327C261.354 70.329 264.914 71.8431 269.386 71.8431C274.999 71.8431 280 68.1257 280 61.7373V5.18696H265.813H265.812Z" fill={ink} />
      <path d="M176.928 2.98885C161.014 2.98885 154.244 10.1718 150.816 30.5231L144.309 69.6467H158.465L161.484 51.1806H192.284L195.303 69.6467H209.459L202.953 30.5231C199.525 10.1718 192.754 2.98885 176.928 2.98885ZM163.565 38.9957L164.883 30.9841C166.73 20.1178 169.719 16.3425 176.928 16.3425C184.137 16.3425 187.039 20.1178 188.886 30.9841L190.205 38.9957H163.565Z" fill={ink} />
      <path d="M19.2513 25.0397L19.2581 25.0295C23.2588 18.721 30.3964 15.2333 38.3587 15.7199C46.2801 16.1945 52.9236 20.4648 56.1559 27.1459H66.8222V16.6471C60.2401 7.08393 49.2006 1 37.1609 1C37.1098 1 37.0587 1 37.0058 1C21.0557 1 6.85377 11.669 2.45603 26.9656L2.40321 27.1476H18.0074C18.3891 26.411 18.8066 25.7015 19.2513 25.0397Z" fill="#DD303E" />
      <path d="M66.8227 34.3698H33.1368V46.5529H54.0623V50.5C48.753 58.7736 39.5025 60.8254 31.8163 58.7838C22.6613 56.3509 13.7755 47.749 15.8985 34.6114L15.9394 34.3732H1.23826L1.21952 34.5025C0.0796142 44.4246 3.41583 54.5322 10.3728 62.2341C17.3111 69.9138 27.0539 73.1191 37.0779 72.9966C37.2057 72.9966 37.3335 72.9983 37.4613 72.9983C45.7865 72.9983 50.8573 68.3027 54.064 65.4461V69.6501H66.8244V34.3732L66.8227 34.3698Z" fill={ink} />
      <path d="M137.374 26.3616C137.374 12.7323 131.308 5.18526 117.767 5.18526H79.5491V69.6467H93.705V46.5547H107.863L121.652 69.6467H137.374L122.163 45.8809C132.714 43.579 137.374 37.7809 137.374 26.3633V26.3616ZM114.082 34.3698H93.7067V17.3718H114.082C119.269 17.3718 123.22 20.7149 123.22 25.8717C123.22 31.0284 119.27 34.3715 114.082 34.3715V34.3698Z" fill={ink} />
    </svg>
  )
}

/** Símbolo "G" do Gran (sempre sobre fundo claro). */
export function SimboloG() {
  return (
    <svg viewBox="0 0 45.5 50.2" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
      <path d="M12.6149 16.7616L12.6196 16.7545C15.3848 12.3559 20.318 9.92409 25.8212 10.2634C31.2962 10.5943 35.8879 13.5718 38.1219 18.2301H45.4941V10.9099C40.9448 4.242 33.3147 0 24.9933 0C24.958 0 24.9227 0 24.8862 0C13.8621 0 4.04625 7.43891 1.00671 18.1044L0.970197 18.2313H11.7552C12.019 17.7177 12.3076 17.223 12.6149 16.7616Z" fill="#DD303E" />
      <path d="M45.4941 23.2669H22.2117V31.7616H36.6746V34.5137C33.005 40.2824 26.6115 41.713 21.299 40.2895C14.9714 38.5932 8.82992 32.5955 10.2973 23.4354L10.3256 23.2693H0.164676L0.151722 23.3594C-0.636135 30.2776 1.66973 37.3251 6.47813 42.6952C11.2736 48.0499 18.0074 50.2847 24.9356 50.1993C25.024 50.1993 25.1123 50.2005 25.2006 50.2005C30.9547 50.2005 34.4594 46.9265 36.6758 44.9348V47.866H45.4953V23.2693L45.4941 23.2669Z" fill="#0D134C" />
    </svg>
  )
}

/** Cabeçalho das páginas públicas: logo do Gran + nome do serviço. */
export function TopoPublico() {
  return (
    <div className="public-top">
      <LogoGran />
      <span className="sep-nome">
        Serviço-Escola
        <br />
        de Psicologia
      </span>
    </div>
  )
}
