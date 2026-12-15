import { Router } from 'express'
import bcrypt from 'bcryptjs'
import { banco, bancoIndisponivel } from '../config/database.js'
import { verificarToken } from '../middleware/verificarToken.js'
import { criarToken, redefinirSenhaComToken } from '../services/recuperacaoSenha.js'
import { enviarLinkRecuperacao, emailRecuperacaoConfigurado } from '../services/email.js'
import { limiteLogin, limiteCadastro, limiteRecuperacao } from '../seguranca/rateLimit.js'
import {
  schemaCadastro,
  schemaLogin,
  schemaRecuperacao,
  schemaRedefinirSenha,
  schemaPerfil,
  schemaPreferencias,
  validar,
} from '../seguranca/validacao.js'
import { criarSessao, rotacionarSessao, revogarSessao } from '../seguranca/sessoes.js'
import { log, logErro } from '../seguranca/logger.js'

const router = Router()
function definirCookieRefresh(res, token) {
  res.cookie('planpay_refresh', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/api/usuarios',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  })
}

function limparCookieRefresh(res) {
  res.clearCookie('planpay_refresh', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/api/usuarios',
  })
}

function responderErroBanco(res, operacao, erro, mensagem) {
  logErro(operacao, erro)
  if (bancoIndisponivel(erro)) {
    return res.status(503).json({
      erro: 'Banco de dados indisponível. Nenhum dado foi salvo; tente novamente mais tarde.',
    })
  }
  return res.status(500).json({ erro: mensagem })
}

router.post('/cadastro', limiteCadastro, validar(schemaCadastro), async (req, res) => {
  const { nome, email, senha } = req.body
  const cliente = await banco.connect().catch((erro) => {
    responderErroBanco(res, 'cadastro', erro, 'Não foi possível criar a conta.')
    return null
  })
  if (!cliente) return

  try {
    await cliente.query('BEGIN')
    const senhaHash = await bcrypt.hash(senha, 12)
    const resultado = await cliente.query(
      'INSERT INTO usuarios (nome, email, senha_hash) VALUES ($1, $2, $3) RETURNING id, nome, email',
      [nome, email, senhaHash],
    )
    const usuario = resultado.rows[0]
    const sessao = await criarSessao(usuario, cliente)
    await cliente.query('COMMIT')
    definirCookieRefresh(res, sessao.tokenRefresh)
    return res.status(201).json({
      usuario,
      tokenAcesso: sessao.tokenAcesso,
      expiraEmSeg: sessao.expiraEmSeg,
      armazenamento: 'postgres',
    })
  } catch (erro) {
    await cliente.query('ROLLBACK')
    if (erro.code === '23505') return res.status(409).json({ erro: 'Este e-mail já está cadastrado.' })
    return responderErroBanco(res, 'cadastro', erro, 'Não foi possível criar a conta.')
  } finally {
    cliente.release()
  }
})

router.post('/login', limiteLogin, validar(schemaLogin), async (req, res) => {
  try {
    const resultado = await banco.query('SELECT id, nome, email, senha_hash FROM usuarios WHERE email = $1', [req.body.email])
    const usuario = resultado.rows[0]
    if (!usuario || !(await bcrypt.compare(req.body.senha, usuario.senha_hash))) {
      return res.status(401).json({ erro: 'E-mail ou senha incorretos.' })
    }
    const sessao = await criarSessao(usuario)
    definirCookieRefresh(res, sessao.tokenRefresh)
    return res.json({
      usuario: { id: usuario.id, nome: usuario.nome, email: usuario.email },
      tokenAcesso: sessao.tokenAcesso,
      expiraEmSeg: sessao.expiraEmSeg,
      armazenamento: 'postgres',
    })
  } catch (erro) {
    return responderErroBanco(res, 'login', erro, 'Não foi possível entrar.')
  }
})

router.post('/atualizar-token', async (req, res) => {
  const tokenRefresh = req.cookies?.planpay_refresh
  if (typeof tokenRefresh !== 'string' || tokenRefresh.length !== 64) {
    limparCookieRefresh(res)
    return res.status(400).json({ erro: 'Token de renovação inválido.' })
  }
  try {
    const sessao = await rotacionarSessao(tokenRefresh)
    if (!sessao) {
      limparCookieRefresh(res)
      return res.status(401).json({ erro: 'Sessão inválida ou expirada. Entre novamente.' })
    }
    definirCookieRefresh(res, sessao.tokenRefresh)
    return res.json({
      tokenAcesso: sessao.tokenAcesso,
      expiraEmSeg: sessao.expiraEmSeg,
      usuario: sessao.usuario,
    })
  } catch (erro) {
    return responderErroBanco(res, 'atualizar-token', erro, 'Não foi possível renovar a sessão.')
  }
})

router.post('/logout', async (req, res) => {
  const tokenRefresh = req.cookies?.planpay_refresh
  if (typeof tokenRefresh === 'string') {
    try {
      await revogarSessao(tokenRefresh)
    } catch (erro) {
      limparCookieRefresh(res)
      return responderErroBanco(res, 'logout', erro, 'Não foi possível encerrar a sessão no servidor.')
    }
  }
  limparCookieRefresh(res)
  return res.json({ ok: true })
})

