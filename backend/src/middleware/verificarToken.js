import jwt from 'jsonwebtoken'

export function verificarToken(req, res, next) {
  const cabecalho = req.headers.authorization
  const token = cabecalho?.startsWith('Bearer ') ? cabecalho.slice(7) : null

  if (!token) {
    return res.status(401).json({ erro: 'Faça login para continuar.' })
  }

  try {
    req.usuario = jwt.verify(token, process.env.JWT_SECRET)
    next()
  } catch {
    return res.status(401).json({ erro: 'Sessão inválida ou expirada.' })
  }
}
