import { Router } from 'express'
import { buscarCotacao } from '../services/cambio.js'
import { buscarTaxas, buscarFeriados, proximosFeriados } from '../services/indicadores.js'

const router = Router()

// Cotação de uma moeda em BRL (BrasilAPI, com fallback na AwesomeAPI)
router.get('/cambio/:moeda', async (req, res) => {
  try {
    const cotacao = await buscarCotacao(req.params.moeda)
    return res.json(cotacao)
  } catch (erro) {
    return res.status(502).json({ erro: erro.message })
  }
})

// Taxas oficiais atuais (Selic, CDI, poupança)
router.get('/', async (req, res) => {
  try {
    const taxas = await buscarTaxas()
    return res.json(taxas)
  } catch (erro) {
    return res.status(502).json({ erro: 'Não foi possível obter os indicadores agora. ' + erro.message })
  }
})

// Feriados nacionais de um ano (opcional ?ano=)
router.get('/feriados', async (req, res) => {
  try {
    const feriados = await buscarFeriados(req.query.ano)
    return res.json(feriados)
  } catch (erro) {
    return res.status(502).json({ erro: 'Não foi possível obter os feriados. ' + erro.message })
  }
})

// Próximos feriados nacionais (para planejamento por período)
router.get('/feriados/proximos', async (req, res) => {
  try {
    const lista = await proximosFeriados(req.query.quantidade, req.query.ano)
    return res.json(lista)
  } catch (erro) {
    return res.status(502).json({ erro: 'Não foi possível obter os próximos feriados. ' + erro.message })
  }
})

export default router
