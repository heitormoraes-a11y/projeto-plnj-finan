import test from 'node:test'
import assert from 'node:assert/strict'
import { explicarAnalise } from '../src/services/ia.js'

test('mantém a explicação numérica disponível sem chave de IA', async () => {
  const chaveOriginal = process.env.OPENAI_API_KEY
  delete process.env.OPENAI_API_KEY
  try {
    const resultado = await explicarAnalise({ preco: 100 })
    assert.equal(resultado.disponivel, false)
    assert.match(resultado.explicacao, /análise numérica/i)
  } finally {
    if (chaveOriginal === undefined) delete process.env.OPENAI_API_KEY
    else process.env.OPENAI_API_KEY = chaveOriginal
  }
})
