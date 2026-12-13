// Armazenamento alternativo de usuários em arquivo JSON.
// Usado quando o PostgreSQL não está acessível (senha errada, banco desligado).
// Mantém hash bcrypt igual ao banco, para que os dados sejam compatíveis:
// quando o PostgreSQL voltar, basta cadastrar novamente ou migrar os registros.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const PASTA_DADOS = path.join(__dirname, '..', '..', 'data')
const ARQUIVO = path.join(PASTA_DADOS, 'usuarios.json')

function carregar() {
  try {
    return JSON.parse(fs.readFileSync(ARQUIVO, 'utf-8'))
  } catch {
    return []
  }
}

function salvar(lista) {
  fs.mkdirSync(PASTA_DADOS, { recursive: true })
  fs.writeFileSync(ARQUIVO, JSON.stringify(lista, null, 2), 'utf-8')
}

export function buscarPorEmail(email) {
  const chave = String(email).trim().toLowerCase()
  return carregar().find((u) => u.email === chave) || null
}

export function buscarPorId(id) {
  return carregar().find((u) => u.id === id) || null
}

export function criar({ nome, email, senhaHash }) {
  const lista = carregar()
  const novo = {
    id: lista.length ? Math.max(...lista.map((u) => u.id)) + 1 : 1,
    nome: nome.trim(),
    email: String(email).trim().toLowerCase(),
    senha_hash: senhaHash,
    criado_em: new Date().toISOString(),
  }
  lista.push(novo)
  salvar(lista)
  return { id: novo.id, nome: novo.nome, email: novo.email }
}

// Exclui o usuário e todos os dados vinculados (direito de eliminação da LGPD).
// Retorna os dados removidos ou null se não existir.
export function excluir(id, email) {
  const lista = carregar()
  const indice = lista.findIndex(
    (u) => u.id === id || String(u.email).trim().toLowerCase() === String(email).trim().toLowerCase(),
  )
  if (indice === -1) return null
  const [removido] = lista.splice(indice, 1)
  salvar(lista)
  return { id: removido.id, email: removido.email }
}

export function atualizarSenha(email, senhaHash) {
  const lista = carregar()
  const chave = String(email).trim().toLowerCase()
  const usuario = lista.find((u) => u.email === chave)
  if (!usuario) return null
  usuario.senha_hash = senhaHash
  salvar(lista)
  return { id: usuario.id }
}

export function atualizarPerfil(id, nome, email) {
  const lista = carregar()
  const usuario = lista.find((item) => item.id === id)
  if (!usuario) return null
  const conflito = lista.find((item) => item.email === String(email).trim().toLowerCase() && item.id !== id)
  if (conflito) return { conflito: true }
  usuario.nome = nome
  usuario.email = String(email).trim().toLowerCase()
  salvar(lista)
  return { id: usuario.id, nome: usuario.nome, email: usuario.email, criado_em: usuario.criado_em }
}
