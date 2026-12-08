import { Outlet } from 'react-router-dom'

/**
 * Estrutura das páginas públicas (inicial, login e cadastro),
 * que não possuem menu lateral.
 */
export default function LayoutPublico() {
  return (
    <div className="layout-publico">
      <a href="#conteudo-publico" className="pular-conteudo">Pular para o conteúdo</a>
      <div id="conteudo-publico">
        <Outlet />
      </div>
    </div>
  )
}
