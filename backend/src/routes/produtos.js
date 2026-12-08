// =============================================================
// CONTEXTO PARA IA/DEV:
// - Rotas /amazon e /salvar exigem verificarToken (consulta custosa / escrita).
// - /buscar é pública mas limitada por validação do termo (2..100 chars).
// - Queries parametrizadas ($1..$8) — sem concatenação de string.
// =============================================================
import { Router } from 'express'
import { buscarProdutos } from '../services/mercadoLivre.js'
import { buscarProdutoAmazon } from '../services/amazon.js'
import { banco } from '../config/database.js'
import { verificarToken } from '../middleware/verificarToken.js'
import { schemaLinkAmazon, schemaSalvarProduto, schemaTermoBusca, validar } from '../seguranca/validacao.js'
import { logErro } from '../seguranca/logger.js'

const router = Router()

// Consulta um produto real da Amazon pelo link (ex: https://www.amazon.com.br/dp/B075TGQVHT)
router.post('/amazon', verificarToken, validar(schemaLinkAmazon), async (req, res) => {
  const { url } = req.body

  try {
    const produto = await buscarProdutoAmazon(url)
    // Salva/atualiza no banco para reuso
    await banco.query(
      `INSERT INTO produtos (id_externo, nome, loja, preco, imagem_url, url_produto, origem, categoria)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       ON CONFLICT (id_externo) DO UPDATE SET nome = EXCLUDED.nome, preco = EXCLUDED.preco,
       imagem_url = EXCLUDED.imagem_url, atualizado_em = CURRENT_TIMESTAMP`,
      [produto.idExterno, produto.nome, produto.loja, produto.preco, produto.imagem, produto.url, produto.origem, produto.categoria]
    )
    return res.json({ produto })
  } catch (erro) {
    logErro('produtos-amazon', erro)
    return res.status(502).json({ erro: 'Não foi possível consultar o produto na Amazon. Confira o link e tente novamente.' })
  }
})

router.get('/buscar', validar(schemaTermoBusca, 'query'), async (req, res) => {
  try {
    const produtos = await buscarProdutos(req.query.q)
    return res.json({ origem: 'Catálogo de demonstração (DummyJSON)', produtos })
  } catch (erro) {
    logErro('produtos-buscar', erro)
    return res.status(502).json({ erro: 'Não foi possível buscar produtos agora. Tente novamente mais tarde.' })
  }
})

router.post('/salvar', verificarToken, validar(schemaSalvarProduto), async (req, res) => {
  const produto = req.body
  try {
    const resultado = await banco.query(
      `INSERT INTO produtos (id_externo, nome, loja, preco, imagem_url, url_produto, origem, categoria)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       ON CONFLICT (id_externo) DO UPDATE SET nome = EXCLUDED.nome, loja = EXCLUDED.loja,
       preco = EXCLUDED.preco, imagem_url = EXCLUDED.imagem_url, url_produto = EXCLUDED.url_produto,
       atualizado_em = CURRENT_TIMESTAMP RETURNING *`,
      [produto.idExterno, produto.nome, produto.loja ?? null, produto.preco ?? null, produto.imagem ?? null, produto.url, produto.origem ?? 'catalogo_demonstracao', produto.categoria ?? null]
    )
    return res.status(201).json(resultado.rows[0])
  } catch (erro) {
    logErro('produtos-salvar', erro)
    return res.status(500).json({ erro: 'Não foi possível salvar o produto.' })
  }
})

export default router
