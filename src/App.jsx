import { Routes, Route } from 'react-router-dom'
import LayoutPublico from './layouts/LayoutPublico'
import LayoutApp from './layouts/LayoutApp'
import RotasProtegidas from './components/RotasProtegidas'
import Home from './pages/Home'
import Login from './pages/Login'
import RecuperarSenha from './pages/RecuperarSenha'
import Cadastro from './pages/Cadastro'
import Configuracao from './pages/Configuracao'
import Dashboard from './pages/Dashboard'
import Produtos from './pages/Produtos'
import AnaliseCompra from './pages/AnaliseCompra'
import Perfil from './pages/Perfil'
import PoliticaPrivacidade from './pages/PoliticaPrivacidade'
import TermosServico from './pages/TermosServico'
import Historico from './pages/Historico'
import NaoEncontrada from './pages/NaoEncontrada'

export default function App() {
  return (
    <Routes>
      <Route element={<LayoutPublico />}>
        <Route path="/" element={<Home />} />
        <Route path="/entrar" element={<Login />} />
        <Route path="/recuperar-senha" element={<RecuperarSenha />} />
        <Route path="/cadastro" element={<Cadastro />} />
        <Route path="/politica-privacidade" element={<PoliticaPrivacidade />} />
        <Route path="/termos-de-servico" element={<TermosServico />} />
      </Route>

      <Route element={<RotasProtegidas />}>
        <Route element={<LayoutApp />}>
          <Route path="/configuracao" element={<Configuracao />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/produtos" element={<Produtos />} />
          <Route path="/analise" element={<AnaliseCompra />} />
          <Route path="/analise/:id" element={<AnaliseCompra />} />
          <Route path="/perfil" element={<Perfil />} />
          <Route path="/historico" element={<Historico />} />
        </Route>
      </Route>
      <Route path="*" element={<NaoEncontrada />} />
    </Routes>
  )
}
