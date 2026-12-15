import { buscarCotacao } from './cambio.js'

const URL_MERCADO_LIVRE = 'https://api.mercadolibre.com/sites/MLB/search'
const URL_DUMMYJSON = 'https://dummyjson.com/products/search'
const TEMPO_LIMITE_MS = 8000
const cacheBuscas = new Map()
const DURACAO_CACHE_MS = 5 * 60 * 1000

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
  url.searchParams.set('limit', '20')
  const headers = process.env.MERCADOLIVRE_ACCESS_TOKEN
    ? { Authorization: `Bearer ${process.env.MERCADOLIVRE_ACCESS_TOKEN}` }
    : {}
  const dados = await buscarJson(url, { headers })

  return (dados.results || []).map((produto) => ({
    idExterno: `ml-${produto.id}`,
    nome: produto.title,
    preco: Number.isFinite(Number(produto.price)) ? Number(produto.price) : null,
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
  }))
}

async function buscarCatalogoDemonstracao(termo) {
  const url = new URL(URL_DUMMYJSON)
  url.searchParams.set('q', traduzirTermo(termo))
  url.searchParams.set('limit', '20')
  const dados = await buscarJson(url)

  return (dados.products || []).map((produto) => ({
    idExterno: `demo-dummyjson-${produto.id}`,
    nome: produto.title,
    preco: Number.isFinite(Number(produto.price)) ? Number(produto.price) : null,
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
  const chave = termo.trim().toLocaleLowerCase('pt-BR')
  if (process.env.NODE_ENV !== 'test') {
    const cache = cacheBuscas.get(chave)
    if (cache && cache.expiraEm > Date.now()) return cache.produtos
    cacheBuscas.delete(chave)
  }

  let produtos
  try {
    produtos = await buscarMercadoLivre(termo)
  } catch (erro) {
    console.warn('API oficial do Mercado Livre indisponível:', erro.message)
    produtos = []
  }

  if (produtos.length === 0) {
    produtos = await buscarCatalogoDemonstracao(termo)
  }

  const cotacoes = new Map()
  const resultado = await Promise.all(produtos.map((produto) => converterParaReais(produto, cotacoes)))
  if (process.env.NODE_ENV !== 'test') {
    cacheBuscas.set(chave, { produtos: resultado, expiraEm: Date.now() + DURACAO_CACHE_MS })
  }
  return resultado
}
