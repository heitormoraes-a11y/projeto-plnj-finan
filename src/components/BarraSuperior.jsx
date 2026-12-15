import { Link, useNavigate } from 'react-router-dom'
import { useState } from 'react'
import { pegarUsuario, limparSessao } from '../utils/autenticacao'
import { requisicao } from '../services/api'
import '../styles/layout.css'

/**
 * Barra superior da área logada. Mostra o nome da pessoa logada
 * e um botão para sair da conta (remove o token).
 */
export default function BarraSuperior() {
  const navigate = useNavigate()
  const usuario = pegarUsuario()
  const [erro, setErro] = useState('')
  const [saindo, setSaindo] = useState(false)
  const iniciais = usuario?.nome
    ? usuario.nome.split(' ').map((parte) => parte[0]).join('').slice(0, 2)
    : ''

  async function sairDaConta() {
    setSaindo(true)
    setErro('')
    try {
      await requisicao('/usuarios/logout', { method: 'POST' })
    } catch (erroApi) {
      setErro(erroApi.message)
    } finally {
      limparSessao()
      navigate('/')
      setSaindo(false)
    }
  }

  return (
    <header className="topo-app">
      <span className="topo-titulo">Planpay · Controle financeiro</span>

      <div className="perfil-rapido">
        <Link to="/perfil" className="perfil-rapido-info">
          <strong>{usuario?.nome || 'Usuário'}</strong>
          <span>{usuario?.email}</span>
        </Link>
        <button type="button" className="btn btn-outline btn-pequeno" onClick={sairDaConta} disabled={saindo}>
          {saindo ? 'Saindo...' : 'Sair'}
        </button>
        <Link to="/perfil" className="avatar">{iniciais}</Link>
      </div>
      {erro && <p role="alert" className="texto-suave">{erro}</p>}
    </header>
  )
}
