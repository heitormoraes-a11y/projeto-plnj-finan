import { Router } from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { banco } from '../config/database.js'
import { verificarToken } from '../middleware/verificarToken.js'
import { criarToken, validarToken, consumirToken } from '../services/recuperacaoSenha.js'
import * as local from '../services/armazenamentoUsuarios.js'

const router = Router()

// Erros que indicam problema de acesso ao PostgreSQL (não de regra de negócio).
// Nesses casos caímos para o armazenamento local em arquivo, para que o app
// continue funcionando enquanto o banco não está configurado.
function eErroDeConexao(erro) {
  return ['ECONNREFUSED', 'ETIMEDOUT', 'ENOTFOUND', 'ECONNRESET'].includes(erro.code) ||
    ['28P01', '3D000', '42P01', '42704', '57P03'].includes(erro.code) ||
    String(erro.message).includes('SASL')
}

// Cria conta. Usa PostgreSQL; se inacessível, usa o arquivo local.
router.post('/cadastro', async (req, res) => {
  const { nome, email, senha } = req.body
  if (!nome || !email || !senha || senha.length < 6) {
    return res.status(400).json({ erro: 'Informe nome, e-mail e senha com pelo menos 6 caracteres.' })
  }

  const senhaHash = await bcrypt.hash(senha, 10)
  const emailNormalizado = email.trim().toLowerCase()

  try {
    const resultado = await banco.query(
      'INSERT INTO usuarios (nome, email, senha_hash) VALUES ($1, $2, $3) RETURNING id, nome, email',
      [nome.trim(), emailNormalizado, senhaHash]
    )
    const usuario = resultado.rows[0]
    const token = jwt.sign({ id: usuario.id, email: usuario.email }, process.env.JWT_SECRET, { expiresIn: '7d' })
    return res.status(201).json({ usuario, token, armazenamento: 'postgres' })
  } catch (erro) {
    if (erro.code === '23505') return res.status(409).json({ erro: 'Este e-mail já está cadastrado.' })
    if (!eErroDeConexao(erro)) {
      console.error(erro)
      return res.status(500).json({ erro: 'Não foi possível criar a conta.' })
    }
    console.warn('PostgreSQL indisponível, usando armazenamento local:', erro.code || erro.message)
  }

  // Fallback local
  if (local.buscarPorEmail(emailNormalizado)) {
    return res.status(409).json({ erro: 'Este e-mail já está cadastrado.' })
  }
  const usuario = local.criar({ nome, email: emailNormalizado, senhaHash })
  const token = jwt.sign({ id: usuario.id, email: usuario.email }, process.env.JWT_SECRET, { expiresIn: '7d' })
  return res.status(201).json({ usuario, token, armazenamento: 'local' })
})

// Login. Usa PostgreSQL; se inacessível, usa o arquivo local.
router.post('/login', async (req, res) => {
  const { email, senha } = req.body
  if (!email || !senha) return res.status(400).json({ erro: 'Informe e-mail e senha.' })

  let usuario = null
  let origem = 'postgres'
  try {
    const resultado = await banco.query('SELECT * FROM usuarios WHERE email = $1', [email.trim().toLowerCase()])
    usuario = resultado.rows[0]
  } catch (erro) {
    if (!eErroDeConexao(erro)) {
      console.error(erro)
      return res.status(500).json({ erro: 'Não foi possível entrar.' })
    }
    console.warn('PostgreSQL indisponível, usando armazenamento local:', erro.code || erro.message)
    origem = 'local'
    usuario = local.buscarPorEmail(email)
  }

  if (!usuario || !(await bcrypt.compare(senha, usuario.senha_hash))) {
    return res.status(401).json({ erro: 'E-mail ou senha incorretos.' })
  }
  const token = jwt.sign({ id: usuario.id, email: usuario.email }, process.env.JWT_SECRET, { expiresIn: '7d' })
  return res.json({ usuario: { id: usuario.id, nome: usuario.nome, email: usuario.email }, token, armazenamento: origem })
})

