import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { pegarUsuario, limparSessao } from '../utils/autenticacao'
import { requisicao } from '../services/api'
import { usarMoeda } from '../utils/formatadores'
import { usarPreferencias } from '../contexto/PreferenciasContexto'
import '../styles/paginas.css'

/**
 * Perfil: mostra os dados reais do usuário logado e a opção de sair da conta.
 */
export default function Perfil() {
  const navigate = useNavigate()
  const { t, preferencias } = usarPreferencias()
  const formatar = usarMoeda()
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
        <h1>{t('perfilTitulo')}</h1>
        <p>{t('perfilDesc')}</p>
      </div>

      <div className="grid-2">
        <section className="card">
          <div className="card-titulo">
            <h2>{t('infosUsuario')}</h2>
          </div>

          <div className="perfil-cabecalho">
            <div className="avatar avatar-grande">{iniciais}</div>
            <div>
              <h3>{usuario?.nome}</h3>
              {usuario?.criado_em && (
                <span className="texto-suave">
                  {t('contaCriada')} {new Date(usuario.criado_em).toLocaleDateString(preferencias.idioma)}
                </span>
              )}
            </div>
          </div>

          <ul className="resultado-lista">
            <li>
              <span>{t('email')}</span>
              <strong>{usuario?.email}</strong>
            </li>
            <li>
              <span>{t('rendaCadastrada')}</span>
              <strong>{financeiro ? formatar(Number(financeiro.renda_mensal) || 0) : '—'}</strong>
            </li>
          </ul>

          <Link to="/configuracao" className="btn btn-outline btn-full">
            {t('editarDados')}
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
            {t('sairDaConta')}
          </button>
        </section>
      </div>
    </div>
  )
}
