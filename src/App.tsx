import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import Agenda from './admin/Agenda'
import Casos from './admin/Casos'
import Compat from './admin/Compat'
import Config from './admin/Config'
import { Alunos, Supervisores } from './admin/Equipe'
import Fila from './admin/Fila'
import Importar from './admin/Importar'
import CadastrosAlunos from './admin/CadastrosAlunos'
import AdminLayout from './admin/Layout'
import Log from './admin/Log'
import Mensagens from './admin/Mensagens'
import { PacienteDetalhe, Pacientes } from './admin/Pacientes'
import Painel from './admin/Painel'
import PainelAluno from './aluno/PainelAluno'
import Agendar from './pages/Agendar'
import Inicio from './pages/Inicio'
import Portao from './Portao'
import { ToastHost } from './ui'

// HashRouter: funciona no GitHub Pages sem configuração de servidor.
export default function App() {
  return (
    <HashRouter>
      <Portao>
      <Routes>
        <Route path="/" element={<Inicio />} />
        <Route path="/agendar" element={<Agendar />} />
        <Route path="/aluno" element={<PainelAluno />} />
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<Painel />} />
          <Route path="agenda" element={<Agenda />} />
          <Route path="fila" element={<Fila />} />
          <Route path="importar" element={<Importar />} />
          <Route path="cadastros-alunos" element={<CadastrosAlunos />} />
          <Route path="compatibilidade" element={<Compat />} />
          <Route path="casos" element={<Casos />} />
          <Route path="mensagens" element={<Mensagens />} />
          <Route path="pacientes" element={<Pacientes />} />
          <Route path="pacientes/:id" element={<PacienteDetalhe />} />
          <Route path="alunos" element={<Alunos />} />
          <Route path="supervisores" element={<Supervisores />} />
          <Route path="configuracoes" element={<Config />} />
          <Route path="log" element={<Log />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      </Portao>
      <ToastHost />
    </HashRouter>
  )
}
