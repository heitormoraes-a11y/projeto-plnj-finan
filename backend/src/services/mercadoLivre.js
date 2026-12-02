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

  const resposta = await fetch(url)
  if (!resposta.ok) {
    throw new Error(`A busca de produtos retornou HTTP ${resposta.status}.`)
  }

  const dados = await resposta.json()
  return (dados.products || []).map((produto) => ({
    idExterno: String(produto.id),
    nome: produto.title,
    preco: produto.price ?? null,
    moeda: 'USD',
    loja: null,
    imagem: produto.thumbnail || null,
    // Link real de busca no Mercado Livre pelo nome do produto:
    // leva a anúncios que existem de verdade, sem inventar loja.
    url: 'https://lista.mercadolivre.com.br/' + encodeURIComponent(produto.title),
    categoria: produto.category || null,
    origem: 'Catálogo de demonstração (DummyJSON)',
  }))
}
