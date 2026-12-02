// Funções de formatação usadas em várias telas.

// Formata um número como moeda. Moeda padrão: real.
export function formatarMoeda(valor, moeda = 'BRL') {
  return Number(valor || 0).toLocaleString('pt-BR', {
    style: 'currency',
    currency: moeda,
  })
}
