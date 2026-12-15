import { Component } from 'react'

export default class LimiteErro extends Component {
  constructor(props) {
    super(props)
    this.state = { falhou: false }
  }

  static getDerivedStateFromError() {
    return { falhou: true }
  }

  componentDidCatch(error) {
    console.error('Falha inesperada na interface:', error)
  }

  render() {
    if (!this.state.falhou) return this.props.children

    return (
      <main className="estado-erro-fatal">
        <h1>Não foi possível carregar esta página</h1>
        <p>Atualize a página. Seus dados financeiros não foram removidos.</p>
        <button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>
          Atualizar
        </button>
      </main>
    )
  }
}
