// =============================================================
// CONTEXTO PARA IA/DEV:
// - Fluxo de auth: POST /cadastro e /login devolvem { usuario, tokenAcesso,
//   tokenRefresh }. tokenAcesso = JWT de 15 min; tokenRefresh = opaco de 7
//   dias, uso único (rotação em POST /atualizar-token; reuso revoga tudo).
//   POST /logout revoga o refresh token. Ver seguranca/sessoes.js.
// - O FRONTEND guarda os tokens em localStorage nas chaves
//   "planpay_token" e "planpay_refresh" (ver src/utils/autenticacao.js) e
//   envia "Authorization: Bearer <tokenAcesso>" (verificarToken.js).
// - Validação: zod (seguranca/validacao.js) valida/sanitiza todo body antes
//   de qualquer query. Rate limit: seguranca/rateLimit.js.
// - LGPD: DELETE /conta (rota abaixo) exclui a conta e os dados ligados e
//   revoga todas as sessões do usuário.
// - Erros de conexão com o Postgres caem no fallback local
//   (services/armazenamentoUsuarios.js, arquivo backend/data/usuarios.json).
// - Logs: pino (seguranca/logger.js) — nunca logar senha/token.
// =============================================================
import { Router } from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { banco } from '../config/database.js'
import { verificarToken } from '../middleware/verificarToken.js'
import { criarToken, validarToken, consumirToken } from '../services/recuperacaoSenha.js'
import * as local from '../services/armazenamentoUsuarios.js'
import { limiteLogin, limiteCadastro, limiteRecuperacao } from '../seguranca/rateLimit.js'
import {
  schemaCadastro,
  schemaLogin,
  schemaRecuperacao,
  schemaRedefinirSenha,
  schemaPerfil,
  validar,
} from '../seguranca/validacao.js'
import {
  criarSessao,
  rotacionarSessao,
  donoDaSessao,
  revogarSessao,
  revogarTodasDoUsuario,
} from '../seguranca/sessoes.js'
import { log, logErro } from '../seguranca/logger.js'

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
router.post('/cadastro', limiteCadastro, validar(schemaCadastro), async (req, res) => {
  const { nome, email, senha } = req.body // já validados/sanitizados pelo zod

  const senhaHash = await bcrypt.hash(senha, 10)

  try {
    const resultado = await banco.query(
      'INSERT INTO usuarios (nome, email, senha_hash) VALUES ($1, $2, $3) RETURNING id, nome, email',
      [nome, email, senhaHash]
    )
    const usuario = resultado.rows[0]
    const sessao = criarSessao(usuario)
    return res.status(201).json({ usuario, ...sessao, armazenamento: 'postgres' })
  } catch (erro) {
    if (erro.code === '23505') return res.status(409).json({ erro: 'Este e-mail já está cadastrado.' })
    if (!eErroDeConexao(erro)) {
      logErro('cadastro', erro)
      return res.status(500).json({ erro: 'Não foi possível criar a conta.' })
    }
    log.warn({ codigo: erro.code }, 'postgres_indisponivel_fallback_local')
  }

  // Fallback local
  if (local.buscarPorEmail(email)) {
    return res.status(409).json({ erro: 'Este e-mail já está cadastrado.' })
  }
  const usuario = local.criar({ nome, email, senhaHash })
  const sessao = criarSessao(usuario)
  return res.status(201).json({ usuario, ...sessao, armazenamento: 'local' })
})

// Login. Usa PostgreSQL; se inacessível, usa o arquivo local.
router.post('/login', limiteLogin, validar(schemaLogin), async (req, res) => {
  const { email, senha } = req.body

  let usuario = null
  let origem = 'postgres'
  try {
    const resultado = await banco.query('SELECT * FROM usuarios WHERE email = $1', [email])
    usuario = resultado.rows[0]
  } catch (erro) {
    if (!eErroDeConexao(erro)) {
      logErro('login', erro)
      return res.status(500).json({ erro: 'Não foi possível entrar.' })
    }
    log.warn({ codigo: erro.code }, 'postgres_indisponivel_fallback_local')
    origem = 'local'
    usuario = local.buscarPorEmail(email)
  }

  if (!usuario || !(await bcrypt.compare(senha, usuario.senha_hash))) {
    return res.status(401).json({ erro: 'E-mail ou senha incorretos.' })
  }
  const sessao = criarSessao({ id: usuario.id, email: usuario.email })
  return res.json({
    usuario: { id: usuario.id, nome: usuario.nome, email: usuario.email },
    ...sessao,
    armazenamento: origem,
  })
})

