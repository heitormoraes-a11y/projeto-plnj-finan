// =============================================================
// CONTEXTO PARA IA/DEV:
// - Rotas /amazon e /salvar exigem verificarToken (consulta custosa / escrita).
// - /buscar é pública mas limitada por validação do termo (2..100 chars).
// - Queries parametrizadas ($1..$8) — sem concatenação de string.
// =============================================================
import { Router } from 'express'
import { buscarProdutos } from '../services/mercadoLivre.js'
import { banco, bancoIndisponivel } from '../config/database.js'
import { verificarToken } from '../middleware/verificarToken.js'
import { schemaSalvarProduto, schemaTermoBusca, validar } from '../seguranca/validacao.js'
import { logErro } from '../seguranca/logger.js'

const router = Router()

router.get('/buscar', validar(schemaTermoBusca, 'query'), async (req, res) => {
  try {
    const resultado = await buscarProdutos(req.query.q)
    const nomesFontes = resultado.fontes
      .filter((fonte) => fonte.quantidade > 0)
      .map((fonte) => fonte.nome)
    return res.json({
      origem: nomesFontes.join(', '),
      demonstracao: resultado.demonstracao,
      aviso: resultado.demonstracao
        ? 'Nenhuma fonte de anúncios reais retornou resultados. Estes itens são apenas demonstrativos e não têm link de compra.'
        : resultado.produtos.length === 0
          ? 'Nenhuma fonte encontrou produtos para esta busca. Tente outro termo.'
          : resultado.fontes.some((fonte) => fonte.estado === 'indisponivel')
          ? 'Uma ou mais fontes estão indisponíveis. Preços e disponibilidade podem mudar na loja.'
          : 'Preços recebidos das fontes no horário da consulta; confirme o valor final e a disponibilidade na loja.',
      fontes: resultado.fontes,
      consultadoEm: resultado.consultadoEm,
      produtos: resultado.produtos,
    })
  } catch (erro) {
    logErro('produtos-buscar', erro)
    return res.status(502).json({ erro: 'Não foi possível buscar produtos agora. Tente novamente mais tarde.' })
  }
})

router.post('/salvar', verificarToken, validar(schemaSalvarProduto), async (req, res) => {
  const produto = req.body
  try {
    const resultado = await banco.query(
      `INSERT INTO produtos
       (id_externo, nome, loja, preco, imagem_url, url_produto, origem, categoria,
        moeda, preco_original, moeda_original, disponibilidade, demonstracao)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
       ON CONFLICT (id_externo) DO UPDATE SET nome = EXCLUDED.nome, loja = EXCLUDED.loja,
       preco = EXCLUDED.preco, imagem_url = EXCLUDED.imagem_url, url_produto = EXCLUDED.url_produto,
       moeda = EXCLUDED.moeda, preco_original = EXCLUDED.preco_original,
       moeda_original = EXCLUDED.moeda_original, disponibilidade = EXCLUDED.disponibilidade,
       demonstracao = EXCLUDED.demonstracao,
       atualizado_em = CURRENT_TIMESTAMP RETURNING *`,
      [produto.idExterno, produto.nome, produto.loja ?? null, produto.preco ?? null,
        produto.imagem ?? null, produto.url ?? null, produto.origem ?? 'catalogo_demonstracao',
        produto.categoria ?? null, produto.moeda ?? 'BRL', produto.precoOriginal ?? null,
        produto.moedaOriginal ?? null, produto.disponibilidade ?? null, Boolean(produto.demonstracao)]
    )
    return res.status(201).json(resultado.rows[0])
  } catch (erro) {
    logErro('produtos-salvar', erro)
    return bancoIndisponivel(erro)
      ? res.status(503).json({ erro: 'Banco de dados indisponível. O produto não foi salvo.' })
      : res.status(500).json({ erro: 'Não foi possível salvar o produto.' })
  }
})

export default router
