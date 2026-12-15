import { buscarCotacao } from './cambio.js'

const URL_MERCADO_LIVRE = 'https://api.mercadolibre.com/sites/MLB/search'
const URL_DUMMYJSON = 'https://dummyjson.com/products/search'
const URL_EBAY_TOKEN = 'https://api.ebay.com/identity/v1/oauth2/token'
const URL_EBAY_SEARCH = 'https://api.ebay.com/buy/browse/v1/item_summary/search'
const TEMPO_LIMITE_MS = 8000
const LIMITE_POR_FONTE = 50
let tokenEbayCache = null
let requisicaoTokenEbay = null

const TRADUCAO = {
  celular: 'smartphone',
  celulares: 'smartphone',
  telefone: 'smartphone',
  notebook: 'laptop',
  notebooks: 'laptop',
  computador: 'computer',
  computadores: 'computer',
  pc: 'computer',
  carro: 'vehicle',
  carros: 'vehicle',
  tv: 'television',
  televisao: 'television',
  fone: 'headphones',
  fones: 'headphones',
  relogio: 'watch',
  perfume: 'fragrance',
  moveis: 'furniture',
  maquiagem: 'beauty',
}

function traduzirTermo(termo) {
  const chave = termo.trim().toLocaleLowerCase('pt-BR')
  return TRADUCAO[chave] || termo
}

function precoValido(valor) {
  if (valor === null || valor === undefined || valor === '') return null
  const numero = Number(valor)
  return Number.isFinite(numero) && numero >= 0 ? numero : null
}

async function buscarJson(url, opcoes = {}) {
  const controlador = new AbortController()
  const temporizador = setTimeout(() => controlador.abort(), TEMPO_LIMITE_MS)
  try {
    const resposta = await fetch(url, { ...opcoes, signal: controlador.signal })
    if (!resposta.ok) throw new Error(`HTTP ${resposta.status}`)
    return await resposta.json()
  } finally {
    clearTimeout(temporizador)
  }
}

async function buscarMercadoLivre(termo) {
  const url = new URL(URL_MERCADO_LIVRE)
  url.searchParams.set('q', termo)
  url.searchParams.set('limit', String(LIMITE_POR_FONTE))
  const headers = process.env.MERCADOLIVRE_ACCESS_TOKEN
    ? { Authorization: `Bearer ${process.env.MERCADOLIVRE_ACCESS_TOKEN}` }
    : {}
  const dados = await buscarJson(url, { headers })

  return (dados.results || []).map((produto) => ({
    idExterno: `ml-${produto.id}`,
    nome: produto.title,
    preco: precoValido(produto.price),
    moeda: produto.currency_id || null,
    loja: 'Mercado Livre',
    imagem: produto.thumbnail || null,
    url: produto.permalink || null,
    categoria: produto.category_id || null,
    disponibilidade: Number.isFinite(Number(produto.available_quantity))
      ? Number(produto.available_quantity) > 0 ? 'Disponível' : 'Indisponível'
      : 'Não informada pela loja',
    origem: 'Mercado Livre (API oficial)',
    demonstracao: false,
  })).filter((produto) => produto.nome && produto.url)
}

export function mapearProdutosEbay(itens) {
  return (Array.isArray(itens) ? itens : []).map((item) => ({
    idExterno: `ebay-${item.itemId}`,
    nome: item.title,
    preco: precoValido(item.price?.value),
    moeda: item.price?.currency || null,
    loja: item.seller?.username || 'eBay',
    imagem: item.image?.imageUrl || item.thumbnailImages?.[0]?.imageUrl || null,
    url: item.itemWebUrl || null,
    categoria: item.categories?.[0]?.categoryName || null,
    disponibilidade: 'Consulte a disponibilidade na loja',
    origem: 'eBay Browse API (oficial)',
    demonstracao: false,
  })).filter((produto) => produto.idExterno !== 'ebay-undefined' && produto.nome && produto.url)
}

async function obterTokenEbay() {
  const clientId = process.env.EBAY_CLIENT_ID
  const clientSecret = process.env.EBAY_CLIENT_SECRET
  if (!clientId || !clientSecret) throw new Error('Credenciais do eBay não configuradas')

  if (tokenEbayCache?.clientId === clientId && tokenEbayCache.expiraEm > Date.now()) {
    return tokenEbayCache.valor
  }
  if (requisicaoTokenEbay) return requisicaoTokenEbay

  requisicaoTokenEbay = (async () => {
    const resposta = await buscarJson(URL_EBAY_TOKEN, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString('base64')}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        grant_type: 'client_credentials',
        scope: 'https://api.ebay.com/oauth/api_scope',
      }),
    })
    if (typeof resposta.access_token !== 'string' || !Number.isFinite(Number(resposta.expires_in))) {
      throw new Error('Resposta de autenticação inválida do eBay')
    }

    tokenEbayCache = {
      clientId,
      valor: resposta.access_token,
      expiraEm: Date.now() + Math.max(0, Number(resposta.expires_in) - 60) * 1000,
    }
    return tokenEbayCache.valor
  })()

  try {
    return await requisicaoTokenEbay
  } finally {
    requisicaoTokenEbay = null
  }
}

