import { Link, useNavigate } from 'react-router-dom'
import { pegarUsuario, limparSessao } from '../utils/autenticacao'
import '../styles/layout.css'

/**
 * Barra superior da área logada. Mostra o nome da pessoa logada
 * e um botão para sair da conta (remove o token).
 */
export default function BarraSuperior() {
  const navigate = useNavigate()
  const usuario = pegarUsuario()
  const iniciais = usuario?.nome
    ? usuario.nome.split(' ').map((parte) => parte[0]).join('').slice(0, 2)
    : ''

  function sairDaConta() {
    limparSessao()
    navigate('/')
  }

  return (
    <header className="topo-app">
      <span className="topo-titulo">Finora · Controle financeiro</span>

      <div className="perfil-rapido">
        <Link to="/perfil" className="perfil-rapido-info">
          <strong>{usuario?.nome || 'Usuário'}</strong>
          <span>{usuario?.email}</span>
        </Link>
        <button type="button" className="btn btn-outline btn-pequeno" onClick={sairDaConta}>
          Sair
        </button>
        <Link to="/perfil" className="avatar">{iniciais}</Link>
      </div>
    </header>
  )
}
