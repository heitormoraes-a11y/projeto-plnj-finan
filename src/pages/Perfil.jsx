import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { pegarUsuario, pegarRefresh, pegarToken, limparSessao, salvarSessao } from '../utils/autenticacao'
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
  const [confirmandoExclusao, setConfirmandoExclusao] = useState(false)
  const [nome, setNome] = useState(pegarUsuario()?.nome || '')
  const [email, setEmail] = useState(pegarUsuario()?.email || '')
  const [salvandoPerfil, setSalvandoPerfil] = useState(false)
  const [mensagemPerfil, setMensagemPerfil] = useState('')

  useEffect(() => {
    // Puxa o perfil atualizado (e valida se o token ainda vale)
    requisicao('/usuarios/me')
      .then((dados) => {
        setUsuario(dados)
        setNome(dados.nome || '')
        setEmail(dados.email || '')
      })
      .catch((erroApi) => setErro(erroApi.message))

    requisicao('/financeiro')
      .then(setFinanceiro)
      .catch(() => {})
  }, [])

  async function salvarPerfil(evento) {
    evento.preventDefault()
    setErro('')
    setMensagemPerfil('')
    setSalvandoPerfil(true)
    try {
      const atualizado = await requisicao('/usuarios/me', {
        method: 'PUT',
        body: JSON.stringify({ nome, email }),
      })
      setUsuario(atualizado)
      salvarSessao({
        tokenAcesso: pegarToken(),
        tokenRefresh: pegarRefresh(),
      }, atualizado)
      setMensagemPerfil('Perfil atualizado com sucesso.')
    } catch (erroPerfil) {
      setErro(erroPerfil.message)
    } finally {
      setSalvandoPerfil(false)
    }
  }

  // Segurança: revoga o refresh no servidor antes de limpar o navegador.
  function sairDaConta() {
    const tokenRefresh = pegarRefresh()
    if (tokenRefresh) {
      fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:3000/api'}/usuarios/logout`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tokenRefresh }),
      }).catch(() => {})
    }
    limparSessao()
    navigate('/')
  }

  // LGPD: exclusão permanente da conta e de todos os dados vinculados.
  async function excluirConta() {
    setErro('')
    try {
      await requisicao('/usuarios/conta', { method: 'DELETE' })
      limparSessao()
      navigate('/politica-privacidade')
    } catch (erroExclusao) {
      setErro(erroExclusao.message)
      setConfirmandoExclusao(false)
    }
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

          <form onSubmit={salvarPerfil} style={{ margin: '16px 0' }}>
            <label className="campo-formulario">
              <span>Nome</span>
              <input className="campo-input" value={nome} onChange={(evento) => setNome(evento.target.value)} maxLength={120} />
            </label>
            <label className="campo-formulario" style={{ marginTop: 10 }}>
              <span>E-mail</span>
              <input className="campo-input" type="email" value={email} onChange={(evento) => setEmail(evento.target.value)} maxLength={180} />
            </label>
            {mensagemPerfil && <p className="texto-suave" role="status">{mensagemPerfil}</p>}
            <button type="submit" className="btn btn-primary btn-full" disabled={salvandoPerfil}>
              {salvandoPerfil ? 'Salvando...' : 'Salvar perfil'}
            </button>
          </form>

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

          {/* LGPD: direito de eliminação dos dados */}
          <div className="conta-acoes">
            {!confirmandoExclusao ? (
              <button type="button" className="btn btn-outline btn-full btn-perigo" onClick={() => setConfirmandoExclusao(true)}>
                Excluir minha conta e meus dados
              </button>
            ) : (
              <>
                <p className="texto-suave">
                  Isso exclui permanentemente sua conta e todos os dados vinculados (renda, gastos,
                  metas e análises). Não dá para desfazer. Confirmar?
                </p>
                <div style={{ display: 'flex', gap: 10 }}>
                  <button type="button" className="btn btn-primary btn-full btn-perigo" onClick={excluirConta}>
                    Sim, excluir tudo
                  </button>
                  <button type="button" className="btn btn-outline btn-full" onClick={() => setConfirmandoExclusao(false)}>
                    Cancelar
                  </button>
                </div>
              </>
            )}
          </div>
        </section>
      </div>
    </div>
  )
}
