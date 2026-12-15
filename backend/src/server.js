// =============================================================
// CONTEXTO PARA IA/DEV:
// - Portas em dev: backend http://localhost:3000, frontend Vite
//   http://localhost:5173. O CORS aceita localhost:517x em dev; em produção
//   (NODE_ENV=production) aceita APENAS FRONTEND_URL — definir essa variável.
// - Rotas: /api/usuarios, /api/financeiro, /api/produtos,
//   /api/analises, /api/indicadores. /api/status é a sonda de monitoramento
//   (uptime, versão, banco) — aponte um UptimeRobot/HealthChecks.io nela.
// - Rate limit global + específico em login/cadastro (seguranca/rateLimit.js).
// - Logs estruturados via pino (seguranca/logger.js) — nunca logar segredos.
// - Em produção: configurar JWT_SECRET, FRONTEND_URL, SMTP e NODE_ENV=production.
// =============================================================
import express from 'express'
import cors from 'cors'
import cookieParser from 'cookie-parser'
import dotenv from 'dotenv'
import { banco } from './config/database.js'
import usuariosRoutes from './routes/usuarios.js'
import financeiroRoutes from './routes/financeiro.js'
import produtosRoutes from './routes/produtos.js'
import analisesRoutes from './routes/analises.js'
import indicadoresRoutes from './routes/indicadores.js'
import { limiteGlobal } from './seguranca/rateLimit.js'
import { log, logErro } from './seguranca/logger.js'

// Versão lida do package.json para expor em /api/status
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const { version } = require('../package.json')

dotenv.config()
const app = express()
const PORTA = Number(process.env.PORT || 3000)
const EM_PRODUCAO = process.env.NODE_ENV === 'production'

app.disable('x-powered-by')
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('Referrer-Policy', 'no-referrer')
  res.setHeader('X-Frame-Options', 'DENY')
  next()
})

if (!process.env.JWT_SECRET || (EM_PRODUCAO && process.env.JWT_SECRET.length < 32)) {
  throw new Error('Configure JWT_SECRET (mínimo 32 caracteres em produção) no ambiente do backend.')
}

// Confiar em X-Forwarded-For somente atrás de proxy (correto p/ rate limit por IP real)
if (EM_PRODUCAO) app.set('trust proxy', 1)

const originasPermitidas = (origem, callback) => {
  // Em dev: aceita qualquer porta do Vite (517x) na mesma máquina
  if (!EM_PRODUCAO && (!origem || /^http:\/\/localhost:517[0-9]$/.test(origem))) return callback(null, true)
  // Em produção: SÓ o endereço exato de FRONTEND_URL (sem curingas)
  const permitida = process.env.FRONTEND_URL
  if (origem && permitida && origem === permitida) return callback(null, true)
  log.warn({ origem }, 'cors_origem_bloqueada')
  return callback(new Error('Origem não permitida pelo CORS.'))
}
app.use(cors({ origin: originasPermitidas, credentials: true }))

// Limite global de requisições (proteção ampla; auth tem limites próprios)
app.use(limiteGlobal)

app.use(express.json({ limit: '100kb' })) // teto de payload, evita abuso de memória
app.use(cookieParser())

const INICIO = Date.now()

app.get('/', (req, res) => res.json({ mensagem: 'API do planpay funcionando.' }))

// Sonda de monitoramento (UptimeRobot/HealthChecks.io deve apontar aqui).
// Devolve uptime, versão e situação do banco — nada de dados de usuário.
app.get('/api/status', async (req, res) => {
  let bancoEstado = 'desconectado'
  let bancoOk = false
  try {
    await banco.query('SELECT 1')
    bancoEstado = 'conectado'
    bancoOk = true
  } catch (erro) {
    logErro('status-banco', erro)
  }
  const corpo = {
    api: 'ok',
    banco: bancoEstado,
    versao: version,
    ambiente: EM_PRODUCAO ? 'production' : 'development',
    uptimeSegundos: Math.floor(process.uptime()),
    ligadoDesde: new Date(INICIO).toISOString(),
  }
  return bancoOk ? res.json(corpo) : res.status(503).json({ ...corpo, aviso: 'Confira as configurações do PostgreSQL no backend/.env.' })
})

app.use('/api/usuarios', usuariosRoutes)
app.use('/api/financeiro', financeiroRoutes)
app.use('/api/produtos', produtosRoutes)
app.use('/api/analises', analisesRoutes)
app.use('/api/indicadores', indicadoresRoutes)

app.use((req, res) => res.status(404).json({ erro: 'Rota não encontrada.' }))
app.use((erro, req, res, next) => {
  logErro('middleware-erro', erro, { rota: req.originalUrl })
  res.status(500).json({ erro: 'Ocorreu um erro inesperado na API.' })
})

const servidor = app.listen(PORTA, () => {
  log.info(`planpay API rodando em http://localhost:${PORTA} (v${version})`)
})

// Encerramento gracioso: fecha servidor e pool do banco (bom p/ Docker/PM2)
async function encerrar(sinal) {
  log.info({ sinal }, 'encerrando_servidor')
  servidor.close(async () => {
    await banco.end()
    process.exit(0)
  })
  setTimeout(() => process.exit(1), 5000).unref()
}
process.on('SIGTERM', () => encerrar('SIGTERM'))
process.on('SIGINT', () => encerrar('SIGINT'))
