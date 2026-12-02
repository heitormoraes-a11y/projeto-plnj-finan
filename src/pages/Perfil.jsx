import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { pegarUsuario, limparSessao } from '../utils/autenticacao'
import { requisicao } from '../services/api'
import { formatarMoeda } from '../utils/formatadores'
import '../styles/paginas.css'

/**
 * Perfil: mostra os dados reais do usuário logado e a opção de sair da conta.
 */
export default function Perfil() {
  const navigate = useNavigate()
  const [usuario, setUsuario] = useState(pegarUsuario())
  const [financeiro, setFinanceiro] = useState(null)
  const [erro, setErro] = useState('')

  useEffect(() => {
    // Puxa o perfil atualizado (e valida se o token ainda vale)
    requisicao('/usuarios/me')
      .then(setUsuario)
      .catch((erroApi) => setErro(erroApi.message))

    requisicao('/financeiro')
      .then(setFinanceiro)
      .catch(() => {})
  }, [])

  function sairDaConta() {
    limparSessao()
    navigate('/')
  }

  if (erro) return <div className="card estado-vazio"><p>{erro}</p></div>

  const iniciais = usuario?.nome
    ? usuario.nome.split(' ').map((parte) => parte[0]).join('').slice(0, 2)
    : ''

  return (
    <div>
      <div className="page-header">
        <h1>Perfil e configurações</h1>
        <p>Gerencie seus dados e a conta.</p>
      </div>

      <div className="grid-2">
        <section className="card">
          <div className="card-titulo">
            <h2>Informações do usuário</h2>
          </div>

          <div className="perfil-cabecalho">
            <div className="avatar avatar-grande">{iniciais}</div>
            <div>
              <h3>{usuario?.nome}</h3>
              {usuario?.criado_em && (
                <span className="texto-suave">
                  Conta criada em {new Date(usuario.criado_em).toLocaleDateString('pt-BR')}
                </span>
              )}
            </div>
          </div>

          <ul className="resultado-lista">
            <li>
              <span>E-mail</span>
              <strong>{usuario?.email}</strong>
            </li>
            <li>
              <span>Renda mensal cadastrada</span>
              <strong>{financeiro ? formatarMoeda(Number(financeiro.renda_mensal) || 0) : '—'}</strong>
            </li>
          </ul>

          <Link to="/configuracao" className="btn btn-outline btn-full">
            Editar dados financeiros
          </Link>
        </section>

        <section className="card">
          <div className="card-titulo">
            <h2>Conta</h2>
          </div>
          <p className="texto-suave">
            Ao sair, o token desta sessão é removido do navegador. Será preciso entrar novamente.
          </p>
          <button type="button" className="btn btn-outline btn-full" onClick={sairDaConta}>
            Sair da conta
          </button>
        </section>
      </div>
    </div>
  )
}
