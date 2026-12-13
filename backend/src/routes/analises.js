// =============================================================
// CONTEXTO PARA IA/DEV:
// - Todas as rotas exigem verificarToken e gravam/listam SEMPRE com
//   usuario_id = req.usuario.id (do JWT), nunca id do body.
// - Body validado/sanitizado por zod (seguranca/validacao.js).
// - Queries parametrizadas ($1..$8) — sem concatenação de string.
// =============================================================
import { Router } from 'express'
import { banco, bancoIndisponivel } from '../config/database.js'
import { verificarToken } from '../middleware/verificarToken.js'
import { explicarAnalise } from '../services/ia.js'
import { schemaAnalise, validar } from '../seguranca/validacao.js'
import { logErro } from '../seguranca/logger.js'
import { calcularAnaliseFinanceira } from '../services/analiseFinanceira.js'

const router = Router()
router.use(verificarToken)

router.post('/', validar(schemaAnalise), async (req, res) => {
  try {
    const financeiroResultado = await banco.query(
      `SELECT renda_mensal, gastos_mensais, dinheiro_guardado, economia_pretendida
       FROM dados_financeiros WHERE usuario_id = $1`,
      [req.usuario.id],
    )
    const financeiro = financeiroResultado.rows[0]
    if (!financeiro) {
      return res.status(409).json({ erro: 'Cadastre seus dados financeiros antes de analisar uma compra.' })
    }

    const { preco, parcelas, taxaMensalPercentual, produto = null } = req.body
    const calculo = calcularAnaliseFinanceira({
      preco,
      rendaMensal: financeiro.renda_mensal,
      gastosMensais: financeiro.gastos_mensais,
      dinheiroGuardado: financeiro.dinheiro_guardado,
      economiaPretendida: financeiro.economia_pretendida,
      parcelas,
      taxaMensalPercentual,
    })
    const textoResultado = calculo.textoResultado
    const explicacao = await explicarAnalise({
      ...calculo.numeros,
      preco: Number(preco),
      rendaMensal: Number(financeiro.renda_mensal),
      gastosMensais: Number(financeiro.gastos_mensais),
      dinheiroGuardado: Number(financeiro.dinheiro_guardado),
      economiaPretendida: Number(financeiro.economia_pretendida),
      resultado: textoResultado,
      classificacao: calculo.classificacao,
    })
    // Se veio um produto, salva/atualiza e usa o id interno dele
    let produtoIdBanco = null
    if (produto?.idExterno && produto?.nome) {
      const salvoProduto = await banco.query(
        `INSERT INTO produtos
         (id_externo, nome, loja, preco, imagem_url, url_produto, origem, categoria,
          moeda, preco_original, moeda_original, disponibilidade, demonstracao)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
         ON CONFLICT (id_externo) DO UPDATE SET nome = EXCLUDED.nome, preco = EXCLUDED.preco,
         imagem_url = EXCLUDED.imagem_url, url_produto = EXCLUDED.url_produto,
         moeda = EXCLUDED.moeda, preco_original = EXCLUDED.preco_original,
         moeda_original = EXCLUDED.moeda_original, disponibilidade = EXCLUDED.disponibilidade,
         demonstracao = EXCLUDED.demonstracao,
         atualizado_em = CURRENT_TIMESTAMP RETURNING id`,
        [produto.idExterno, produto.nome, produto.loja ?? null, produto.preco ?? null,
         produto.imagem ?? null, produto.url ?? null, produto.origem ?? 'catalogo_demonstracao',
         produto.categoria ?? null, produto.moeda ?? 'BRL', produto.precoOriginal ?? null,
         produto.moedaOriginal ?? null, produto.disponibilidade ?? null, Boolean(produto.demonstracao)]
      )
      produtoIdBanco = salvoProduto.rows[0].id
    }

    const salvo = await banco.query(
      'INSERT INTO analises (usuario_id, produto_id, preco_considerado, resultado) VALUES ($1, $2, $3, $4) RETURNING id, preco_considerado, resultado, criado_em',
      [req.usuario.id, produtoIdBanco, Number(preco), textoResultado]
    )
    return res.status(201).json({
      analise: salvo.rows[0],
      classificacao: calculo.classificacao,
      numeros: calculo.numeros,
      explicacao,
    })
  } catch (erro) {
    logErro('analises-post', erro)
    return bancoIndisponivel(erro)
      ? res.status(503).json({ erro: 'Banco de dados indisponível. A análise não foi salva.' })
      : res.status(500).json({ erro: 'Não foi possível concluir a análise.' })
  }
})

router.get('/', async (req, res) => {
  try {
    const resultado = await banco.query(
      `SELECT a.id, a.produto_id, a.preco_considerado, a.resultado, a.criado_em,
              p.nome AS produto_nome, p.loja AS produto_loja, p.url_produto AS produto_url
       FROM analises a
       LEFT JOIN produtos p ON p.id = a.produto_id
       WHERE a.usuario_id = $1
       ORDER BY a.criado_em DESC`,
      [req.usuario.id],
    )
    return res.json(resultado.rows)
  } catch (erro) {
    logErro('analises-get', erro)
    return bancoIndisponivel(erro)
      ? res.status(503).json({ erro: 'Banco de dados indisponível. O histórico não foi carregado.' })
      : res.status(500).json({ erro: 'Não foi possível carregar o histórico.' })
  }
})

export default router
