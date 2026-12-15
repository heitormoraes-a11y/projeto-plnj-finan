import { Link } from 'react-router-dom'

export default function NaoEncontrada() {
  return (
    <main className="estado-erro-fatal">
      <h1>Página não encontrada</h1>
      <p>A rota acessada não existe no PlanPay.</p>
      <Link className="btn btn-primary" to="/">
        Ir para a página inicial
      </Link>
    </main>
  )
}
