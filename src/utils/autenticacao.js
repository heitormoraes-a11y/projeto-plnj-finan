// Helpers de autenticação: salvam/leem os tokens e o usuário logado no navegador.

// =============================================================
// CONTEXTO PARA IA/DEV (autenticação):
// - A sessão vive no localStorage do navegador nestas chaves:
//     "planpay_token"   → token de ACESSO (JWT, 15 min)
//     "planpay_refresh" → refresh token opaco (7 dias, uso único)
//     "planpay_usuario" → JSON { id, nome, email }
// - Migração: quem tinha sessão do nome antigo ("finora_*") é movido
//   automaticamente para as novas chaves na primeira carga (migrarChaves).
// - Chamadas à API passam "Authorization: Bearer <token>" (api.js renova
//   automaticamente com POST /usuarios/atualizar-token quando expira —
//   ver src/services/api.js).
// - Logout deve chamar revogarSessaoRemota() ANTES de limpar o localStorage
//   (POST /usuarios/logout invalida o refresh no servidor).
// - LGPD: exclusão de conta em pages/Perfil.jsx → DELETE /usuarios/conta.
// =============================================================

// Renomeou o app: move chaves antigas (finora_*) para as novas (planpay_*)
function migrarChaves() {
  const pares = [
    ['finora_token', 'planpay_token'],
    ['finora_refresh', 'planpay_refresh'],
    ['finora_usuario', 'planpay_usuario'],
    ['finora_preferencias', 'planpay_preferencias'],
    ['finora_aceite_armazenamento', 'planpay_aceite_armazenamento'],
  ]
  for (const [antiga, nova] of pares) {
    const valor = localStorage.getItem(antiga)
    if (valor !== null && localStorage.getItem(nova) === null) {
      localStorage.setItem(nova, valor)
      localStorage.removeItem(antiga)
    }
  }
}
try { migrarChaves() } catch { /* localStorage indisponível */ }

export function pegarToken() {
  return localStorage.getItem('planpay_token')
}

export function pegarRefresh() {
  return localStorage.getItem('planpay_refresh')
}

export function pegarUsuario() {
  try {
    return JSON.parse(localStorage.getItem('planpay_usuario') || 'null')
  } catch {
    return null
  }
}

// Aceita tanto { tokenAcesso, tokenRefresh } (novo backend) quanto
// { token } legado, para não quebrar durante transição.
export function salvarSessao(sessao, usuario) {
  if (sessao.tokenAcesso) localStorage.setItem('planpay_token', sessao.tokenAcesso)
  else if (sessao.token) localStorage.setItem('planpay_token', sessao.token)
  if (sessao.tokenRefresh) localStorage.setItem('planpay_refresh', sessao.tokenRefresh)
  localStorage.setItem('planpay_usuario', JSON.stringify(usuario))
}

export function limparSessao() {
  localStorage.removeItem('planpay_token')
  localStorage.removeItem('planpay_refresh')
  localStorage.removeItem('planpay_usuario')
}
