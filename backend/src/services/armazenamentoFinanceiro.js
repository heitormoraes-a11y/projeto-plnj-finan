import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const PASTA_DADOS = path.join(__dirname, '..', '..', 'data')
const ARQUIVO = path.join(PASTA_DADOS, 'financeiro.json')

function carregar() {
  try { return JSON.parse(fs.readFileSync(ARQUIVO, 'utf-8')) } catch { return {} }
}
function salvar(dados) { fs.mkdirSync(PASTA_DADOS, { recursive: true }); fs.writeFileSync(ARQUIVO, JSON.stringify(dados, null, 2), 'utf-8') }

export function buscar(usuarioId) {
  const todos = carregar()
  return todos[usuarioId] || { renda_mensal: 0, gastos_mensais: 0, dinheiro_guardado: 0, economia_pretendida: 0 }
}
export function salvarDados(usuarioId, dados) {
  const todos = carregar()
  todos[usuarioId] = { ...dados, usuario_id: usuarioId, atualizado_em: new Date().toISOString() }
  salvar(todos)
  return todos[usuarioId]
}
export function buscarMetas(usuarioId) {
  const todos = carregar()
  return (todos[`metas_${usuarioId}`] || [])
}
export function adicionarMeta(usuarioId, meta) {
  const todos = carregar()
  const chave = `metas_${usuarioId}`
  const lista = todos[chave] || []
  const nova = { id: lista.length ? Math.max(...lista.map((m) => m.id)) + 1 : 1, ...meta, usuario_id: usuarioId, criado_em: new Date().toISOString() }
  lista.unshift(nova)
  todos[chave] = lista
  salvar(todos)
  return nova
}
export function removerMeta(usuarioId, id) {
  const todos = carregar()
  const chave = `metas_${usuarioId}`
  const lista = todos[chave] || []
  const idx = lista.findIndex((m) => m.id === id)
  if (idx === -1) return false
  lista.splice(idx, 1)
  todos[chave] = lista
  salvar(todos)
  return true
}

// Exclui todos os dados financeiros e metas de um usuário (LGPD).
export function excluirTudo(usuarioId) {
  const todos = carregar()
  const chaves = [String(usuarioId), `metas_${usuarioId}`]
  let removeu = false
  for (const chave of chaves) {
    if (chave in todos) {
      delete todos[chave]
      removeu = true
    }
  }
  if (removeu) salvar(todos)
  return removeu
}
export function erroDeConexao(erro) {
  return ['ECONNREFUSED', 'ETIMEDOUT', 'ENOTFOUND', 'ECONNRESET'].includes(erro.code) ||
    ['28P01', '3D000', '42P01', '42704', '57P03'].includes(erro.code) ||
    String(erro.message).includes('SASL')
}