async function buscarEbay(termo) {
  const token = await obterTokenEbay()
  const url = new URL(URL_EBAY_SEARCH)
  url.searchParams.set('q', termo)
  url.searchParams.set('limit', String(LIMITE_POR_FONTE))
  const marketplaceId = process.env.EBAY_MARKETPLACE_ID || 'EBAY_US'
  const dados = await buscarJson(url, {
    headers: {
      Authorization: `Bearer ${token}`,
      'X-EBAY-C-MARKETPLACE-ID': marketplaceId,
    },
  })
  return mapearProdutosEbay(dados.itemSummaries)
}

async function buscarCatalogoDemonstracao(termo) {
  const url = new URL(URL_DUMMYJSON)
  url.searchParams.set('q', traduzirTermo(termo))
  url.searchParams.set('limit', '20')
  const dados = await buscarJson(url)

  return (dados.products || []).map((produto) => ({
    idExterno: `demo-dummyjson-${produto.id}`,
    nome: produto.title,
    preco: precoValido(produto.price),
    moeda: 'USD',
    loja: 'Catálogo demonstrativo',
    imagem: produto.thumbnail || null,
    url: null,
    categoria: produto.category || null,
    disponibilidade: 'Não informada',
    origem: 'DummyJSON (somente demonstração; sem anúncio ou link de compra)',
    demonstracao: true,
  }))
}

async function converterParaReais(produto, cotacoes) {
  if (produto.preco == null) return { ...produto, conversaoIndisponivel: false }
  if (!produto.moeda) {
    return {
      ...produto,
      preco: null,
      precoOriginal: null,
      moeda: null,
      moedaOriginal: null,
      conversaoIndisponivel: true,
    }
  }
  const moeda = produto.moeda.toUpperCase()
  if (moeda === 'BRL') {
    return {
      ...produto,
      precoOriginal: produto.preco,
      moedaOriginal: moeda,
      moeda: 'BRL',
      conversaoIndisponivel: false,
    }
  }

  try {
    let cotacaoPendente = cotacoes.get(moeda)
    if (!cotacaoPendente) {
      cotacaoPendente = buscarCotacao(moeda)
      cotacoes.set(moeda, cotacaoPendente)
    }
    const cotacao = await cotacaoPendente
    return {
      ...produto,
      precoOriginal: produto.preco,
      moedaOriginal: moeda,
      preco: Number((produto.preco * cotacao.valor).toFixed(2)),
      moeda: 'BRL',
      cotacao: { valor: cotacao.valor, data: cotacao.data, fonte: cotacao.fonte },
      conversaoIndisponivel: false,
    }
  } catch {
    return {
      ...produto,
      precoOriginal: produto.preco,
      moedaOriginal: moeda,
      moeda,
      conversaoIndisponivel: true,
    }
  }
}

export async function buscarProdutos(termo) {
  const fontes = await Promise.all([
    ['Mercado Livre', () => buscarMercadoLivre(termo)],
    ...(process.env.EBAY_CLIENT_ID && process.env.EBAY_CLIENT_SECRET
      ? [['eBay', () => buscarEbay(termo)]]
      : []),
  ].map(async ([nome, pesquisar]) => {
    try {
      return { nome, produtos: await pesquisar(), erro: null }
    } catch (erro) {
      console.warn(`Fonte de produtos ${nome} indisponível:`, erro.message)
      return { nome, produtos: [], erro: 'indisponivel' }
    }
  }))

  let produtos = fontes.flatMap((fonte) => fonte.produtos)
  const fontesConsultadas = fontes.map(({ nome, produtos: resultados, erro }) => ({
    nome,
    estado: erro ? 'indisponivel' : resultados.length ? 'ok' : 'sem_resultados',
    quantidade: resultados.length,
  }))
  if (!process.env.EBAY_CLIENT_ID || !process.env.EBAY_CLIENT_SECRET) {
    fontesConsultadas.push({
      nome: 'eBay',
      estado: 'nao_configurada',
      quantidade: 0,
    })
  }

  let demonstracao = false
  if (produtos.length === 0) {
    try {
      produtos = await buscarCatalogoDemonstracao(termo)
      demonstracao = produtos.length > 0
      fontesConsultadas.push({
        nome: 'DummyJSON (demonstração)',
        estado: produtos.length ? 'demonstracao' : 'sem_resultados',
        quantidade: produtos.length,
      })
    } catch (erro) {
      console.warn('Catálogo demonstrativo indisponível:', erro.message)
      fontesConsultadas.push({
        nome: 'DummyJSON (demonstração)',
        estado: 'indisponivel',
        quantidade: 0,
      })
    }
  }

  const cotacoes = new Map()
  const resultado = await Promise.all(produtos.map((produto) => converterParaReais(produto, cotacoes)))
  resultado.sort((a, b) => {
    if (a.conversaoIndisponivel !== b.conversaoIndisponivel) {
      return a.conversaoIndisponivel ? 1 : -1
    }
    if (a.preco == null) return b.preco == null ? 0 : 1
    if (b.preco == null) return -1
    if (a.moeda !== b.moeda) return 0
    return a.preco - b.preco
  })
  return {
    produtos: resultado,
    fontes: fontesConsultadas,
    demonstracao,
    consultadoEm: new Date().toISOString(),
  }
}
