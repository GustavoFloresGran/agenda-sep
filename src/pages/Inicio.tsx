import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { entrar, useStore } from '../store'
import { TopoPublico } from '../ui'
import { linkFormulario } from '../util'

export default function Inicio() {
  const s = useStore()
  const nav = useNavigate()
  const [email, setEmail] = useState('')
  const [erro, setErro] = useState('')

  function acessar(e: React.FormEvent) {
    e.preventDefault()
    const u = s.usuarios.find((x) => x.email.toLowerCase() === email.trim().toLowerCase() && x.ativo)
    if (!u) return setErro('Este e-mail não tem acesso. Peça à Secretária para liberar seu acesso.')
    entrar(u)
    nav(u.papel === 'aluno' ? '/aluno' : '/admin')
  }
  const atalho = (id: string) => {
    const u = s.usuarios.find((x) => x.id === id)!
    entrar(u)
    nav(u.papel === 'aluno' ? '/aluno' : '/admin')
  }

  return (
    <div className="public">
      <div className="public-inner">
        <header className="stack" style={{ gap: 18 }}>
          <TopoPublico />
          <div>
            <h1>Atendimento psicológico gratuito para a comunidade</h1>
            <p className="muted">Rua Luiz Parigot de Souza, 961, Portão, Curitiba · segunda a sexta, das 17h às 21h</p>
          </div>
        </header>

        <div className="home-cards">
          {(() => {
            const conteudo = (
              <>
                <span className="eyebrow">Para a comunidade</span>
                <h2>Quero atendimento psicológico</h2>
                <p className="muted">Escolha os dias e horários em que pode vir e preencha a inscrição. Não precisa criar conta.</p>
                <span className="btn primary" style={{ alignSelf: 'flex-start' }}>
                  Fazer inscrição
                </span>
              </>
            )
            return linkFormulario(s.config) ? (
              <a href={linkFormulario(s.config)} className="card home-card" target="_blank" rel="noreferrer">
                {conteudo}
              </a>
            ) : (
              <Link to="/agendar" className="card home-card">
                {conteudo}
              </Link>
            )
          })()}

          <form className="card home-card" onSubmit={acessar}>
            <span className="eyebrow">Equipe e estagiários</span>
            <h2>Acesso ao sistema</h2>
            <label className="field">
              <span>E-mail institucional</span>
              <input id="login-email" type="email" value={email} onChange={(e) => (setEmail(e.target.value), setErro(''))} placeholder="nome@gran.edu.br" />
            </label>
            {erro && <p className="small" style={{ color: 'var(--crit)' }}>{erro}</p>}
            <button className="btn primary" style={{ alignSelf: 'flex-start' }}>
              Entrar
            </button>
            <p className="small muted">Na versão final, o acesso é pelo botão “Entrar com Google” da conta institucional.</p>
          </form>
        </div>

        <div className="card stack" style={{ gap: 10 }}>
          <div className="demo-bar">
            <b>Versão de testes.</b> Todos os dados são fictícios e ficam só neste navegador.
          </div>
          <p className="small muted">Entrar direto como:</p>
          <div className="row">
            <button className="btn" onClick={() => atalho('us1')}>
              Secretária
            </button>
            {s.usuarios
              .filter((u) => u.papel === 'aluno')
              .slice(0, 3)
              .map((u) => (
                <button key={u.id} className="btn" onClick={() => atalho(u.id)}>
                  Aluno: {u.nome.split(' ')[0]}
                </button>
              ))}
          </div>
        </div>
      </div>
    </div>
  )
}
