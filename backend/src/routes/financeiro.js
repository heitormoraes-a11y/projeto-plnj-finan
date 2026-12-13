import { Router } from 'express'
import { banco, bancoIndisponivel } from '../config/database.js'
import { verificarToken } from '../middleware/verificarToken.js'
import { schemaDadosFinanceiros, schemaMeta, validar } from '../seguranca/validacao.js'
import { logErro } from '../seguranca/logger.js'

const router = Router()
router.use(verificarToken)

function responderErroBanco(res, operacao, erro, mensagem) {
  logErro(operacao, erro)
  if (bancoIndisponivel(erro)) {
    return res.status(503).json({
      erro: 'Banco de dados indisponível. Nenhum dado foi salvo; tente novamente mais tarde.',
    })
  }
  return res.status(500).json({ erro: mensagem })
}

router.get('/', async (req, res) => {
  try {
    const resultado = await banco.query(
      'SELECT renda_mensal, gastos_mensais, dinheiro_guardado, economia_pretendida FROM dados_financeiros WHERE usuario_id = $1',
      [req.usuario.id],
    )
    return res
      .set('X-Planpay-Storage', 'postgres')
      .json(resultado.rows[0] || {
        renda_mensal: 0,
        gastos_mensais: 0,
        dinheiro_guardado: 0,
        economia_pretendida: 0,
      })
  } catch (erro) {
    return responderErroBanco(res, 'financeiro-get', erro, 'Não foi possível carregar os dados financeiros.')
  }
})

router.put('/', validar(schemaDadosFinanceiros), async (req, res) => {
  const { rendaMensal, gastosMensais, dinheiroGuardado, economiaPretendida } = req.body
  try {
    const resultado = await banco.query(
      `INSERT INTO dados_financeiros (usuario_id, renda_mensal, gastos_mensais, dinheiro_guardado, economia_pretendida)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (usuario_id) DO UPDATE SET renda_mensal = EXCLUDED.renda_mensal,
       gastos_mensais = EXCLUDED.gastos_mensais, dinheiro_guardado = EXCLUDED.dinheiro_guardado,
       economia_pretendida = EXCLUDED.economia_pretendida, atualizado_em = CURRENT_TIMESTAMP
       RETURNING *`,
      [req.usuario.id, rendaMensal, gastosMensais, dinheiroGuardado, economiaPretendida],
    )
    return res.json(resultado.rows[0])
  } catch (erro) {
    return responderErroBanco(res, 'financeiro-put', erro, 'Não foi possível salvar os dados financeiros.')
  }
})

router.get('/metas', async (req, res) => {
  try {
    const resultado = await banco.query(
      'SELECT * FROM metas WHERE usuario_id = $1 ORDER BY criado_em DESC',
      [req.usuario.id],
    )
    return res.json(resultado.rows)
  } catch (erro) {
    return responderErroBanco(res, 'metas-get', erro, 'Não foi possível carregar as metas.')
  }
})

router.post('/metas', validar(schemaMeta), async (req, res) => {
  const { descricao, valorObjetivo, valorAtual = 0 } = req.body
  try {
    const resultado = await banco.query(
      'INSERT INTO metas (usuario_id, descricao, valor_objetivo, valor_atual) VALUES ($1, $2, $3, $4) RETURNING *',
      [req.usuario.id, descricao, valorObjetivo, valorAtual],
    )
    return res.status(201).json(resultado.rows[0])
  } catch (erro) {
    return responderErroBanco(res, 'metas-post', erro, 'Não foi possível criar a meta.')
  }
})

router.delete('/metas/:id', async (req, res) => {
  const id = Number(req.params.id)
  if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ erro: 'Meta inválida.' })
  try {
    const resultado = await banco.query(
      'DELETE FROM metas WHERE id = $1 AND usuario_id = $2 RETURNING id',
      [id, req.usuario.id],
    )
    if (!resultado.rows[0]) return res.status(404).json({ erro: 'Meta não encontrada.' })
    return res.json({ ok: true })
  } catch (erro) {
    return responderErroBanco(res, 'metas-delete', erro, 'Não foi possível remover a meta.')
  }
})

export default router
