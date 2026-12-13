// =============================================================
// CONTEXTO PARA IA/DEV:
// - Todas as rotas exigem verificarToken e gravam/listam SEMPRE com
//   usuario_id = req.usuario.id (do JWT), nunca id do body.
// - Body validado/sanitizado por zod (seguranca/validacao.js).
// - Queries parametrizadas ($1..$8) — sem concatenação de string.
// =============================================================
import { Router } from 'express'
import { banco } from '../config/database.js'
import { verificarToken } from '../middleware/verificarToken.js'
import { explicarAnalise } from '../services/ia.js'
import { schemaAnalise, validar } from '../seguranca/validacao.js'
import { logErro } from '../seguranca/logger.js'
import { calcularAnaliseFinanceira } from '../services/analiseFinanceira.js'

const router = Router()
router.use(verificarToken)

router.post('/', validar(schemaAnalise), async (req, res) => {
  const {
    preco,
    rendaMensal,
    gastosMensais,
    dinheiroGuardado,
    economiaPretendida,
    parcelas,
    taxaMensalPercentual,
    produto = null,
  } = req.body
  const calculo = calcularAnaliseFinanceira({
    preco,
    rendaMensal,
    gastosMensais,
    dinheiroGuardado,
    economiaPretendida,
    parcelas,
    taxaMensalPercentual,
  })
  const textoResultado = calculo.textoResultado

  try {
    const explicacao = await explicarAnalise({
      ...calculo.numeros,
      preco: Number(preco),
      rendaMensal: Number(rendaMensal),
      gastosMensais: Number(gastosMensais),
      dinheiroGuardado: Number(dinheiroGuardado),
      economiaPretendida: Number(economiaPretendida),
      resultado: textoResultado,
      classificacao: calculo.classificacao,
    })
    // Se veio um produto, salva/atualiza e usa o id interno dele
    let produtoIdBanco = null
    if (produto?.idExterno && produto?.nome) {
      const salvoProduto = await banco.query(
        `INSERT INTO produtos (id_externo, nome, loja, preco, imagem_url, url_produto, origem, categoria)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         ON CONFLICT (id_externo) DO UPDATE SET nome = EXCLUDED.nome, preco = EXCLUDED.preco,
         imagem_url = EXCLUDED.imagem_url, url_produto = EXCLUDED.url_produto,
         atualizado_em = CURRENT_TIMESTAMP RETURNING id`,
        [produto.idExterno, produto.nome, produto.loja ?? null, produto.preco ?? null,
         produto.imagem ?? null, produto.url ?? null, produto.origem ?? 'catalogo_demonstracao', produto.categoria ?? null]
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
    return res.status(500).json({ erro: 'Não foi possível concluir a análise.' })
  }
})

router.get('/', async (req, res) => {
  try {
    const resultado = await banco.query('SELECT id, produto_id, preco_considerado, resultado, criado_em FROM analises WHERE usuario_id = $1 ORDER BY criado_em DESC', [req.usuario.id])
    return res.json(resultado.rows)
  } catch (erro) {
    logErro('analises-get', erro)
    return res.status(500).json({ erro: 'Não foi possível carregar o histórico.' })
  }
})

export default router
