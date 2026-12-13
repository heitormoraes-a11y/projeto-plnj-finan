import { Outlet, useLocation } from 'react-router-dom'
import Sidebar from '../components/Sidebar'
import BarraSuperior from '../components/BarraSuperior'

/**
 * Estrutura comum das páginas internas (dashboard, produtos, perfil...).
 * O <Outlet /> é onde a página da rota atual é renderizada.
 */
export default function LayoutApp() {
  const { pathname } = useLocation()
  const temaAnalise = pathname.startsWith('/analise')

  return (
    <div className={`layout-app${temaAnalise ? ' tema-analise' : ''}`}>
      <a href="#conteudo-principal" className="pular-conteudo">Pular para o conteúdo</a>
      <Sidebar />

      <div className="conteudo-app">
        <BarraSuperior />
        <main className="pagina" id="conteudo-principal">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
