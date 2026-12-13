// Validação centralizada com zod.
// Toda rota que recebe body/query usa estes schemas ANTES de tocar no banco.
// Sanitização: trim em todos os campos de texto + escape de HTML nos campos
// de texto livre (descrição de meta) para evitar XSS em reuso futuro do dado.
import { z } from 'zod'
import { log } from './logger.js'

// ---------- Helpers de sanitização ----------

// Escape básico de HTML: &, <, >, ", '
export function escaparHtml(texto) {
  return String(texto)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

const textoLivre = (min, max) =>
  z
    .string()
    .trim()
    .min(min)
    .max(max)
    .transform((valor) => escaparHtml(valor))

// ---------- Schemas por rota ----------

export const schemaCadastro = z.object({
  nome: textoLivre(1, 120),
  email: z.string().trim().toLowerCase().email().max(180),
  senha: z.string().min(6, 'Senha precisa de pelo menos 6 caracteres.').max(72), // bcrypt limita a 72 bytes
})

export const schemaLogin = z.object({
  email: z.string().trim().toLowerCase().email().max(180),
  senha: z.string().min(1).max(72),
})

export const schemaPerfil = z.object({
  nome: textoLivre(1, 120),
  email: z.string().trim().toLowerCase().email().max(180),
})

export const schemaPreferencias = z.object({
  idioma: z.enum(['pt-BR', 'en-US', 'es-AR']),
  moeda: z.enum(['BRL', 'USD', 'EUR', 'GBP', 'JPY', 'ARS', 'MXN', 'CAD', 'AUD', 'CNY', 'CHF', 'INR']),
})

export const schemaRecuperacao = z.object({
  email: z.string().trim().toLowerCase().email().max(180),
})

export const schemaRedefinirSenha = z.object({
  token: z.string().trim().min(10).max(120),
  senha: z.string().min(6).max(72),
})

export const schemaDadosFinanceiros = z.object({
  rendaMensal: z.coerce.number().finite().min(0).max(1e9),
  gastosMensais: z.coerce.number().finite().min(0).max(1e9),
  dinheiroGuardado: z.coerce.number().finite().min(0).max(1e9),
  economiaPretendida: z.coerce.number().finite().min(0).max(1e9),
})

export const schemaMeta = z.object({
  descricao: textoLivre(1, 180),
  valorObjetivo: z.coerce.number().finite().positive().max(1e9),
  valorAtual: z.coerce.number().finite().min(0).max(1e9).default(0),
})

export const schemaAnalise = z.object({
  preco: z.coerce.number().finite().min(0).max(1e9),
  parcelas: z.coerce.number().int().min(1).max(120).default(1),
  taxaMensalPercentual: z.coerce.number().finite().min(0).max(100).default(0),
  produto: z
    .object({
      idExterno: z.string().trim().max(120),
      nome: z.string().trim().max(300),
      loja: z.string().trim().max(180).optional().nullable(),
      preco: z.coerce.number().min(0).max(1e9).optional().nullable(),
      moeda: z.string().trim().max(10).optional().nullable(),
      precoOriginal: z.coerce.number().finite().min(0).max(1e9).optional().nullable(),
      moedaOriginal: z.string().trim().max(3).optional().nullable(),
      disponibilidade: z.string().trim().max(100).optional().nullable(),
      demonstracao: z.boolean().optional(),
      imagem: z.string().url().max(1000).optional().nullable(),
      url: z.string().url().max(1000).optional().nullable(),
      origem: z.string().trim().max(60).optional().nullable(),
      categoria: z.string().trim().max(100).optional().nullable(),
    })
    .optional()
    .nullable(),
}).superRefine((dados, contexto) => {
  if (dados.produto?.moeda && dados.produto.moeda.toUpperCase() !== 'BRL') {
    contexto.addIssue({
      code: 'custom',
      path: ['produto', 'moeda'],
      message: 'Converta o preço para reais antes de salvar a análise do produto.',
    })
  }
})

export const schemaSalvarProduto = z.object({
  idExterno: z.string().trim().min(1).max(120),
  nome: textoLivre(1, 300),
  loja: z.string().trim().max(180).optional().nullable(),
  preco: z.coerce.number().min(0).max(1e9).optional().nullable(),
  moeda: z.string().trim().length(3).optional().nullable(),
  precoOriginal: z.coerce.number().min(0).max(1e9).optional().nullable(),
  moedaOriginal: z.string().trim().length(3).optional().nullable(),
  disponibilidade: z.string().trim().max(100).optional().nullable(),
  demonstracao: z.boolean().optional(),
  imagem: z.string().max(1000).optional().nullable(),
  url: z.string().url().max(1000).nullable(),
  origem: z.string().trim().max(60).optional().nullable(),
  categoria: z.string().trim().max(100).optional().nullable(),
})

export const schemaTermoBusca = z.object({
  q: z.string().trim().min(2).max(100),
})

// ---------- Middleware ----------

// Valida req.body (ou req.query quando `alvo === 'query'`) contra o schema.
// Em erro, responde 400 com a primeira mensagem amigável do zod.
export function validar(schema, alvo = 'body') {
  return (req, res, next) => {
    const resultado = schema.safeParse(req[alvo])
    if (!resultado.success) {
      const mensagem = resultado.error.issues[0]?.message || 'Dados inválidos.'
      log.warn({ rota: req.originalUrl, motivo: mensagem }, 'validacao_reprovada')
      return res.status(400).json({ erro: mensagem })
    }
    // Substitui pelo dado validado/sanitizado (trim, lowercase, escape)
    req[alvo] = resultado.data
    next()
  }
}
