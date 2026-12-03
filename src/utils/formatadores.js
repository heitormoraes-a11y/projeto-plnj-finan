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
  const { preferencias, taxa } = usarPreferencias()
  return (valor, moedaOverride) => {
    const moedaExibicao = moedaOverride || preferencias.moeda
    // Valores do sistema (financeiro) estão em BRL: converte pela taxa.
    // Valores de produto têm moeda própria (moedaOverride): exibe como estão.
    const fator = moedaOverride ? 1 : taxa
    return formatarMoeda(Number(valor || 0) * fator, moedaExibicao, preferencias.idioma)
  }
}