router.get('/me', verificarToken, async (req, res) => {
  try {
    const resultado = await banco.query(
      'SELECT id, nome, email, criado_em FROM usuarios WHERE id = $1',
      [req.usuario.id],
    )
    if (!resultado.rows[0]) return res.status(404).json({ erro: 'Usuário não encontrado.' })
    return res.json(resultado.rows[0])
  } catch (erro) {
    return responderErroBanco(res, 'me', erro, 'Não foi possível carregar o perfil.')
  }
})

router.put('/me', verificarToken, validar(schemaPerfil), async (req, res) => {
  try {
    const resultado = await banco.query(
      'UPDATE usuarios SET nome = $1, email = $2 WHERE id = $3 RETURNING id, nome, email, criado_em',
      [req.body.nome, req.body.email, req.usuario.id],
    )
    if (!resultado.rows[0]) return res.status(404).json({ erro: 'Usuário não encontrado.' })
    return res.json(resultado.rows[0])
  } catch (erro) {
    if (erro.code === '23505') return res.status(409).json({ erro: 'Este e-mail já está cadastrado.' })
    return responderErroBanco(res, 'perfil-put', erro, 'Não foi possível atualizar o perfil.')
  }
})

router.get('/preferencias', verificarToken, async (req, res) => {
  try {
    const resultado = await banco.query(
      'SELECT idioma, moeda FROM preferencias_usuario WHERE usuario_id = $1',
      [req.usuario.id],
    )
    return res.json(resultado.rows[0] || { idioma: 'pt-BR', moeda: 'BRL' })
  } catch (erro) {
    return responderErroBanco(res, 'preferencias-get', erro, 'Não foi possível carregar as preferências.')
  }
})

router.put('/preferencias', verificarToken, validar(schemaPreferencias), async (req, res) => {
  try {
    const resultado = await banco.query(
      `INSERT INTO preferencias_usuario (usuario_id, idioma, moeda)
       VALUES ($1, $2, $3)
       ON CONFLICT (usuario_id) DO UPDATE SET idioma = EXCLUDED.idioma,
       moeda = EXCLUDED.moeda, atualizado_em = CURRENT_TIMESTAMP
       RETURNING idioma, moeda`,
      [req.usuario.id, req.body.idioma, req.body.moeda],
    )
    return res.json(resultado.rows[0])
  } catch (erro) {
    return responderErroBanco(res, 'preferencias-put', erro, 'Não foi possível salvar as preferências.')
  }
})

router.post('/recuperar-senha', limiteRecuperacao, validar(schemaRecuperacao), async (req, res) => {
  const emProducao = process.env.NODE_ENV === 'production'
  if (emProducao && !emailRecuperacaoConfigurado()) {
    return res.status(503).json({
      erro: 'Recuperação indisponível. O serviço de e-mail precisa ser configurado pelo responsável pela aplicação.',
    })
  }

  try {
    const resultado = await banco.query('SELECT id FROM usuarios WHERE email = $1', [req.body.email])
    const usuario = resultado.rows[0]
    if (usuario) {
      const token = await criarToken(usuario.id)
      if (emProducao) {
        await enviarLinkRecuperacao(req.body.email, token)
      } else {
        return res.json({
          mensagem: 'Token de desenvolvimento gerado; ele expira em uma hora.',
          token,
        })
      }
    }
    return res.json({
      mensagem: 'Se este e-mail estiver cadastrado, as instruções de recuperação foram enviadas.',
    })
  } catch (erro) {
    return responderErroBanco(res, 'recuperar-senha', erro, 'Não foi possível iniciar a recuperação de senha.')
  }
})

router.post('/redefinir-senha', validar(schemaRedefinirSenha), async (req, res) => {
  try {
    const senhaHash = await bcrypt.hash(req.body.senha, 12)
    const usuarioId = await redefinirSenhaComToken(req.body.token, senhaHash)
    if (!usuarioId) {
      return res.status(400).json({ erro: 'Token de recuperação inválido ou expirado. Solicite um novo.' })
    }
    log.info({ usuarioId }, 'senha_redefinida_sessoes_revogadas')
    return res.json({ mensagem: 'Senha redefinida com sucesso. Entre novamente com a nova senha.' })
  } catch (erro) {
    return responderErroBanco(res, 'redefinir-senha', erro, 'Não foi possível redefinir a senha.')
  }
})

router.delete('/conta', verificarToken, async (req, res) => {
  try {
    const resultado = await banco.query(
      'DELETE FROM usuarios WHERE id = $1 RETURNING id',
      [req.usuario.id],
    )
    if (!resultado.rows[0]) return res.status(404).json({ erro: 'Conta não encontrada.' })
    limparCookieRefresh(res)
    log.info({ usuarioId: req.usuario.id }, 'conta_excluida_lgpd')
    return res.json({ mensagem: 'Sua conta e todos os dados vinculados foram excluídos permanentemente.' })
  } catch (erro) {
    return responderErroBanco(res, 'excluir-conta', erro, 'Não foi possível excluir a conta.')
  }
})

export default router