// Troca o refresh token (uso único) por um novo par de tokens.
router.post('/atualizar-token', async (req, res) => {
  const { tokenRefresh } = req.body || {}
  if (!tokenRefresh || typeof tokenRefresh !== 'string') {
    return res.status(400).json({ erro: 'Informe o tokenRefresh.' })
  }
  const resultado = rotacionarSessao(tokenRefresh)
  if (!resultado) return res.status(401).json({ erro: 'Sessão inválida ou expirada. Entre novamente.' })

  // Recarrega nome/e-mail do usuário para embutir no novo token de acesso
  let usuario = null
  try {
    const r = await banco.query('SELECT id, email FROM usuarios WHERE id = $1', [resultado.usuarioId])
    usuario = r.rows[0]
  } catch (erro) {
    if (!eErroDeConexao(erro)) {
      logErro('atualizar-token', erro)
      return res.status(500).json({ erro: 'Não foi possível renovar a sessão.' })
    }
    usuario = local.buscarPorId(resultado.usuarioId)
  }
  if (!usuario) return res.status(401).json({ erro: 'Sessão inválida. Entre novamente.' })

  const sessao = criarSessao(usuario)
  return res.json({ ...sessao, usuario: { id: usuario.id, nome: usuario.nome, email: usuario.email } })
})

// Logout: revoga o refresh token desta sessão (o access token expira sozinho).
router.post('/logout', async (req, res) => {
  const { tokenRefresh } = req.body || {}
  if (tokenRefresh && typeof tokenRefresh === 'string') {
    const usuarioId = donoDaSessao(tokenRefresh)
    revogarSessao(tokenRefresh)
    log.info({ usuarioId }, 'logout_sessao_revogada')
  }
  return res.json({ ok: true })
})

router.get('/me', verificarToken, async (req, res) => {
  try {
    const resultado = await banco.query('SELECT id, nome, email, criado_em FROM usuarios WHERE id = $1', [req.usuario.id])
    if (resultado.rows[0]) return res.json(resultado.rows[0])
  } catch (erro) {
    if (!eErroDeConexao(erro)) {
      logErro('me', erro)
      return res.status(500).json({ erro: 'Não foi possível carregar o perfil.' })
    }
  }
  // Fallback local (busca por id ou por e-mail do token)
  const usuario = local.buscarPorId(req.usuario.id) || local.buscarPorEmail(req.usuario.email)
  if (!usuario) return res.status(404).json({ erro: 'Usuário não encontrado.' })
  return res.json({ id: usuario.id, nome: usuario.nome, email: usuario.email, criado_em: usuario.criado_em })
})

router.put('/me', verificarToken, validar(schemaPerfil), async (req, res) => {
  const { nome, email } = req.body
  try {
    const resultado = await banco.query(
      'UPDATE usuarios SET nome = $1, email = $2 WHERE id = $3 RETURNING id, nome, email, criado_em',
      [nome, email, req.usuario.id],
    )
    if (!resultado.rows[0]) return res.status(404).json({ erro: 'Usuário não encontrado.' })
    return res.json(resultado.rows[0])
  } catch (erro) {
    if (erro.code === '23505') return res.status(409).json({ erro: 'Este e-mail já está cadastrado.' })
    if (!eErroDeConexao(erro)) {
      logErro('perfil-put', erro)
      return res.status(500).json({ erro: 'Não foi possível atualizar o perfil.' })
    }
  }

  const atualizado = local.atualizarPerfil(req.usuario.id, nome, email)
  if (atualizado?.conflito) return res.status(409).json({ erro: 'Este e-mail já está cadastrado.' })
  if (!atualizado) return res.status(404).json({ erro: 'Usuário não encontrado.' })
  return res.json(atualizado)
})

