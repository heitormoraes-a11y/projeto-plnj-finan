// Sess�es com refresh token revog�vel (item 7 do plano de seguran�a).
// Modelo:
//  - tokenAcesso: JWT de CURTA dura��o (15 min), enviado em cada requisi��o.
//  - tokenRefresh: opaco, aleat�rio, uso �nico, 7 dias, guardado em mem�ria
//    (Map) atrelado ao id do usu�rio. Cada uso entrega um NOVO par
//    (rota��o) e o antigo � consumido � reuso = sess�o comprometida,
//    todas as sess�es do usu�rio s�o revogadas.
//  - POST /logout revoga explicitamente o refresh token recebido.
// Em mem�ria por ser processo �nico em dev; em produ��o multi-inst�ncia,
// mover o Map para Redis/Postgres (tabela sessoes) sem mudar a interface.
import crypto from 'node:crypto'
import jwt from 'jsonwebtoken'
import { log } from './logger.js'

const SESSOES = new Map() // tokenRefresh -> { usuarioId, criadoEm, expiraEm, usado }
const DURACAO_REFRESH_MS = 7 * 24 * 60 * 60 * 1000 // 7 dias
const DURACAO_ACESSO_SEG = 15 * 60 // 15 min

function limparExpirados() {
  const agora = Date.now()
  for (const [token, s] of SESSOES) {
    if (s.expiraEm < agora) SESSOES.delete(token)
  }
}

export function criarSessao(usuario) {
  limparExpirados()
  const tokenRefresh = crypto.randomBytes(32).toString('hex')
  SESSOES.set(tokenRefresh, {
    usuarioId: usuario.id,
    criadoEm: Date.now(),
    expiraEm: Date.now() + DURACAO_REFRESH_MS,
    usado: false,
  })
  const tokenAcesso = jwt.sign({ id: usuario.id, email: usuario.email }, process.env.JWT_SECRET, {
    expiresIn: DURACAO_ACESSO_SEG,
  })
  return { tokenAcesso, tokenRefresh, expiraEmSeg: DURACAO_ACESSO_SEG }
}

// Valida o refresh e emite um novo par (rota��o). Se o token j� foi usado,
// consideramos reuso indevido e revogamos TODAS as sess�es do usu�rio.
export function rotacionarSessao(tokenRefresh) {
  const sessao = SESSOES.get(String(tokenRefresh || ''))
  if (!sessao) return null
  if (sessao.usado || sessao.expiraEm < Date.now()) {
    SESSOES.delete(String(tokenRefresh))
    if (sessao.usado) {
      log.warn({ usuarioId: sessao.usuarioId }, 'refresh_reutilizado_revogando_todas')
      for (const [token, s] of SESSOES) {
        if (s.usuarioId === sessao.usuarioId) SESSOES.delete(token)
      }
    }
    return null
  }
  sessao.usado = true
  SESSOES.delete(String(tokenRefresh))
  return { usuarioId: sessao.usuarioId }
}

// Busca o usu�rio id de um refresh token v�lido (sem rotacionar) � para logout
export function donoDaSessao(tokenRefresh) {
  const sessao = SESSOES.get(String(tokenRefresh || ''))
  if (!sessao || sessao.usado || sessao.expiraEm < Date.now()) return null
  return sessao.usuarioId
}

export function revogarSessao(tokenRefresh) {
  return SESSOES.delete(String(tokenRefresh || ''))
}

export function revogarTodasDoUsuario(usuarioId) {
  let removidas = 0
  for (const [token, s] of SESSOES) {
    if (s.usuarioId === usuarioId) {
      SESSOES.delete(token)
      removidas += 1
    }
  }
  return removidas
}

export { DURACAO_ACESSO_SEG, DURACAO_REFRESH_MS }
