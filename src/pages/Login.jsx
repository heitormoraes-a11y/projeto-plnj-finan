import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import CampoFormulario from '../components/CampoFormulario'
import { requisicao } from '../services/api'
import { usarPreferencias } from '../contexto/PreferenciasContexto'
import '../styles/paginas.css'

export default function Login() {
  const navigate = useNavigate()
  const { t } = usarPreferencias()
  const [formulario, setFormulario] = useState({ email: '', senha: '' })
  const [erro, setErro] = useState('')
  const [carregando, setCarregando] = useState(false)

  function atualizarCampo(evento) {
    setFormulario({ ...formulario, [evento.target.name]: evento.target.value })
  }

  async function enviarFormulario(evento) {
    evento.preventDefault()
    setErro('')
    setCarregando(true)
    try {
      const dados = await requisicao('/usuarios/login', { method: 'POST', body: JSON.stringify(formulario) })
      localStorage.setItem('finora_token', dados.token)
      localStorage.setItem('finora_usuario', JSON.stringify(dados.usuario))
      navigate('/dashboard')
    } catch (erroLogin) {
      setErro(erroLogin.message)
    } finally {
      setCarregando(false)
    }
  }

  return (
    <div className="tela-auth">
      <section className="auth-lateral"><div><h2>{t('bemVindo')}</h2><p>{t('resumoMes')}</p></div><span className="auth-lateral-rodape">Finora © {new Date().getFullYear()}</span></section>
      <section className="auth-formulario-area">
        <form className="auth-card" onSubmit={enviarFormulario}>
          <div className="auth-cabecalho"><h1>{t('entrarConta')}</h1><p>{t('informeDados')}</p></div>
          <CampoFormulario label="E-mail" tipo="email" name="email" value={formulario.email} onChange={atualizarCampo} placeholder="voce@email.com" />
          <CampoFormulario label="Senha" tipo="password" name="senha" value={formulario.senha} onChange={atualizarCampo} placeholder="••••••••" />
          {erro && <p role="alert">{erro}</p>}
          <button type="submit" className="btn btn-primary btn-full" disabled={carregando}>{carregando ? t('enviando') : t('entrar')}</button>
          <p className="auth-alternativa" style={{ marginTop: 4 }}>
            <Link to="/recuperar-senha">{t('esqueciSenha')}</Link>
          </p>
          <p className="auth-alternativa">{t('semConta')}<Link to="/cadastro">{t('cadastreSe')}</Link></p>
        </form>
      </section>
    </div>
  )
}
