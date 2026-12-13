// JWT curto fica no navegador; o refresh token é mantido em cookie HttpOnly.

// Renomeou o app: move chaves antigas (finora_*) para as novas (planpay_*)
function migrarChaves() {
  const pares = [
    ['finora_token', 'planpay_token'],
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
    localStorage.removeItem('finora_refresh')
    localStorage.removeItem('planpay_refresh')
  }
}
try { migrarChaves() } catch { /* localStorage indisponível */ }

export function pegarToken() {
  return localStorage.getItem('planpay_token')
}

export function pegarUsuario() {
  try {
    return JSON.parse(localStorage.getItem('planpay_usuario') || 'null')
  } catch {
    return null
  }
}

// Aceita o token de acesso atual e o formato legado durante a migração.
export function salvarSessao(sessao, usuario) {
  if (sessao.tokenAcesso) localStorage.setItem('planpay_token', sessao.tokenAcesso)
  else if (sessao.token) localStorage.setItem('planpay_token', sessao.token)
  localStorage.setItem('planpay_usuario', JSON.stringify(usuario))
}

export function limparSessao() {
  localStorage.removeItem('planpay_token')
  localStorage.removeItem('planpay_usuario')
}
