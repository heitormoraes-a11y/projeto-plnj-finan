import test from 'node:test'
import assert from 'node:assert/strict'
import { calcularAnaliseFinanceira } from '../src/services/analiseFinanceira.js'

test('não considera tranquila uma compra paga com reserva quando a reserva ficaria abaixo do mínimo', () => {
  const resultado = calcularAnaliseFinanceira({
    preco: 1000,
    rendaMensal: 5000,
    gastosMensais: 2000,
    dinheiroGuardado: 3000,
    economiaPretendida: 500,
    parcelas: 1,
  })

  assert.equal(resultado.classificacao, 'apertada')
  assert.equal(resultado.numeros.precoVista, 1000)
  assert.equal(resultado.numeros.reservaMinima, 6000)
})

test('parcelamento sem juros mantém o custo total e distribui o impacto mensal', () => {
  const resultado = calcularAnaliseFinanceira({
    preco: 1200,
    rendaMensal: 5000,
    gastosMensais: 2500,
    dinheiroGuardado: 3000,
    economiaPretendida: 500,
    parcelas: 12,
  })

  assert.equal(resultado.numeros.valorParcela, 100)
  assert.equal(resultado.numeros.totalParcelado, 1200)
  assert.equal(resultado.numeros.custoExtra, 0)
})

test('juros aumentam o total parcelado quando uma taxa mensal é informada', () => {
  const resultado = calcularAnaliseFinanceira({
    preco: 1200,
    rendaMensal: 5000,
    gastosMensais: 2500,
    dinheiroGuardado: 3000,
    economiaPretendida: 500,
    parcelas: 12,
    taxaMensalPercentual: 3,
  })

  assert.ok(resultado.numeros.valorParcela > 100)
  assert.ok(resultado.numeros.totalParcelado > 1200)
  assert.ok(resultado.numeros.custoExtra > 0)
})

test('compra acima da capacidade mensal e da reserva é não recomendada', () => {
  const resultado = calcularAnaliseFinanceira({
    preco: 100000,
    rendaMensal: 3000,
    gastosMensais: 2500,
    dinheiroGuardado: 1000,
    economiaPretendida: 300,
    parcelas: 24,
  })

  assert.equal(resultado.classificacao, 'nao-recomendada')
})
