import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import { banco } from './config/database.js'
import usuariosRoutes from './routes/usuarios.js'
import financeiroRoutes from './routes/financeiro.js'
import produtosRoutes from './routes/produtos.js'
import analisesRoutes from './routes/analises.js'
import indicadoresRoutes from './routes/indicadores.js'

dotenv.config()
const app = express()
const PORTA = Number(process.env.PORT || 3000)

app.use(cors({ origin: (origem, callback) => {
  if (!origem || /^http:\/\/localhost:517[0-9]$/.test(origem) || origem === process.env.FRONTEND_URL) return callback(null, true)
  return callback(new Error('Origem não permitida pelo CORS.'))
} }))
app.use(express.json())

app.get('/', (req, res) => res.json({ mensagem: 'API do Finora funcionando.' }))
app.get('/api/status', async (req, res) => {
  try {
    await banco.query('SELECT 1')
    return res.json({ api: 'ok', banco: 'conectado' })
  } catch {
    return res.status(503).json({ api: 'ok', banco: 'desconectado', aviso: 'Confira as configurações do PostgreSQL no backend/.env.' })
  }
})

app.use('/api/usuarios', usuariosRoutes)
app.use('/api/financeiro', financeiroRoutes)
app.use('/api/produtos', produtosRoutes)
app.use('/api/analises', analisesRoutes)
app.use('/api/indicadores', indicadoresRoutes)

app.use((req, res) => res.status(404).json({ erro: 'Rota não encontrada.' }))
app.use((erro, req, res, next) => {
  console.error(erro)
  res.status(500).json({ erro: 'Ocorreu um erro inesperado na API.' })
})

app.listen(PORTA, () => console.log(`Finora API rodando em http://localhost:${PORTA}`))
