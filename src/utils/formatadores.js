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
  const { preferencias, cotacoes } = usarPreferencias()
  return (valor, moedaOverride) => {
    const moedaExibicao = preferencias.moeda
    const moedaOrigem = moedaOverride || 'BRL'
    if (moedaOrigem === moedaExibicao) {
      return formatarMoeda(valor, moedaOrigem, preferencias.idioma)
    }

    const cotacaoOrigem = moedaOrigem === 'BRL' ? 1 : cotacoes?.[moedaOrigem]
    const cotacaoDestino = moedaExibicao === 'BRL' ? 1 : cotacoes?.[moedaExibicao]
    if (
      !Number.isFinite(Number(cotacaoOrigem)) ||
      !Number.isFinite(Number(cotacaoDestino)) ||
      Number(cotacaoOrigem) <= 0 ||
      Number(cotacaoDestino) <= 0
    ) {
      return `${formatarMoeda(valor, moedaOrigem, preferencias.idioma)} (conversão indisponível)`
    }

    const valorBRL = Number(valor || 0) * Number(cotacaoOrigem)
    return formatarMoeda(valorBRL / Number(cotacaoDestino), moedaExibicao, preferencias.idioma)
  }
}
