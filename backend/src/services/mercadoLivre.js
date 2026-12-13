import { buscarCotacao } from './cambio.js'

// Busca produtos no DummyJSON (catálogo de demonstração).
// A API do Mercado Livre passou a exigir token (HTTP 403), então este
// serviço usa um catálogo aberto. O frontend avisa a origem dos dados.
const URL_DUMMYJSON = 'https://dummyjson.com/products/search'

// O catálogo usa nomes em inglês; traduz termos comuns em português
const TRADUCAO = {
  celular: 'smartphone',
  celulares: 'smartphone',
  telefone: 'smartphone',
  notebook: 'laptop',
  'notebooks': 'laptop',
  computador: 'laptop',
  pc: 'computer',
  carro: 'vehicle',
  carros: 'vehicle',
  TV: 'television',
  televisao: 'television',
  fone: 'headphones',
  fones: 'headphones',
  relogio: 'watch',
  perfume: 'fragrance',
  moveis: 'furniture',
  maquiagem: 'beauty',
}

function traduzirTermo(termo) {
  const chave = termo.toLowerCase()
  if (TRADUCAO[chave]) return TRADUCAO[chave]
  // 'notebook(s)' com plural em português
  if (/^notebooks?$/.test(chave)) return 'laptop'
  return termo
}

export async function buscarProdutos(termo) {
  const url = new URL(URL_DUMMYJSON)
  url.searchParams.set('q', traduzirTermo(termo))
  url.searchParams.set('limit', '20')

  let produtos = []
  try {
    const resposta = await fetch(url)
    if (resposta.ok) {
      const dados = await resposta.json()
      produtos = (dados.products || []).map((produto) => ({
        idExterno: String(produto.id),
        nome: produto.title,
        preco: produto.price ?? null,
        moeda: 'USD',
        loja: null,
        imagem: produto.thumbnail || null,
        url: null,
        categoria: produto.category || null,
        origem: 'Catálogo de demonstração (DummyJSON)',
      }))
    }
  } catch (erro) {
    console.warn('DummyJSON falhou:', erro.message)
  }

  // Fallback: Fake Store API (catálogo aberto adicional)
  if (produtos.length === 0) {
    try {
      const resposta = await fetch('https://fakestoreapi.com/products')
      if (resposta.ok) {
        const dados = await resposta.json()
        const termoLower = termo.toLowerCase()
        produtos = (dados || [])
          .filter((p) => String(p.title).toLowerCase().includes(termoLower))
          .slice(0, 20)
          .map((produto) => ({
            idExterno: `fs-${produto.id}`,
            nome: produto.title,
            preco: produto.price ?? null,
            moeda: 'USD',
            loja: null,
            imagem: produto.image || null,
            url: null,
            categoria: produto.category || null,
            origem: 'Catálogo de demonstração (FakeStore)',
          }))
      }
    } catch (erro) {
      console.warn('FakeStore falhou:', erro.message)
    }
  }

  if (produtos.length === 0) throw new Error('A busca de produtos retornou vazio.')

  let cotacao = null
  try {
    cotacao = await buscarCotacao('USD')
  } catch {
    cotacao = null
  }

  return produtos.map((produto) => {
    if (produto.moeda === 'USD' && cotacao) {
      return {
        ...produto,
        precoOriginal: produto.preco,
        moedaOriginal: 'USD',
        preco: Number((produto.preco * cotacao.valor).toFixed(2)),
        moeda: 'BRL',
        cotacao: { valor: cotacao.valor, data: cotacao.data, fonte: cotacao.fonte },
      }
    }
    return {
      ...produto,
      precoOriginal: produto.preco,
      moedaOriginal: produto.moeda,
      conversaoIndisponivel: Boolean(produto.moeda && produto.moeda !== 'BRL'),
    }
  })
}
