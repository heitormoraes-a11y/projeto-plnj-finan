import test from 'node:test'
import assert from 'node:assert/strict'
import { buscarProdutos } from '../src/services/mercadoLivre.js'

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

  const [produto] = await buscarProdutos('notebook')
  assert.equal(produto.nome, 'Notebook real')
  assert.equal(produto.url, 'https://produto.mercadolivre.com.br/MLB-123')
  assert.equal(produto.preco, 2500)
  assert.equal(produto.moeda, 'BRL')
  assert.equal(produto.disponibilidade, 'Disponível')
  assert.equal(produto.demonstracao, false)
})

test('marca catálogo de demonstração e mantém USD quando a cotação falha', async (t) => {
  const fetchOriginal = globalThis.fetch
  const warnOriginal = console.warn
  t.after(() => {
    globalThis.fetch = fetchOriginal
    console.warn = warnOriginal
  })
  console.warn = () => {}
  globalThis.fetch = async (url) => {
    if (String(url).startsWith('https://api.mercadolibre.com/')) return respostaJson({}, 401)
    if (String(url).startsWith('https://dummyjson.com/')) {
      return respostaJson({ products: [{ id: 1, title: 'Produto demonstrativo', price: 100, category: 'laptops' }] })
    }
    return respostaJson({}, 503)
  }

  const [produto] = await buscarProdutos('notebook')
  assert.equal(produto.demonstracao, true)
  assert.equal(produto.url, null)
  assert.equal(produto.preco, 100)
  assert.equal(produto.moeda, 'USD')
  assert.equal(produto.conversaoIndisponivel, true)
})
