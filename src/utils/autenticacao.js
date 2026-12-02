// Helpers de autenticação: salvam/leem o token e o usuário logado no navegador.

export function pegarToken() {
  return localStorage.getItem('finora_token')
}

export function pegarUsuario() {
  try {
    return JSON.parse(localStorage.getItem('finora_usuario') || 'null')
  } catch {
    return null
  }
}

export function salvarSessao(token, usuario) {
  localStorage.setItem('finora_token', token)
  localStorage.setItem('finora_usuario', JSON.stringify(usuario))
}

export function limparSessao() {
  localStorage.removeItem('finora_token')
  localStorage.removeItem('finora_usuario')
}
