// =============================================================
// CONTEXTO PARA IA/DEV:
// - Único ponto de saída HTTP do frontend. ENDERECO_API vem de
//   VITE_API_URL (arquivo .env na raiz, ver .env.example) ou cai em
//   http://localhost:3000/api — mesma porta do Express (server.js).
// - Adiciona "Authorization: Bearer <token>" de "planpay_token" (15 min).
// - Renovação automática: se receber 401, chama POST /usuarios/atualizar-token
//   com o cookie HttpOnly de refresh uma vez
//   e repete a requisição original. Refresh inválido → limpa a sessão.
// - Erros HTTP viram Error(dados.erro); páginas mostram em <p role="alert">.
// =============================================================
const ENDERECO_API = import.meta.env.VITE_API_URL || 'http://localhost:3000/api'

import { limparSessao } from '../utils/autenticacao'

let renovando = null

// Troca o cookie HttpOnly de refresh por um novo par de sessão.
async function renovarSessao() {
  if (!renovando) {
    renovando = fetch(`${ENDERECO_API}/usuarios/atualizar-token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
    })
      .then(async (resposta) => {
        if (!resposta.ok) return null
        const dados = await resposta.json()
        if (dados.tokenAcesso) localStorage.setItem('planpay_token', dados.tokenAcesso)
        return Boolean(dados.tokenAcesso)
      })
      .catch(() => false)
      .finally(() => {
        renovando = null
      })
  }
  return renovando
}

export async function requisicao(caminho, opcoes = {}) {
  const token = localStorage.getItem('planpay_token')

  const resposta = await fetch(`${ENDERECO_API}${caminho}`, {
    ...opcoes,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...opcoes.headers,
    },
  })

  // Token de acesso expirado (15 min): tenta renovar uma vez e repete.
  if (resposta.status === 401 && !caminho.startsWith('/usuarios/login') && !caminho.startsWith('/usuarios/cadastro') && !caminho.startsWith('/usuarios/atualizar-token')) {
    const renovou = await renovarSessao()
    if (renovou) return requisicao(caminho, opcoes)
    limparSessao()
  }

  const dados = await resposta.json().catch(() => ({}))
  if (!resposta.ok) throw new Error(dados.erro || 'Não foi possível concluir a solicitação.')
  return dados
}
