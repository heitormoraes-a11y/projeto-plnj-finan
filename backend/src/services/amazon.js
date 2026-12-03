// Consulta de produto na Amazon pelo link (ASIN).
// Usa a biblioteca amazon-buddy, que lê a página real do produto.
//
// Como a busca por palavra-chave da Amazon está instável nesta biblioteca
// (a Amazon mudou o layout), este serviço aceita um LINK do produto:
// https://www.amazon.com.br/dp/B075TGQVHT  →  ASIN B075TGQVHT
import amazonScraper from 'amazon-buddy'

// Extrai o ASIN (código do produto na Amazon) de um link ou texto
export function extrairAsin(texto) {
  const combinado = String(texto || '').match(/(?:\/dp\/|\/gp\/product\/)([A-Z0-9]{10})/i)
  return combinado ? combinado[1].toUpperCase() : null
}

// Busca os dados reais de um produto da Amazon pelo ASIN
export async function buscarProdutoAmazon(urlOuAsin) {
  const asin = extrairAsin(urlOuAsin) || urlOuAsin
  if (!/^[A-Z0-9]{10}$/i.test(asin)) {
    throw new Error('Link da Amazon inválido. Use algo como https://www.amazon.com.br/dp/CODIGO')
  }

  const resposta = await amazonScraper.asin({ asin, country: 'BR' })
  const p = resposta.result?.[0]
  if (!p) throw new Error('Produto não encontrado na Amazon.')

  return {
    idExterno: 'amazon-' + asin,
    nome: p.title || 'Produto da Amazon',
    preco: p.price?.current_price ?? p.current_price ?? null,
    moeda: p.price?.currency ?? p.currency ?? 'BRL',
    loja: 'Amazon.com.br',
    imagem: p.main_image || p.image || null,
    url: p.url || `https://www.amazon.com.br/dp/${asin}`,
    categoria: null,
    origem: 'Amazon.com.br',
  }
}
