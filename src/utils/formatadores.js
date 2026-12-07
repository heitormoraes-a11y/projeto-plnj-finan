// Funções de formatação usadas em várias telas.

// Formata um número como moeda no idioma e moeda informados.
// Ex.: formatarMoeda(1999.9, 'USD', 'en-US') → $1,999.90
export function formatarMoeda(valor, moeda = 'BRL', idioma = 'pt-BR') {
  const mapaIdioma = {
    'pt-BR': 'pt-BR',
    'en-US': 'en-US',
    'es-AR': 'es-AR',
  }
  return Number(valor || 0).toLocaleString(mapaIdioma[idioma] || 'pt-BR', {
    style: 'currency',
    currency: moeda,
  })
}

// Gancho que usa as preferências do usuário (idioma e moeda).
// Separado do arquivo de funções puras para não importar React aqui em cima.
import { usarPreferencias } from '../contexto/PreferenciasContexto'

export function usarMoeda() {
  const { preferencias, taxa, cotacoes } = usarPreferencias()
  return (valor, moedaOverride) => {
    const moedaExibicao = preferencias.moeda
    const cotacaoOrigem = cotacoes?.[moedaOverride || 'BRL'] || 1
    const cotacaoDestino = cotacoes?.[moedaExibicao] || 1
    // Converte do valor original (BRL ou moeda do produto) para a moeda de exibição
    const valorConvertido = Number(valor || 0) * (cotacaoOrigem / cotacaoDestino)
    return formatarMoeda(valorConvertido, moedaExibicao, preferencias.idioma)
  }
}
