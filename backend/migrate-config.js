// Configuração do node-pg-migrate.
// Aceita DATABASE_URL completa ou monta a partir das variáveis do backend/.env
// (mesmas usadas pelo src/config/database.js). NUNCA coloque a senha aqui:
// ela vem sempre de variáveis de ambiente.
import dotenv from 'dotenv'
dotenv.config()

const url =
  process.env.DATABASE_URL ||
  `postgres://${encodeURIComponent(process.env.DB_USER || 'postgres')}:` +
    `${encodeURIComponent(process.env.DB_PASSWORD || '')}@` +
    `${process.env.DB_HOST || 'localhost'}:${process.env.DB_PORT || 5432}` +
    `/${process.env.DB_NAME || 'planpay'}`

export default {
  databaseUrl: url,
  migrationsTable: 'pgmigrations',
  dir: 'migrations',
  verbose: false,
}
