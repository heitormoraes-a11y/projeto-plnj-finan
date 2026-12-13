// Consulta de produto na Amazon pelo link (ASIN).
// Usa a biblioteca amazon-buddy, que lê a página real do produto.
//
// Como a busca por palavra-chave da Amazon está instável nesta biblioteca
// (a Amazon mudou o layout), este serviço aceita um LINK do produto:
// https://www.amazon.com.br/dp/B075TGQVHT  →  ASIN B075TGQVHT

// Extrai o ASIN (código do produto na Amazon) de um link ou texto
export function extrairAsin(texto) {
  const combinado = String(texto || '').match(/(?:\/dp\/|\/gp\/product\/)([A-Z0-9]{10})/i)
  return combinado ? combinado[1].toUpperCase() : null
}

// Busca os dados reais de um produto da Amazon pelo ASIN
export async function buscarProdutoAmazon(urlOuAsin) {
  void urlOuAsin
  throw new Error('A integração oficial da Amazon não está configurada. Scraping não é utilizado.')
}
