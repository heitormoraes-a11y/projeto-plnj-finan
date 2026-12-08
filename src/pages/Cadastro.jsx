import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import CampoFormulario from '../components/CampoFormulario'
import { requisicao } from '../services/api'
import { salvarSessao } from '../utils/autenticacao'
import '../styles/paginas.css'

export default function Cadastro() {
  const navigate = useNavigate()
  const [formulario, setFormulario] = useState({ nome: '', email: '', senha: '' })
  const [aceitouTermos, setAceitouTermos] = useState(false)
  const [erro, setErro] = useState('')
  const [carregando, setCarregando] = useState(false)

  function atualizarCampo(evento) {
    setFormulario({ ...formulario, [evento.target.name]: evento.target.value })
  }

  async function enviarFormulario(evento) {
    evento.preventDefault()
    setErro('')
    if (!aceitouTermos) {
      setErro('Para criar a conta, é preciso aceitar os termos e a política de privacidade.')
      return
    }
    setCarregando(true)
    try {
      const dados = await requisicao('/usuarios/cadastro', { method: 'POST', body: JSON.stringify(formulario) })
      salvarSessao(dados, dados.usuario)
      navigate('/configuracao')
    } catch (erroCadastro) {
      setErro(erroCadastro.message)
    } finally {
      setCarregando(false)
    }
  }

  return (
    <div className="tela-auth">
      <section className="auth-lateral"><div><h2>Crie sua conta</h2><p>Cadastre-se para começar a organizar suas finanças.</p></div><span className="auth-lateral-rodape">Planpay © {new Date().getFullYear()}</span></section>
      <section className="auth-formulario-area">
        <form className="auth-card" onSubmit={enviarFormulario}>
          <div className="auth-cabecalho"><h1>Criar conta</h1><p>Preencha seus dados para começar.</p></div>
          <CampoFormulario label="Nome completo" name="nome" value={formulario.nome} onChange={atualizarCampo} placeholder="Seu nome" />
          <CampoFormulario label="E-mail" tipo="email" name="email" value={formulario.email} onChange={atualizarCampo} placeholder="voce@email.com" />
          <CampoFormulario label="Senha (mínimo 6 caracteres)" tipo="password" name="senha" value={formulario.senha} onChange={atualizarCampo} placeholder="••••••••" />
          <label className="auth-consentimento">
            <input
              type="checkbox"
              checked={aceitouTermos}
              onChange={(evento) => setAceitouTermos(evento.target.checked)}
            />
            <span>
              Li e aceito os{' '}
              <Link to="/termos-de-servico" target="_blank">Termos de Serviço</Link> e a{' '}
              <Link to="/politica-privacidade" target="_blank">Política de Privacidade</Link>.
            </span>
          </label>
          {erro && <p role="alert">{erro}</p>}
          <button type="submit" className="btn btn-primary btn-full" disabled={carregando}>{carregando ? 'Criando conta...' : 'Criar conta'}</button>
          <p className="auth-alternativa">Já possui conta? <Link to="/entrar">Entrar</Link></p>
        </form>
      </section>
    </div>
  )
}
