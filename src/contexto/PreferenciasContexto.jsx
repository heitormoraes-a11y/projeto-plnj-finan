// Contexto de preferências do usuário: idioma e moeda de exibição.
// Salvo no navegador (localStorage) para manter a escolha entre páginas.

import { createContext, useContext, useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { traduzir } from '../utils/traducoes'
import { requisicao } from '../services/api'
import { pegarToken } from '../utils/autenticacao'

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

// Taxa de câmbio (1 BRL equivale a X da moeda)
// Buscada via backend (GET /api/indicadores/cambio/{moeda}), que consulta
// a BrasilAPI com fallback na AwesomeAPI. Nenhuma cotação é inventada.
export function PreferenciasProvider({ children }) {
  const localizacao = useLocation()
  const [preferencias, setPreferencias] = useState(() => {
    try {
      const salvo = localStorage.getItem('planpay_preferencias')
      return salvo ? JSON.parse(salvo) : PADRAO
    } catch {
      return PADRAO
    }
  })
  const [taxa, setTaxa] = useState(1) // quanto vale 1 BRL na moeda escolhida
  const [cotacoes, setCotacoes] = useState({ BRL: 1 }) // moeda -> quanto 1 unidade vale em BRL
  const [erroCambio, setErroCambio] = useState('')
  const [erroPreferencias, setErroPreferencias] = useState('')

  useEffect(() => {
    if (!pegarToken()) return
    let cancelado = false
    requisicao('/usuarios/preferencias')
      .then((dados) => {
        if (cancelado) return
        setPreferencias((atuais) => ({ ...atuais, ...dados }))
        setErroPreferencias('')
      })
      .catch(() => {
        if (!cancelado) setErroPreferencias('Não foi possível sincronizar as preferências com o banco.')
      })
    return () => { cancelado = true }
  }, [localizacao.pathname])

  // Busca cotações de todas as moedas suportadas (em BRL) uma vez ao montar
  useEffect(() => {
    let cancelado = false
    async function carregarCotacoes() {
      const resultado = { BRL: 1 }
      await Promise.all(
        MOEDAS.filter((m) => m.codigo !== 'BRL').map(async (m) => {
          try {
            const dados = await requisicao(`/indicadores/cambio/${m.codigo}`)
            const valor = Number(dados.valor)
            if (Number.isFinite(valor) && valor > 0) resultado[m.codigo] = valor
          } catch {
            // Mantém ausente; os valores serão exibidos na moeda de origem.
          }
        }),
      )
      if (!cancelado) setCotacoes(resultado)
    }
    carregarCotacoes()
    const intervalo = setInterval(carregarCotacoes, 60 * 60 * 1000)
    return () => {
      cancelado = true
      clearInterval(intervalo)
    }
  }, [])

  // Busca a taxa de câmbio no backend quando a moeda muda (ou a cada hora)
  useEffect(() => {
    if (preferencias.moeda === 'BRL') {
      setTaxa(null)
      setErroCambio('')
      return
    }
    let cancelado = false
    requisicao(`/indicadores/cambio/${preferencias.moeda}`)
      .then((dados) => {
        if (cancelado) return
        // A API devolve quanto 1 unidade da moeda vale em BRL.
        // Invertemos para ter quanto 1 BRL vale na moeda de exibição.
        const valorBRL = Number(dados.valor)
        if (Number.isFinite(valorBRL) && valorBRL > 0) {
          setTaxa(1 / valorBRL)
          setErroCambio('')
        } else {
          setTaxa(null)
          setErroCambio('Cotação indisponível; exibindo valores em paridade 1:1.')
        }
      })
      .catch((erroApi) => {
        if (cancelado) return
        setTaxa(1)
        setErroCambio(erroApi.message)
      })
    return () => {
      cancelado = true
    }
  }, [preferencias.moeda])

  function atualizar(novas) {
    const atualizadas = { ...preferencias, ...novas }
    setPreferencias(atualizadas)
    if (pegarToken()) {
      requisicao('/usuarios/preferencias', {
        method: 'PUT',
        body: JSON.stringify(atualizadas),
      })
        .then(() => setErroPreferencias(''))
        .catch(() => setErroPreferencias('Preferência alterada localmente, mas não foi possível salvá-la no banco.'))
    }
  }

  // Traduz uma chave no idioma atual (atalho para as telas)
  function t(chave) {
    return traduzir(preferencias.idioma, chave)
  }

  return (
    <PreferenciasContexto.Provider value={{ preferencias, atualizar, t, taxa, erroCambio, erroPreferencias, cotacoes }}>
      {children}
    </PreferenciasContexto.Provider>
  )
}

export function usarPreferencias() {
  return useContext(PreferenciasContexto)
}
