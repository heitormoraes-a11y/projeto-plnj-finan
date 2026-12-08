// =============================================================
// CONTEXTO PARA IA/DEV:
// - Único ponto de saída HTTP do frontend. ENDERECO_API vem de
//   VITE_API_URL (arquivo .env na raiz, ver .env.example) ou cai em
//   http://localhost:3000/api — mesma porta do Express (server.js).
// - Adiciona "Authorization: Bearer <token>" de "planpay_token" (15 min).
// - Renovação automática: se receber 401 e houver "planpay_refresh",
//   chama POST /usuarios/atualizar-token (refresh de uso único) uma vez
//   e repete a requisição original. Refresh inválido → limpa a sessão.
// - Erros HTTP viram Error(dados.erro); páginas mostram em <p role="alert">.
// =============================================================
const ENDERECO_API = import.meta.env.VITE_API_URL || 'http://localhost:3000/api'

import { pegarRefresh, limparSessao } from '../utils/autenticacao'

let renovando = null

// Troca o refresh token por um novo par (o backend rotaciona: cada refresh
// só pode ser usado uma vez; reuso revoga todas as sessões do usuário).
async function renovarSessao() {
  const tokenRefresh = pegarRefresh()
  if (!tokenRefresh) return false
  if (!renovando) {
    renovando = fetch(`${ENDERECO_API}/usuarios/atualizar-token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tokenRefresh }),
    })
      .then(async (resposta) => {
        if (!resposta.ok) return null
        const dados = await resposta.json()
        if (dados.tokenAcesso) localStorage.setItem('planpay_token', dados.tokenAcesso)
        if (dados.tokenRefresh) localStorage.setItem('planpay_refresh', dados.tokenRefresh)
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
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...opcoes.headers,
    },
  })

  // Token de acesso expirado (15 min): tenta renovar uma vez e repete.
  if (resposta.status === 401 && pegarRefresh() && !caminho.startsWith('/usuarios/login') && !caminho.startsWith('/usuarios/cadastro') && !caminho.startsWith('/usuarios/atualizar-token')) {
    const renovou = await renovarSessao()
    if (renovou) return requisicao(caminho, opcoes)
    limparSessao()
  }

  const dados = await resposta.json().catch(() => ({}))
  if (!resposta.ok) throw new Error(dados.erro || 'Não foi possível concluir a solicitação.')
  return dados
}
