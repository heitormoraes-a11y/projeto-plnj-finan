import { Navigate, Outlet } from 'react-router-dom'
import { pegarToken } from '../utils/autenticacao'
import '../styles/components.css'

/**
 * Protege as páginas internas: sem token, volta para o login.
 */
export default function RotasProtegidas() {
  const token = pegarToken()

  if (!token) return <Navigate to="/entrar" replace />
  return <Outlet />
}