router.get('/me', verificarToken, async (req, res) => {
  try {
    const resultado = await banco.query('SELECT id, nome, email, criado_em FROM usuarios WHERE id = $1', [req.usuario.id])
    if (resultado.rows[0]) return res.json(resultado.rows[0])
  } catch (erro) {
    if (!eErroDeConexao(erro)) {
      console.error(erro)
      return res.status(500).json({ erro: 'Não foi possível carregar o perfil.' })
    }
  }
  // Fallback local (busca por id ou por e-mail do token)
  const usuario = local.buscarPorId(req.usuario.id) || local.buscarPorEmail(req.usuario.email)
  if (!usuario) return res.status(404).json({ erro: 'Usuário não encontrado.' })
  return res.json({ id: usuario.id, nome: usuario.nome, email: usuario.email, criado_em: usuario.criado_em })
})

// Solicita recuperação de senha. Responde igual exista ou não o e-mail
// (não revela quais contas estão cadastradas).
router.post('/recuperar-senha', async (req, res) => {
  const { email } = req.body
  if (!email || !String(email).includes('@')) {
    return res.status(400).json({ erro: 'Informe um e-mail válido.' })
  }
  const chave = String(email).trim().toLowerCase()
  let existe = null

  try {
    const resultado = await banco.query('SELECT id FROM usuarios WHERE email = $1', [chave])
    existe = resultado.rows[0] || null
  } catch (erro) {
    if (!eErroDeConexao(erro)) {
      console.error(erro)
      return res.status(500).json({ erro: 'Não foi possível iniciar a recuperação de senha.' })
    }
    console.warn('PostgreSQL indisponível, usando armazenamento local:', erro.code || erro.message)
    existe = local.buscarPorEmail(chave)
  }

  let token = null
  if (existe) token = criarToken(chave)
  // Sem servidor de e-mail configurado, devolvemos o token na resposta para
  // testes locais. Em produção, substitua por envio de e-mail real.
  return res.json({
    mensagem: 'Se este e-mail estiver cadastrado, enviaremos as instruções de recuperação.',
    token,
  })
})

// Redefine a senha usando o token recebido na recuperação
router.post('/redefinir-senha', async (req, res) => {
  const { token, senha } = req.body
  if (!token || !senha || senha.length < 6) {
    return res.status(400).json({ erro: 'Informe o token e uma nova senha com pelo menos 6 caracteres.' })
  }
  const email = validarToken(token)
  if (!email) {
    return res.status(400).json({ erro: 'Token de recuperação inválido ou expirado. Solicite um novo.' })
  }
  const senhaHash = await bcrypt.hash(senha, 10)

  try {
    const resultado = await banco.query(
      'UPDATE usuarios SET senha_hash = $1 WHERE email = $2 RETURNING id',
      [senhaHash, email]
    )
    if (resultado.rows[0]) {
      consumirToken(token) // uso único
      return res.json({ mensagem: 'Senha redefinida com sucesso. Já pode entrar com a nova senha.', armazenamento: 'postgres' })
    }
  } catch (erro) {
    if (!eErroDeConexao(erro)) {
      console.error(erro)
      return res.status(500).json({ erro: 'Não foi possível redefinir a senha.' })
    }
    console.warn('PostgreSQL indisponível, usando armazenamento local:', erro.code || erro.message)
  }

  // Fallback local
  const atualizado = local.atualizarSenha(email, senhaHash)
  if (!atualizado) {
    consumirToken(token) // invalida mesmo se usuário não existir, evita reuso
    return res.status(404).json({ erro: 'Usuário não encontrado.' })
  }
  consumirToken(token) // uso único
  return res.json({ mensagem: 'Senha redefinida com sucesso. Já pode entrar com a nova senha.', armazenamento: 'local' })
})

export default router
