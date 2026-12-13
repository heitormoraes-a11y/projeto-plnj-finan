export function calcularAnaliseFinanceira({
  preco,
  rendaMensal,
  gastosMensais,
  dinheiroGuardado,
  economiaPretendida = 0,
  parcelas = 1,
  taxaMensalPercentual = 0,
}) {
  const precoBase = Number(preco)
  const renda = Number(rendaMensal)
  const gastos = Number(gastosMensais)
  const guardado = Number(dinheiroGuardado)
  const economia = Number(economiaPretendida)
  const quantidadeParcelas = Number(parcelas)
  const taxaMensal = Number(taxaMensalPercentual)

  const disponivelMensal = Math.max(0, renda - gastos)
  const disponivelDepoisDaMeta = Math.max(0, disponivelMensal - economia)
  const reservaMinima = gastos * 3

  let valorParcela = precoBase
  let totalParcelado = precoBase
  if (quantidadeParcelas > 1) {
    if (taxaMensal > 0) {
      const fator = taxaMensal / 100
      const base = (1 + fator) ** quantidadeParcelas
      const coeficiente = (fator * base) / (base - 1)
      valorParcela = precoBase * coeficiente
      totalParcelado = valorParcela * quantidadeParcelas
    } else {
      valorParcela = precoBase / quantidadeParcelas
      totalParcelado = precoBase
    }
  }

  const custoExtramensal = quantidadeParcelas > 1 ? valorParcela : precoBase
  const sobraMensalDepoisDaCompra = disponivelDepoisDaMeta - custoExtramensal
  const reservaDepoisDaVista = quantidadeParcelas === 1
    ? guardado - precoBase
    : guardado
  const custoExtra = Math.max(0, totalParcelado - precoBase)

  let classificacao
  let textoResultado
  if (
    quantidadeParcelas === 1
      ? sobraMensalDepoisDaCompra >= 0 &&
        guardado >= precoBase &&
        reservaDepoisDaVista >= reservaMinima
      : sobraMensalDepoisDaCompra >= 0 &&
        reservaMinima <= guardado &&
        totalParcelado <= disponivelDepoisDaMeta * quantidadeParcelas + guardado
  ) {
    classificacao = 'tranquila'
    textoResultado = 'Compra tranquila: ela cabe no orçamento após os gastos essenciais e a economia pretendida, mantendo uma reserva adequada.'
  } else if (
    custoExtramensal <= disponivelMensal &&
    guardado + disponivelDepoisDaMeta * quantidadeParcelas >= totalParcelado &&
    reservaDepoisDaVista >= 0
  ) {
    classificacao = 'apertada'
    textoResultado = 'Compra apertada: é possível, mas pode reduzir sua reserva ou comprometer parte relevante da margem mensal.'
  } else {
    classificacao = 'nao-recomendada'
    textoResultado = 'Compra não recomendada: o custo ou o impacto mensal ultrapassa o que o orçamento sustenta hoje.'
  }

  return {
    classificacao,
    textoResultado,
    numeros: {
      rendaMensal: renda,
      gastosMensais: gastos,
      dinheiroGuardado: guardado,
      economiaPretendida: economia,
      disponivelMensal,
      disponivelDepoisDaMeta,
      reservaMinima,
      reservaDepoisDaVista: Math.max(0, reservaDepoisDaVista),
      sobraMensalDepoisDaCompra,
      precoVista: precoBase,
      quantidadeParcelas,
      valorParcela,
      totalParcelado,
      custoExtra,
      utilizaReserva: quantidadeParcelas === 1 && precoBase > disponivelDepoisDaMeta,
      faltaReserva: Math.max(0, reservaMinima - reservaDepoisDaVista),
      mesesComSobra: disponivelMensal > 0
        ? Math.ceil(precoBase / disponivelDepoisDaMeta)
        : null,
    },
  }
}
