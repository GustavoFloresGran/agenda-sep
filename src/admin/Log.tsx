import { useState } from 'react'
import { useStore } from '../store'
import { fmtDataHora } from '../util'

export default function Log() {
  const s = useStore()
  const [q, setQ] = useState('')
  const lista = s.logs.filter((l) => `${l.usuario} ${l.acao} ${l.alvo}`.toLowerCase().includes(q.toLowerCase()))
  return (
    <>
      <div className="page-h">
        <div>
          <h1>Log de acesso</h1>
          <p className="sub">Quem abriu e quem alterou cada cadastro. Guardado por causa da LGPD e de fiscalizações do CRP.</p>
        </div>
      </div>
      <input id="busca-log" type="text" placeholder="Filtrar por pessoa, ação ou cadastro" value={q} onChange={(e) => setQ(e.target.value)} style={{ maxWidth: 360 }} />
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Quando</th>
              <th>Quem</th>
              <th>Ação</th>
              <th>Cadastro</th>
            </tr>
          </thead>
          <tbody>
            {lista.length === 0 && (
              <tr>
                <td colSpan={4} className="vazio">
                  Nenhum registro ainda. Abrir um cadastro ou registrar uma sessão cria uma linha aqui.
                </td>
              </tr>
            )}
            {lista.slice(0, 300).map((l) => (
              <tr key={l.id}>
                <td className="num small">{fmtDataHora(l.em)}</td>
                <td>{l.usuario}</td>
                <td>{l.acao}</td>
                <td>{l.alvo}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}
