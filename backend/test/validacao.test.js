import test from 'node:test'
import assert from 'node:assert/strict'
import { schemaCadastro, schemaMeta, schemaPerfil, validar } from '../src/seguranca/validacao.js'

test('validação preserva nome e descrição sem escapar caracteres', () => {
  const perfil = schemaPerfil.parse({
    nome: 'Ana & Carlos',
    email: 'ANA@EXAMPLE.COM',
  })
  assert.equal(perfil.nome, 'Ana & Carlos')
  assert.equal(perfil.email, 'ana@example.com')

  const meta = schemaMeta.parse({
    descricao: 'Viagem < família',
    valorObjetivo: 5000,
  })
  assert.equal(meta.descricao, 'Viagem < família')
})

test('middleware de validação retorna primeira mensagem amigável', () => {
  const middleware = validar(schemaCadastro)
  const req = {
    body: { nome: '', email: 'inválido', senha: '123' },
    originalUrl: '/api/usuarios/cadastro',
  }
  let status
  let corpo
  const res = {
    status(valor) {
      status = valor
      return this
    },
    json(valor) {
      corpo = valor
      return this
    },
  }
  middleware(req, res, () => assert.fail('não deveria validar'))
  assert.equal(status, 400)
  assert.equal(typeof corpo.erro, 'string')
})
