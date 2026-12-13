import crypto from 'node:crypto'
import { banco } from '../config/database.js'

const VALIDADE_MS = 60 * 60 * 1000

function hashToken(token) {
  return crypto.createHash('sha256').update(String(token)).digest('hex')
}

export async function criarToken(usuarioId) {
  const token = crypto.randomBytes(24).toString('hex')
  const cliente = await banco.connect()
  try {
    await cliente.query('BEGIN')
    await cliente.query(
      'DELETE FROM tokens_recuperacao WHERE usuario_id = $1 AND usado_em IS NULL',
      [usuarioId],
    )
    await cliente.query(
      'INSERT INTO tokens_recuperacao (token_hash, usuario_id, expira_em) VALUES ($1, $2, $3)',
      [hashToken(token), usuarioId, new Date(Date.now() + VALIDADE_MS)],
    )
    await cliente.query('COMMIT')
    return token
  } catch (erro) {
    await cliente.query('ROLLBACK')
    throw erro
  } finally {
    cliente.release()
  }
}

export async function redefinirSenhaComToken(token, senhaHash) {
  const cliente = await banco.connect()
  try {
    await cliente.query('BEGIN')
    const resultado = await cliente.query(
      `UPDATE tokens_recuperacao
       SET usado_em = CURRENT_TIMESTAMP
       WHERE token_hash = $1 AND usado_em IS NULL AND expira_em > CURRENT_TIMESTAMP
       RETURNING usuario_id`,
      [hashToken(token)],
    )
    const usuarioId = resultado.rows[0]?.usuario_id
    if (!usuarioId) {
      await cliente.query('ROLLBACK')
      return null
    }

    await cliente.query('UPDATE usuarios SET senha_hash = $1 WHERE id = $2', [senhaHash, usuarioId])
    await cliente.query('DELETE FROM sessoes WHERE usuario_id = $1', [usuarioId])
    await cliente.query('COMMIT')
    return usuarioId
  } catch (erro) {
    await cliente.query('ROLLBACK')
    throw erro
  } finally {
    cliente.release()
  }
}
