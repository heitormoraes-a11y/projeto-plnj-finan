import OpenAI from 'openai'

export async function explicarAnalise(dados) {
  if (!process.env.OPENAI_API_KEY) {
    return {
      disponivel: false,
      explicacao: 'A análise numérica foi calculada pelo planpay. Configure OPENAI_API_KEY no backend/.env para habilitar a explicação por IA.',
    }
  }

  const cliente = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
  const resposta = await cliente.chat.completions.create({
    model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
    messages: [
      {
        role: 'system',
        content: 'Explique de forma simples uma análise de orçamento pessoal. Use somente os números fornecidos. Não invente dados, taxas, descontos ou garantias. Não substitua orientação financeira profissional.',
      },
      { role: 'user', content: JSON.stringify(dados) },
    ],
  })

  return { disponivel: true, explicacao: resposta.choices[0]?.message?.content || '' }
}
