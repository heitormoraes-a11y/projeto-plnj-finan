import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import CampoFormulario from '../components/CampoFormulario'
import { requisicao } from '../services/api'
import { usarPreferencias } from '../contexto/PreferenciasContexto'
import '../styles/paginas.css'

/**
 * Recuperação de senha em duas etapas:
 * 1. informa o e-mail → recebe o token de recuperação (exibido para testes locais,
 *    pois não há servidor de e-mail configurado);
 * 2. informa o token e a nova senha → redefinição feita no backend.
 */
export default function RecuperarSenha() {
  const [parametros] = useSearchParams()
  const tokenUrl = parametros.get('token') || ''
  const { t } = usarPreferencias()
  const [etapa, setEtapa] = useState(tokenUrl ? 2 : 1)
  const [email, setEmail] = useState('')
  const [token, setToken] = useState(tokenUrl)
  const [senha, setSenha] = useState('')
  const [confirmar, setConfirmar] = useState('')
  const [mensagem, setMensagem] = useState('')
  const [erro, setErro] = useState('')
  const [carregando, setCarregando] = useState(false)

  // Etapa 1: solicita o token de recuperação
  async function solicitar(evento) {
    evento.preventDefault()
    setErro('')
    setCarregando(true)
    try {
      const dados = await requisicao('/usuarios/recuperar-senha', {
        method: 'POST',
        body: JSON.stringify({ email }),
      })
      setMensagem(dados.mensagem)
      if (dados.token) {
        // Sem servidor de e-mail, o backend devolve o token para uso imediato
        setToken(dados.token)
        setMensagem('Token de recuperação (copie e cole abaixo): ' + dados.token)
        setEtapa(2)
      } else {
        // E-mail não cadastrado (resposta genérica, sem revelar) — permanece na etapa 1
        setEtapa(1)
      }
    } catch (erroApi) {
      setErro(erroApi.message)
    } finally {
      setCarregando(false)
    }
  }

  // Etapa 2: redefine a senha com o token
  async function redefinir(evento) {
    evento.preventDefault()
    setErro('')
    if (senha !== confirmar) {
      setErro('As senhas não coincidem.')
      return
    }
    setCarregando(true)
    try {
      const dados = await requisicao('/usuarios/redefinir-senha', {
        method: 'POST',
        body: JSON.stringify({ token, senha }),
      })
      setMensagem(dados.mensagem)
      setEtapa(3)
    } catch (erroApi) {
      setErro(erroApi.message)
    } finally {
      setCarregando(false)
    }
  }

  return (
    <div className="tela-auth">
      <section className="auth-lateral">
        <div>
          <h2>{t('recuperarTitulo')}</h2>
          <p>{t('recuperarDesc')}</p>
        </div>
        <span className="auth-lateral-rodape">Planpay © {new Date().getFullYear()}</span>
      </section>

      <section className="auth-formulario-area">
        {etapa === 1 ? (
          <form className="auth-card" onSubmit={solicitar}>
            <div className="auth-cabecalho">
              <h1>{t('recuperarTitulo')}</h1>
              <p>{t('recuperarEtapa1')}</p>
            </div>
            <CampoFormulario
              label="E-mail"
              tipo="email"
              name="email"
              value={email}
              onChange={(evento) => setEmail(evento.target.value)}
              placeholder="voce@email.com"
            />
            {mensagem && <p className="texto-suave">{mensagem}</p>}
            {erro && <p role="alert">{erro}</p>}
            <button type="submit" className="btn btn-primary btn-full" disabled={carregando}>
              {carregando ? t('enviando') : t('recuperarBotao')}
            </button>
            <p className="auth-alternativa">
              <Link to="/entrar">{t('voltarLogin')}</Link>
            </p>
          </form>
        ) : etapa === 2 ? (
          <form className="auth-card" onSubmit={redefinir}>
            <div className="auth-cabecalho">
              <h1>{t('recuperarTitulo')}</h1>
              <p>{t('recuperarEtapa2')}</p>
            </div>
            {mensagem && <p className="texto-suave" style={{ wordBreak: 'break-all' }}>{mensagem}</p>}
            <CampoFormulario
              label={t('tokenLabel')}
              tipo="text"
              name="token"
              value={token}
              onChange={(evento) => setToken(evento.target.value)}
              placeholder="Cole aqui o token recebido"
            />
            <CampoFormulario
              label={t('novaSenhaLabel')}
              tipo="password"
              name="senha"
              value={senha}
              onChange={(evento) => setSenha(evento.target.value)}
              placeholder="••••••••"
            />
            <CampoFormulario
              label={t('confirmarSenhaLabel')}
              tipo="password"
              name="confirmar"
              value={confirmar}
              onChange={(evento) => setConfirmar(evento.target.value)}
              placeholder="••••••••"
            />
            {erro && <p role="alert">{erro}</p>}
            <button type="submit" className="btn btn-primary btn-full" disabled={carregando}>
              {carregando ? t('enviando') : t('redefinirBotao')}
            </button>
            <p className="auth-alternativa">
              <Link to="/entrar">{t('voltarLogin')}</Link>
            </p>
          </form>
        ) : (
          <div className="auth-card">
            <div className="auth-cabecalho">
              <h1>Senha redefinida</h1>
              <p role="status">{mensagem}</p>
            </div>
            <Link to="/entrar" className="btn btn-primary btn-full">{t('voltarLogin')}</Link>
          </div>
        )}
      </section>
    </div>
  )
}
