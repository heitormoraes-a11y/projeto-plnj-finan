// Contexto de preferências do usuário: idioma e moeda de exibição.
// Salvo no navegador (localStorage) para manter a escolha entre páginas.

import { createContext, useContext, useEffect, useState } from 'react'
import { traduzir } from '../utils/traducoes'

// Moedas que o seletor oferece
export const MOEDAS = [
  { codigo: 'BRL', rotulo: 'BRL — Real brasileiro', simbolo: 'R$' },
  { codigo: 'USD', rotulo: 'USD — Dólar americano', simbolo: 'US$' },
  { codigo: 'EUR', rotulo: 'EUR — Euro', simbolo: '€' },
  { codigo: 'GBP', rotulo: 'GBP — Libra esterlina', simbolo: '£' },
  { codigo: 'JPY', rotulo: 'JPY — Iene', simbolo: '¥' },
  { codigo: 'ARS', rotulo: 'ARS — Peso argentino', simbolo: '$' },
  { codigo: 'MXN', rotulo: 'MXN — Peso mexicano', simbolo: '$' },
  { codigo: 'CAD', rotulo: 'CAD — Dólar canadense', simbolo: 'C$' },
  { codigo: 'AUD', rotulo: 'AUD — Dólar australiano', simbolo: 'A$' },
  { codigo: 'CNY', rotulo: 'CNY — Yuan', simbolo: '¥' },
  { codigo: 'CHF', rotulo: 'CHF — Franco suíço', simbolo: 'CHF' },
  { codigo: 'INR', rotulo: 'INR — Rupia indiana', simbolo: '₹' },
]

// Idiomas suportados
export const IDIOMAS = [
  { codigo: 'pt-BR', rotulo: 'Português (Brasil)' },
  { codigo: 'en-US', rotulo: 'English (US)' },
  { codigo: 'es-AR', rotulo: 'Español (Latinoamérica)' },
]

const PreferenciasContexto = createContext()

const PADRAO = { idioma: 'pt-BR', moeda: 'BRL' }

// Taxas de câmbio em cache (1 BRL equivale a X da moeda)
// Atualizadas de hora em hora pela AwesomeAPI
export function PreferenciasProvider({ children }) {
  const [preferencias, setPreferencias] = useState(() => {
    try {
      const salvo = localStorage.getItem('finora_preferencias')
      return salvo ? JSON.parse(salvo) : PADRAO
    } catch {
      return PADRAO
    }
  })
  const [taxa, setTaxa] = useState(1) // quanto vale 1 BRL na moeda escolhida

  // Salva no navegador sempre que muda
  useEffect(() => {
    localStorage.setItem('finora_preferencias', JSON.stringify(preferencias))
  }, [preferencias])

  // Busca a taxa de câmbio quando a moeda muda (ou a cada hora)
  useEffect(() => {
    if (preferencias.moeda === 'BRL') {
      setTaxa(1)
      return
    }
    let cancelado = false
    fetch(`https://economia.awesomeapi.com.br/json/last/BRL-${preferencias.moeda}`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((dados) => {
        if (cancelado) return
        const chave = `BRL${preferencias.moeda}`
        const taxaBRL = Number(dados[chave]?.bid)
        if (taxaBRL > 0) setTaxa(taxaBRL)
        else setTaxa(1)
      })
      .catch(() => !cancelado && setTaxa(1))
    const intervalo = setInterval(() => setPreferencias((p) => ({ ...p })), 60 * 60 * 1000)
    return () => {
      cancelado = true
      clearInterval(intervalo)
    }
  }, [preferencias.moeda])

  function atualizar(novas) {
    setPreferencias((atuais) => ({ ...atuais, ...novas }))
  }

  // Traduz uma chave no idioma atual (atalho para as telas)
  function t(chave) {
    return traduzir(preferencias.idioma, chave)
  }

  return (
    <PreferenciasContexto.Provider value={{ preferencias, atualizar, t, taxa }}>
      {children}
    </PreferenciasContexto.Provider>
  )
}

export function usarPreferencias() {
  return useContext(PreferenciasContexto)
}
