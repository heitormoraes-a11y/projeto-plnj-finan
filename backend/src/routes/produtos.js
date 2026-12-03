import { Router } from 'express'
import { buscarProdutos } from '../services/mercadoLivre.js'
import { buscarProdutoAmazon } from '../services/amazon.js'
import { banco } from '../config/database.js'
import { verificarToken } from '../middleware/verificarToken.js'

const router = Router()

// Consulta um produto real da Amazon pelo link (ex: https://www.amazon.com.br/dp/B075TGQVHT)
router.post('/amazon', verificarToken, async (req, res) => {
  const { url } = req.body
  if (!url) return res.status(400).json({ erro: 'Informe o link do produto na Amazon.' })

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
    console.error('Erro na consulta Amazon:', erro.message)
    return res.status(502).json({ erro: 'Não foi possível consultar o produto na Amazon. Confira o link e tente novamente.' })
  }
})

router.get('/buscar', async (req, res) => {
  const termo = String(req.query.q || '').trim()
  if (termo.length < 2) return res.status(400).json({ erro: 'Digite pelo menos 2 caracteres para pesquisar.' })
  try {
    const produtos = await buscarProdutos(termo)
    return res.json({ origem: 'Catálogo de demonstração (DummyJSON)', produtos })
  } catch (erro) {
    console.error(erro)
    return res.status(502).json({ erro: 'Não foi possível buscar produtos agora. Tente novamente mais tarde.' })
  }
})

router.post('/salvar', verificarToken, async (req, res) => {
  const produto = req.body
  if (!produto.idExterno || !produto.nome || !produto.url) {
    return res.status(400).json({ erro: 'O produto precisa ter identificador, nome e link de origem.' })
  }
  try {
    const resultado = await banco.query(
      `INSERT INTO produtos (id_externo, nome, loja, preco, imagem_url, url_produto, origem, categoria)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       ON CONFLICT (id_externo) DO UPDATE SET nome = EXCLUDED.nome, loja = EXCLUDED.loja,
       preco = EXCLUDED.preco, imagem_url = EXCLUDED.imagem_url, url_produto = EXCLUDED.url_produto,
       atualizado_em = CURRENT_TIMESTAMP RETURNING *`,
      [produto.idExterno, produto.nome, produto.loja || null, produto.preco ?? null, produto.imagem || null, produto.url, produto.origem || 'catalogo_demonstracao', produto.categoria || null]
    )
    return res.status(201).json(resultado.rows[0])
  } catch (erro) {
    console.error(erro)
    return res.status(500).json({ erro: 'Não foi possível salvar o produto.' })
  }
})

export default router
