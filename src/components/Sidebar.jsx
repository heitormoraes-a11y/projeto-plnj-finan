import { NavLink } from 'react-router-dom'
import { pegarUsuario } from '../utils/autenticacao'
import '../styles/layout.css'

// Itens do menu lateral da área logada
const itensMenu = [
  { para: '/dashboard', icone: '▦', texto: 'Dashboard' },
  { para: '/produtos', icone: '⌕', texto: 'Produtos' },
  { para: '/analise', icone: '⚖', texto: 'Análise de compra' },
  { para: '/perfil', icone: '☺', texto: 'Perfil' },
  { para: '/configuracao', icone: '⚙', texto: 'Configuração financeira' },
]

/**
 * Menu lateral exibido nas páginas da área logada.
 * Usa o nome do usuário logado salvo no navegador.
 */
export default function Sidebar() {
  const usuario = pegarUsuario()
  const iniciais = usuario?.nome
    ? usuario.nome.split(' ').map((parte) => parte[0]).join('').slice(0, 2)
    : ''

  return (
    <aside className="sidebar">
      <nav className="sidebar-nav">
        <span className="sidebar-titulo">Menu</span>
        {itensMenu.map((item) => (
          <NavLink
            key={item.para}
            to={item.para}
            className={({ isActive }) => (isActive ? 'sidebar-link ativo' : 'sidebar-link')}
          >
            <span className="sidebar-icone">{item.icone}</span>
            {item.texto}
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-rodape">
        <div className="perfil-rapido">
          <div className="avatar">{iniciais}</div>
          <div className="perfil-rapido-info">
            <strong>{usuario?.nome || 'Usuário'}</strong>
            <span>{usuario?.email}</span>
          </div>
        </div>
      </div>
    </aside>
  )
}
