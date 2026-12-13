import crypto from 'node:crypto'
import jwt from 'jsonwebtoken'
import { banco } from '../config/database.js'

const DURACAO_REFRESH_MS = 7 * 24 * 60 * 60 * 1000
const DURACAO_ACESSO_SEG = 15 * 60

function hashToken(token) {
  return crypto.createHash('sha256').update(String(token)).digest('hex')
}

function criarTokenAcesso(usuario) {
  return jwt.sign({ id: usuario.id, email: usuario.email }, process.env.JWT_SECRET, {
    expiresIn: DURACAO_ACESSO_SEG,
  })
}

export async function criarSessao(usuario, executor = banco) {
  const tokenRefresh = crypto.randomBytes(32).toString('hex')
  await executor.query(
    'INSERT INTO sessoes (token_hash, usuario_id, expira_em) VALUES ($1, $2, $3)',
    [hashToken(tokenRefresh), usuario.id, new Date(Date.now() + DURACAO_REFRESH_MS)],
  )
  return {
    tokenAcesso: criarTokenAcesso(usuario),
    tokenRefresh,
    expiraEmSeg: DURACAO_ACESSO_SEG,
  }
}

export async function rotacionarSessao(tokenRefresh) {
  const cliente = await banco.connect()
  try {
    await cliente.query('BEGIN')
    const resultado = await cliente.query(
      'SELECT usuario_id, expira_em, usado_em FROM sessoes WHERE token_hash = $1 FOR UPDATE',
      [hashToken(tokenRefresh)],
    )
    const sessao = resultado.rows[0]
    if (!sessao) {
      await cliente.query('COMMIT')
      return null
    }

    if (sessao.usado_em || new Date(sessao.expira_em).getTime() <= Date.now()) {
      if (sessao.usado_em) {
        await cliente.query('DELETE FROM sessoes WHERE usuario_id = $1', [sessao.usuario_id])
      } else {
        await cliente.query('DELETE FROM sessoes WHERE token_hash = $1', [hashToken(tokenRefresh)])
      }
      await cliente.query('COMMIT')
      return null
    }

    const usuarioResultado = await cliente.query(
      'SELECT id, nome, email FROM usuarios WHERE id = $1',
      [sessao.usuario_id],
    )
    const usuario = usuarioResultado.rows[0]
    if (!usuario) {
      await cliente.query('DELETE FROM sessoes WHERE usuario_id = $1', [sessao.usuario_id])
      await cliente.query('COMMIT')
      return null
    }

    await cliente.query(
      'UPDATE sessoes SET usado_em = CURRENT_TIMESTAMP WHERE token_hash = $1',
      [hashToken(tokenRefresh)],
    )
    const tokens = await criarSessao(usuario, cliente)
    await cliente.query('COMMIT')
    return { usuario, ...tokens }
  } catch (erro) {
    await cliente.query('ROLLBACK')
    throw erro
  } finally {
    cliente.release()
  }
}

export async function revogarSessao(tokenRefresh) {
  const resultado = await banco.query(
    'DELETE FROM sessoes WHERE token_hash = $1 RETURNING usuario_id',
    [hashToken(tokenRefresh)],
  )
  return resultado.rows[0]?.usuario_id ?? null
}

export async function revogarTodasDoUsuario(usuarioId, executor = banco) {
  const resultado = await executor.query('DELETE FROM sessoes WHERE usuario_id = $1', [usuarioId])
  return resultado.rowCount
}

export { DURACAO_ACESSO_SEG, DURACAO_REFRESH_MS }
