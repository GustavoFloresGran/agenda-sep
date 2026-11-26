import { useState } from 'react'
import { marcarMensagem } from '../actions'
import { useStore } from '../store'
import { Badge, copiar } from '../ui'
import { fmtDataHora, fmtTelefone, linkWhatsapp } from '../util'

export default function Mensagens() {
  const s = useStore()
  const [aba, setAba] = useState<'pendentes' | 'enviadas'>('pendentes')
  const lista = s.mensagens.filter((m) => (aba === 'pendentes' ? !m.enviada : m.enviada))
  return (
    <>
      <div className="page-h">
        <div>
          <h1>Mensagens</h1>
          <p className="sub">
            WhatsApp e e-mails gerados pelo sistema. Na fase de testes o envio é manual: abra a conversa ou copie o texto e marque como enviada. Com a API oficial do WhatsApp e o e-mail institucional configurados, o envio passa a ser automático.
          </p>
        </div>
      </div>
      <div className="tabs" role="tablist">
        <button role="tab" aria-selected={aba === 'pendentes'} onClick={() => setAba('pendentes')}>
          Para enviar ({s.mensagens.filter((m) => !m.enviada).length})
        </button>
        <button role="tab" aria-selected={aba === 'enviadas'} onClick={() => setAba('enviadas')}>
          Enviadas
        </button>
      </div>
      {lista.length === 0 && <p className="vazio card">{aba === 'pendentes' ? 'Nenhuma mensagem para enviar.' : 'Nenhuma mensagem enviada ainda.'}</p>}
      <div className="stack" style={{ gap: 10 }}>
        {lista.map((m) => (
          <article key={m.id} className="card stack" style={{ gap: 8 }}>
            <div className="row">
              <Badge tom={m.canal === 'whatsapp' ? 'ok' : 'info'}>{m.canal === 'whatsapp' ? 'WhatsApp' : 'E-mail'}</Badge>
              <b>{m.nomePara}</b>
              <span className="small muted num">{m.canal === 'whatsapp' ? fmtTelefone(m.para) : m.para}</span>
              <span className="spacer" />
              <span className="small muted num">{fmtDataHora(m.em)}</span>
            </div>
            {m.assunto && (
              <p className="small">
                <b>Assunto:</b> {m.assunto}
              </p>
            )}
            <p style={{ whiteSpace: 'pre-wrap' }} className="small">
              {m.texto}
            </p>
            <div className="row">
              {m.canal === 'whatsapp' ? (
                <a className="btn primary sm" href={linkWhatsapp(m.para, m.texto)} target="_blank" rel="noreferrer" onClick={() => marcarMensagem(m.id)}>
                  Abrir no WhatsApp
                </a>
              ) : (
                <button className="btn primary sm" onClick={() => (copiar(`${m.assunto ?? ''}\n\n${m.texto}`), marcarMensagem(m.id))}>
                  Copiar e-mail
                </button>
              )}
              <button className="btn sm" onClick={() => copiar(m.texto)}>
                Copiar texto
              </button>
              <button className="btn ghost sm" onClick={() => marcarMensagem(m.id, !m.enviada)}>
                {m.enviada ? 'Voltar para pendentes' : 'Marcar como enviada'}
              </button>
            </div>
          </article>
        ))}
      </div>
    </>
  )
}
