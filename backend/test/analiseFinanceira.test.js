import test from 'node:test'
import assert from 'node:assert/strict'
import { calcularAnaliseFinanceira } from '../src/services/analiseFinanceira.js'

test('não considera tranquila uma compra que reduz a reserva abaixo do mínimo', () => {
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
  assert.equal(resultado.numeros.opcaoMenorImpactoMensal, 'parcelado')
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
  assert.equal(resultado.numeros.opcaoMenorCusto, 'avista')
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

test('economia pretendida maior que a sobra não é silenciosamente tratada como zero', () => {
  const resultado = calcularAnaliseFinanceira({
    preco: 100,
    rendaMensal: 3000,
    gastosMensais: 2500,
    dinheiroGuardado: 0,
    economiaPretendida: 600,
    parcelas: 1,
  })

  assert.equal(resultado.numeros.disponivelDepoisDaMeta, -100)
  assert.equal(resultado.classificacao, 'apertada')
  assert.equal(resultado.numeros.mesesComSobra, null)
})

test('parcela acima do saldo mensal não se torna recomendada por dinheiro guardado', () => {
  const resultado = calcularAnaliseFinanceira({
    preco: 14400,
    rendaMensal: 4000,
    gastosMensais: 3000,
    dinheiroGuardado: 50000,
    economiaPretendida: 500,
    parcelas: 12,
  })

  assert.equal(resultado.classificacao, 'nao-recomendada')
})
