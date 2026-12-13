import { Outlet, useLocation } from 'react-router-dom'
import Sidebar from '../components/Sidebar'
import BarraSuperior from '../components/BarraSuperior'

/**
 * Estrutura comum das páginas internas (dashboard, produtos, perfil...).
 * O <Outlet /> é onde a página da rota atual é renderizada.
 */
export default function LayoutApp() {
  const { pathname } = useLocation()
  const temaPagina = pathname.startsWith('/analise')
    ? ' tema-analise'
    : pathname.startsWith('/dashboard')
      ? ' tema-liquid tema-dashboard'
      : pathname.startsWith('/produtos')
        ? ' tema-liquid tema-produtos'
        : pathname.startsWith('/perfil')
          ? ' tema-liquid tema-perfil'
          : ''

  return (
    <div className={`layout-app${temaPagina}`}>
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
