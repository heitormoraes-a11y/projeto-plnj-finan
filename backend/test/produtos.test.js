import test from 'node:test'
import assert from 'node:assert/strict'
import { buscarProdutos, mapearProdutosEbay } from '../src/services/mercadoLivre.js'

function respostaJson(dados, status = 200) {
  return new Response(JSON.stringify(dados), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

test('mapeia anúncios oficiais mantendo o link e a disponibilidade recebidos', async (t) => {
  const fetchOriginal = globalThis.fetch
  t.after(() => { globalThis.fetch = fetchOriginal })
  globalThis.fetch = async (url) => {
    assert.match(String(url), /^https:\/\/api\.mercadolibre\.com\/sites\/MLB\/search/)
    return respostaJson({
      results: [{
        id: 'MLB123',
        title: 'Notebook real',
        price: 2500,
        currency_id: 'BRL',
        permalink: 'https://produto.mercadolivre.com.br/MLB-123',
        thumbnail: 'https://http2.mlstatic.com/image.jpg',
        category_id: 'MLB1648',
        available_quantity: 3,
      }],
    })
  }

  const { produtos, fontes, consultadoEm } = await buscarProdutos('notebook')
  const [produto] = produtos
  assert.equal(produto.nome, 'Notebook real')
  assert.equal(produto.url, 'https://produto.mercadolivre.com.br/MLB-123')
  assert.equal(produto.preco, 2500)
  assert.equal(produto.moeda, 'BRL')
  assert.equal(produto.disponibilidade, 'Disponível')
  assert.equal(produto.demonstracao, false)
  assert.equal(fontes[0].estado, 'ok')
  assert.ok(Number.isFinite(Date.parse(consultadoEm)))
})

test('marca catálogo de demonstração e mantém USD quando a cotação falha', async (t) => {
  const fetchOriginal = globalThis.fetch
  const warnOriginal = console.warn
  const ebayEnv = {
    id: process.env.EBAY_CLIENT_ID,
    secret: process.env.EBAY_CLIENT_SECRET,
  }
  t.after(() => {
    globalThis.fetch = fetchOriginal
    console.warn = warnOriginal
    if (ebayEnv.id === undefined) delete process.env.EBAY_CLIENT_ID
    else process.env.EBAY_CLIENT_ID = ebayEnv.id
    if (ebayEnv.secret === undefined) delete process.env.EBAY_CLIENT_SECRET
    else process.env.EBAY_CLIENT_SECRET = ebayEnv.secret
  })
  console.warn = () => {}
  delete process.env.EBAY_CLIENT_ID
  delete process.env.EBAY_CLIENT_SECRET
  globalThis.fetch = async (url) => {
    if (String(url).startsWith('https://api.mercadolibre.com/')) return respostaJson({}, 401)
    if (String(url).startsWith('https://dummyjson.com/')) {
      return respostaJson({ products: [{ id: 1, title: 'Produto demonstrativo', price: 100, category: 'laptops' }] })
    }
    return respostaJson({}, 503)
  }

  const resultado = await buscarProdutos('notebook')
  const [produto] = resultado.produtos
  assert.equal(produto.demonstracao, true)
  assert.equal(produto.url, null)
  assert.equal(produto.preco, 100)
  assert.equal(produto.moeda, 'USD')
  assert.equal(produto.conversaoIndisponivel, true)
  assert.equal(resultado.demonstracao, true)
  assert.ok(resultado.fontes.some(({ nome, estado }) => nome === 'eBay' && estado === 'nao_configurada'))
})

test('preserva imagem, preço e URL do mesmo anúncio retornado pelo eBay', () => {
  const [produto] = mapearProdutosEbay([{
    itemId: 'v1|123456|0',
    title: 'Câmera usada',
    price: { value: '129.99', currency: 'USD' },
    itemWebUrl: 'https://www.ebay.com/itm/123456',
    image: { imageUrl: 'https://i.ebayimg.com/images/g/example/s-l1600.jpg' },
    seller: { username: 'loja-exemplo' },
    categories: [{ categoryName: 'Câmeras' }],
  }])

  assert.equal(produto.idExterno, 'ebay-v1|123456|0')
  assert.equal(produto.nome, 'Câmera usada')
  assert.equal(produto.preco, 129.99)
  assert.equal(produto.moeda, 'USD')
  assert.equal(produto.imagem, 'https://i.ebayimg.com/images/g/example/s-l1600.jpg')
  assert.equal(produto.url, 'https://www.ebay.com/itm/123456')
  assert.equal(produto.demonstracao, false)
})

test('combina anúncios reais dos dois provedores e converte os preços para BRL', async (t) => {
  const fetchOriginal = globalThis.fetch
  const warnOriginal = console.warn
  const env = {
    id: process.env.EBAY_CLIENT_ID,
    secret: process.env.EBAY_CLIENT_SECRET,
  }
  t.after(() => {
    globalThis.fetch = fetchOriginal
    console.warn = warnOriginal
    if (env.id === undefined) delete process.env.EBAY_CLIENT_ID
    else process.env.EBAY_CLIENT_ID = env.id
    if (env.secret === undefined) delete process.env.EBAY_CLIENT_SECRET
    else process.env.EBAY_CLIENT_SECRET = env.secret
  })

  console.warn = () => {}
  process.env.EBAY_CLIENT_ID = 'combined-test-client'
  process.env.EBAY_CLIENT_SECRET = 'test-secret'
  globalThis.fetch = async (input) => {
    const url = String(input)
    if (url === 'https://api.ebay.com/identity/v1/oauth2/token') {
      return respostaJson({ access_token: 'test-token', expires_in: 7200 })
    }
    if (url.startsWith('https://api.ebay.com/buy/browse/v1/item_summary/search')) {
      return respostaJson({
        itemSummaries: [{
          itemId: 'v1|456|0',
          title: 'Notebook de anúncio eBay',
          price: { value: '100', currency: 'USD' },
          itemWebUrl: 'https://www.ebay.com/itm/456',
          image: { imageUrl: 'https://i.ebayimg.com/notebook.jpg' },
        }],
      })
    }
    if (url.startsWith('https://api.mercadolibre.com/')) {
      return respostaJson({
        results: [{
          id: 'MLB456',
          title: 'Notebook de anúncio Mercado Livre',
          price: 2500,
          currency_id: 'BRL',
          permalink: 'https://produto.mercadolivre.com.br/MLB-456',
          thumbnail: 'https://http2.mlstatic.com/notebook.jpg',
        }],
      })
    }
    if (url.startsWith('https://brasilapi.com.br/api/cambio/')) {
      return respostaJson({
        data: '2026-12-15',
        cotacoes: [{ tipo_boletim: 'FECHAMENTO PTAX', cotacao_compra: 5 }],
      })
    }
    throw new Error(`URL inesperada: ${url}`)
  }

  const resultado = await buscarProdutos('notebook')
  assert.equal(resultado.produtos.length, 2)
  assert.equal(resultado.produtos[0].nome, 'Notebook de anúncio eBay')
  assert.equal(resultado.produtos[0].preco, 500)
  assert.equal(resultado.produtos[0].moeda, 'BRL')
  assert.equal(resultado.produtos[0].url, 'https://www.ebay.com/itm/456')
  assert.equal(resultado.produtos[1].nome, 'Notebook de anúncio Mercado Livre')
  assert.deepEqual(resultado.fontes.slice(0, 2).map((fonte) => fonte.quantidade), [1, 1])
})

test('consulta Mercado Livre e eBay em paralelo e informa falha de uma fonte', async (t) => {
  const env = {
    id: process.env.EBAY_CLIENT_ID,
    secret: process.env.EBAY_CLIENT_SECRET,
  }
  t.after(() => {
    globalThis.fetch = fetchOriginal
    if (env.id === undefined) delete process.env.EBAY_CLIENT_ID
    else process.env.EBAY_CLIENT_ID = env.id
    if (env.secret === undefined) delete process.env.EBAY_CLIENT_SECRET
    else process.env.EBAY_CLIENT_SECRET = env.secret
    console.warn = warnOriginal
  })

  const fetchOriginal = globalThis.fetch
  const warnOriginal = console.warn
  console.warn = () => {}
  process.env.EBAY_CLIENT_ID = 'test-client'
  process.env.EBAY_CLIENT_SECRET = 'test-secret'
  globalThis.fetch = async (url) => {
    if (String(url) === 'https://api.ebay.com/identity/v1/oauth2/token') {
      return respostaJson({ access_token: 'test-token', expires_in: 7200 })
    }
    if (String(url).startsWith('https://api.ebay.com/buy/browse/v1/item_summary/search')) {
      return respostaJson({ itemSummaries: [] })
    }
    if (String(url).startsWith('https://api.mercadolibre.com/')) return respostaJson({}, 503)
    if (String(url).startsWith('https://dummyjson.com/')) return respostaJson({ products: [] })
    throw new Error(`URL inesperada: ${url}`)
  }

  const resultado = await buscarProdutos('camera')
  assert.equal(resultado.produtos.length, 0)
  assert.deepEqual(resultado.fontes.map(({ nome, estado }) => [nome, estado]), [
    ['Mercado Livre', 'indisponivel'],
    ['eBay', 'sem_resultados'],
    ['DummyJSON (demonstração)', 'sem_resultados'],
  ])
})
