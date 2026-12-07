import { Router } from 'express'
import { banco } from '../config/database.js'
import { verificarToken } from '../middleware/verificarToken.js'
import * as local from '../services/armazenamentoFinanceiro.js'

const router = Router()
router.use(verificarToken)

function eErroDeConexao(erro) { return local.erroDeConexao(erro) }

router.get('/', async (req, res) => {
  try {
    const resultado = await banco.query('SELECT renda_mensal, gastos_mensais, dinheiro_guardado, economia_pretendida FROM dados_financeiros WHERE usuario_id = $1', [req.usuario.id])
    return res.json(resultado.rows[0] || { renda_mensal: 0, gastos_mensais: 0, dinheiro_guardado: 0, economia_pretendida: 0 })
  } catch (erro) {
    if (!eErroDeConexao(erro)) { console.error(erro); return res.status(500).json({ erro: 'Não foi possível carregar os dados financeiros.' }) }
    return res.json(local.buscar(req.usuario.id))
  }
})

router.put('/', async (req, res) => {
  const { rendaMensal, gastosMensais, dinheiroGuardado, economiaPretendida } = req.body
  const valores = [rendaMensal, gastosMensais, dinheiroGuardado, economiaPretendida]
  if (valores.some((valor) => valor === undefined || !Number.isFinite(Number(valor)) || Number(valor) < 0)) {
    return res.status(400).json({ erro: 'Preencha todos os valores com números iguais ou maiores que zero.' })
  }
  try {
    const resultado = await banco.query(
      `INSERT INTO dados_financeiros (usuario_id, renda_mensal, gastos_mensais, dinheiro_guardado, economia_pretendida)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (usuario_id) DO UPDATE SET renda_mensal = EXCLUDED.renda_mensal,
       gastos_mensais = EXCLUDED.gastos_mensais, dinheiro_guardado = EXCLUDED.dinheiro_guardado,
       economia_pretendida = EXCLUDED.economia_pretendida, atualizado_em = CURRENT_TIMESTAMP
       RETURNING *`,
      [req.usuario.id, ...valores.map(Number)]
    )
    return res.json(resultado.rows[0])
  } catch (erro) {
    if (!eErroDeConexao(erro)) { console.error(erro); return res.status(500).json({ erro: 'Não foi possível salvar os dados financeiros.' }) }
    const salvo = local.salvarDados(req.usuario.id, { renda_mensal: Number(rendaMensal), gastos_mensais: Number(gastosMensais), dinheiro_guardado: Number(dinheiroGuardado), economia_pretendida: Number(economiaPretendida) })
    return res.json(salvo)
  }
})

router.get('/metas', async (req, res) => {
  try {
    const resultado = await banco.query('SELECT * FROM metas WHERE usuario_id = $1 ORDER BY criado_em DESC', [req.usuario.id])
    return res.json(resultado.rows)
  } catch (erro) {
    if (!eErroDeConexao(erro)) { console.error(erro); return res.status(500).json({ erro: 'Não foi possível carregar as metas.' }) }
    return res.json(local.buscarMetas(req.usuario.id))
  }
})

router.post('/metas', async (req, res) => {
  const { descricao, valorObjetivo, valorAtual = 0 } = req.body
  if (!descricao || Number(valorObjetivo) <= 0 || Number(valorAtual) < 0) {
    return res.status(400).json({ erro: 'Informe uma descrição e valores válidos para a meta.' })
  }
  try {
    const resultado = await banco.query(
      'INSERT INTO metas (usuario_id, descricao, valor_objetivo, valor_atual) VALUES ($1, $2, $3, $4) RETURNING *',
      [req.usuario.id, descricao, Number(valorObjetivo), Number(valorAtual)]
    )
    return res.status(201).json(resultado.rows[0])
  } catch (erro) {
    if (!eErroDeConexao(erro)) { console.error(erro); return res.status(500).json({ erro: 'Não foi possível criar a meta.' }) }
    const nova = local.adicionarMeta(req.usuario.id, { descricao, valor_objetivo: Number(valorObjetivo), valor_atual: Number(valorAtual) })
    return res.status(201).json(nova)
  }
})

router.delete('/metas/:id', async (req, res) => {
  const id = Number(req.params.id)
  if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ erro: 'Meta inválida.' })
  try {
    const resultado = await banco.query('DELETE FROM metas WHERE id = $1 AND usuario_id = $2 RETURNING id', [id, req.usuario.id])
    if (!resultado.rows[0]) return res.status(404).json({ erro: 'Meta não encontrada.' })
    return res.json({ ok: true })
  } catch (erro) {
    if (!eErroDeConexao(erro)) { console.error(erro); return res.status(500).json({ erro: 'Não foi possível remover a meta.' }) }
    if (!local.removerMeta(req.usuario.id, id)) return res.status(404).json({ erro: 'Meta não encontrada.' })
    return res.json({ ok: true })
  }
})

export default router
