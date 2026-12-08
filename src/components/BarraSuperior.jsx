import { Link, useNavigate } from 'react-router-dom'
import { pegarUsuario, pegarRefresh, limparSessao } from '../utils/autenticacao'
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

  // Segurança: avisa o servidor (revoga o refresh token) e depois limpa o navegador.
  function sairDaConta() {
    const tokenRefresh = pegarRefresh()
    if (tokenRefresh) {
      // Best-effort: mesmo se falhar, a sessão local é limpa
      fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:3000/api'}/usuarios/logout`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tokenRefresh }),
      }).catch(() => {})
    }
    limparSessao()
    navigate('/')
  }

  return (
    <header className="topo-app">
      <span className="topo-titulo">Planpay · Controle financeiro</span>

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