// Solicita recuperação de senha. Responde igual exista ou não o e-mail
// (não revela quais contas estão cadastradas).
router.post('/recuperar-senha', limiteRecuperacao, validar(schemaRecuperacao), async (req, res) => {
  const { email } = req.body
  let existe = null

  try {
    const resultado = await banco.query('SELECT id FROM usuarios WHERE email = $1', [email])
    existe = resultado.rows[0] || null
  } catch (erro) {
    if (!eErroDeConexao(erro)) {
      logErro('recuperar-senha', erro)
      return res.status(500).json({ erro: 'Não foi possível iniciar a recuperação de senha.' })
    }
    log.warn({ codigo: erro.code }, 'postgres_indisponivel_fallback_local')
    existe = local.buscarPorEmail(email)
  }

  let token = null
  if (existe) token = criarToken(email)
  const resposta = {
    mensagem: 'Se este e-mail estiver cadastrado, enviaremos as instruções de recuperação.',
  }
  if (process.env.NODE_ENV !== 'production' && token) resposta.token = token
  return res.json(resposta)
})

// Redefine a senha usando o token recebido na recuperação
router.post('/redefinir-senha', validar(schemaRedefinirSenha), async (req, res) => {
  const { token, senha } = req.body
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
      revogarTodasDoUsuario(resultado.rows[0].id) // força novo login em todo dispositivo
      return res.json({ mensagem: 'Senha redefinida com sucesso. Já pode entrar com a nova senha.', armazenamento: 'postgres' })
    }
  } catch (erro) {
    if (!eErroDeConexao(erro)) {
      logErro('redefinir-senha', erro)
      return res.status(500).json({ erro: 'Não foi possível redefinir a senha.' })
    }
    log.warn({ codigo: erro.code }, 'postgres_indisponivel_fallback_local')
  }

  // Fallback local
  const atualizado = local.atualizarSenha(email, senhaHash)
  if (!atualizado) {
    consumirToken(token) // invalida mesmo se usuário não existir, evita reuso
    return res.status(404).json({ erro: 'Usuário não encontrado.' })
  }
  consumirToken(token) // uso único
  revogarTodasDoUsuario(atualizado.id)
  return res.json({ mensagem: 'Senha redefinida com sucesso. Já pode entrar com a nova senha.', armazenamento: 'local' })
})

// Exclui a própria conta e todos os dados vinculados (LGPD, art. 18, VI).
// Dados financeiros, metas e análises dependem do usuário por chave estrangeira
// com ON DELETE CASCADE no PostgreSQL, então somem com o registro do usuário.
router.delete('/conta', verificarToken, async (req, res) => {
  const { id, email } = req.usuario
  let removido = false
  let origem = 'postgres'

  try {
    const resultado = await banco.query('DELETE FROM usuarios WHERE id = $1 RETURNING id', [id])
    removido = Boolean(resultado.rows[0])
  } catch (erro) {
    if (!eErroDeConexao(erro)) {
      logErro('excluir-conta', erro)
      return res.status(500).json({ erro: 'Não foi possível excluir a conta.' })
    }
    log.warn({ codigo: erro.code }, 'postgres_indisponivel_fallback_local')
    origem = 'local'
    removido = Boolean(local.excluir(id, email))
  }

  // No modo local (arquivo JSON), dados financeiros ficam em outro arquivo: limpamos aqui.
  if (origem === 'local') {
    const { excluirTudo } = await import('../services/armazenamentoFinanceiro.js')
    excluirTudo(id)
  }

  if (!removido) return res.status(404).json({ erro: 'Conta não encontrada.' })
  revogarTodasDoUsuario(id) // LGPD + segurança: mata todas as sessões
  log.info({ usuarioId: id }, 'conta_excluida_lgpd')
  return res.json({ mensagem: 'Sua conta e todos os dados vinculados foram excluídos permanentemente.' })
})

export default router
