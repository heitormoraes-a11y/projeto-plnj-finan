import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import CampoFormulario from '../components/CampoFormulario'
import { requisicao } from '../services/api'
import '../styles/paginas.css'

export default function Cadastro() {
  const navigate = useNavigate()
  const [formulario, setFormulario] = useState({ nome: '', email: '', senha: '' })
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
      const dados = await requisicao('/usuarios/cadastro', { method: 'POST', body: JSON.stringify(formulario) })
      localStorage.setItem('finora_token', dados.token)
      localStorage.setItem('finora_usuario', JSON.stringify(dados.usuario))
      navigate('/configuracao')
    } catch (erroCadastro) {
      setErro(erroCadastro.message)
    } finally {
      setCarregando(false)
    }
  }

  return (
    <div className="tela-auth">
      <section className="auth-lateral"><div><h2>Crie sua conta</h2><p>Cadastre-se para começar a organizar suas finanças.</p></div><span className="auth-lateral-rodape">Finora © {new Date().getFullYear()}</span></section>
      <section className="auth-formulario-area">
        <form className="auth-card" onSubmit={enviarFormulario}>
          <div className="auth-cabecalho"><h1>Criar conta</h1><p>Preencha seus dados para começar.</p></div>
          <CampoFormulario label="Nome completo" name="nome" value={formulario.nome} onChange={atualizarCampo} placeholder="Seu nome" />
          <CampoFormulario label="E-mail" tipo="email" name="email" value={formulario.email} onChange={atualizarCampo} placeholder="voce@email.com" />
          <CampoFormulario label="Senha (mínimo 6 caracteres)" tipo="password" name="senha" value={formulario.senha} onChange={atualizarCampo} placeholder="••••••••" />
          {erro && <p role="alert">{erro}</p>}
          <button type="submit" className="btn btn-primary btn-full" disabled={carregando}>{carregando ? 'Criando conta...' : 'Criar conta'}</button>
          <p className="auth-alternativa">Já possui conta? <Link to="/entrar">Entrar</Link></p>
        </form>
      </section>
    </div>
  )
}
