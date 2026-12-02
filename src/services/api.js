const ENDERECO_API = import.meta.env.VITE_API_URL || 'http://localhost:3000/api'

export async function requisicao(caminho, opcoes = {}) {
  const token = localStorage.getItem('finora_token')
  const resposta = await fetch(`${ENDERECO_API}${caminho}`, {
    ...opcoes,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...opcoes.headers,
    },
  })

  const dados = await resposta.json().catch(() => ({}))
  if (!resposta.ok) throw new Error(dados.erro || 'Não foi possível concluir a solicitação.')
  return dados
}
