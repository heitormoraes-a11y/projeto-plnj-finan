import { Router } from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { banco } from '../config/database.js'
import { verificarToken } from '../middleware/verificarToken.js'

const router = Router()

router.post('/cadastro', async (req, res) => {
  const { nome, email, senha } = req.body
  if (!nome || !email || !senha || senha.length < 6) {
    return res.status(400).json({ erro: 'Informe nome, e-mail e senha com pelo menos 6 caracteres.' })
  }

  try {
    const senhaHash = await bcrypt.hash(senha, 10)
    const resultado = await banco.query(
      'INSERT INTO usuarios (nome, email, senha_hash) VALUES ($1, $2, $3) RETURNING id, nome, email',
      [nome.trim(), email.trim().toLowerCase(), senhaHash]
    )
    const usuario = resultado.rows[0]
    const token = jwt.sign({ id: usuario.id, email: usuario.email }, process.env.JWT_SECRET, { expiresIn: '7d' })
    return res.status(201).json({ usuario, token })
  } catch (erro) {
    if (erro.code === '23505') return res.status(409).json({ erro: 'Este e-mail já está cadastrado.' })
    console.error(erro)
    return res.status(500).json({ erro: 'Não foi possível criar a conta.' })
  }
})

router.post('/login', async (req, res) => {
  const { email, senha } = req.body
  if (!email || !senha) return res.status(400).json({ erro: 'Informe e-mail e senha.' })

  try {
    const resultado = await banco.query('SELECT * FROM usuarios WHERE email = $1', [email.trim().toLowerCase()])
    const usuario = resultado.rows[0]
    if (!usuario || !(await bcrypt.compare(senha, usuario.senha_hash))) {
      return res.status(401).json({ erro: 'E-mail ou senha incorretos.' })
    }

    const token = jwt.sign({ id: usuario.id, email: usuario.email }, process.env.JWT_SECRET, { expiresIn: '7d' })
    return res.json({ usuario: { id: usuario.id, nome: usuario.nome, email: usuario.email }, token })
  } catch (erro) {
    console.error(erro)
    return res.status(500).json({ erro: 'Não foi possível entrar.' })
  }
})

router.get('/me', verificarToken, async (req, res) => {
  try {
    const resultado = await banco.query('SELECT id, nome, email, criado_em FROM usuarios WHERE id = $1', [req.usuario.id])
    if (!resultado.rows[0]) return res.status(404).json({ erro: 'Usuário não encontrado.' })
    return res.json(resultado.rows[0])
  } catch (erro) {
    console.error(erro)
    return res.status(500).json({ erro: 'Não foi possível carregar o perfil.' })
  }
})

export default router
