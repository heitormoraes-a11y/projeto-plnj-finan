import pg from 'pg'
import dotenv from 'dotenv'

dotenv.config()

const { Pool } = pg

export const banco = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 5432),
  database: process.env.DB_NAME || 'planpay',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD,
})

banco.on('error', (erro) => {
  console.error('Erro inesperado na conexão com o PostgreSQL:', erro.message)
})

export function bancoIndisponivel(erro) {
  return ['ECONNREFUSED', 'ETIMEDOUT', 'ENOTFOUND', 'ECONNRESET', 'EHOSTUNREACH'].includes(erro?.code) ||
    ['28P01', '3D000', '57P01', '57P03'].includes(erro?.code) ||
    String(erro?.message || '').includes('SASL')
}
