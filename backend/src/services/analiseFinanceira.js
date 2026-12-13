function arredondar(valor) {
  return Number(valor.toFixed(2))
}

export function calcularAnaliseFinanceira({
  preco,
  rendaMensal,
  gastosMensais,
  dinheiroGuardado,
  economiaPretendida = 0,
  parcelas = 1,
  taxaMensalPercentual = 0,
}) {
  const valorVista = Number(preco)
  const renda = Number(rendaMensal)
  const gastos = Number(gastosMensais)
  const guardado = Number(dinheiroGuardado)
  const economia = Number(economiaPretendida)
  const quantidadeParcelas = Number(parcelas)
  const taxaMensal = Number(taxaMensalPercentual)

  const sobraAposGastos = renda - gastos
  const sobraAposMeta = sobraAposGastos - economia
  const reservaMinima = gastos * 3
  const valorDisponivelGuardado = Math.max(0, guardado - reservaMinima)

  let valorParcela = valorVista
  if (quantidadeParcelas > 1) {
    if (taxaMensal > 0) {
      const taxa = taxaMensal / 100
      const fator = (1 + taxa) ** quantidadeParcelas
      valorParcela = valorVista * ((taxa * fator) / (fator - 1))
    } else {
      valorParcela = valorVista / quantidadeParcelas
    }
  }
  valorParcela = arredondar(valorParcela)
  const totalParcelado = arredondar(valorParcela * quantidadeParcelas)
  const custoExtra = arredondar(Math.max(0, totalParcelado - valorVista))
  const impactoMensal = quantidadeParcelas === 1 ? valorVista : valorParcela
  const sobraMensalDepoisDaCompra = sobraAposMeta - impactoMensal
  const valorRetiradoDaReserva = quantidadeParcelas === 1
    ? Math.max(0, valorVista - Math.max(0, sobraAposMeta))
    : 0
  const reservaDepoisDaCompra = guardado - valorRetiradoDaReserva

  const compraTranquila = sobraAposMeta >= 0 &&
    reservaDepoisDaCompra >= reservaMinima &&
    (quantidadeParcelas === 1
      ? valorVista <= sobraAposMeta + valorDisponivelGuardado
      : valorParcela <= sobraAposMeta)
  const compraApertada = !compraTranquila && (
    quantidadeParcelas === 1
      ? valorVista <= Math.max(0, sobraAposGastos) + guardado
      : valorParcela <= Math.max(0, sobraAposGastos)
  )

  const classificacao = compraTranquila
    ? 'tranquila'
    : compraApertada
      ? 'apertada'
      : 'nao-recomendada'
  const textoResultado = {
    tranquila: 'Compra tranquila: ela cabe no orçamento após os gastos e a economia planejada, sem reduzir a reserva abaixo da referência de três meses de gastos.',
    apertada: 'Compra apertada: ela pode ser paga, mas reduz sua margem mensal, interfere na economia planejada ou deixa a reserva abaixo da referência.',
    'nao-recomendada': 'Compra não recomendada: o valor ou a parcela excede a capacidade mensal e os recursos disponíveis sem comprometer despesas essenciais.',
  }[classificacao]

  const opcaoMenorCusto = Math.abs(valorVista - totalParcelado) < 0.01
    ? 'empate'
    : valorVista < totalParcelado
      ? 'avista'
      : 'parcelado'
  const opcaoMenorImpactoMensal = quantidadeParcelas > 1 && valorParcela < valorVista
    ? 'parcelado'
    : 'avista'

  return {
    classificacao,
    textoResultado,
    numeros: {
      rendaMensal: renda,
      gastosMensais: gastos,
      dinheiroGuardado: guardado,
      economiaPretendida: economia,
      disponivelMensal: Math.max(0, sobraAposGastos),
      disponivelDepoisDaMeta: sobraAposMeta,
      reservaMinima,
      reservaDepoisDaCompra: Math.max(0, reservaDepoisDaCompra),
      sobraMensalDepoisDaCompra,
      precoVista: valorVista,
      quantidadeParcelas,
      valorParcela,
      totalParcelado,
      custoExtra,
      valorRetiradoDaReserva,
      utilizaReserva: valorRetiradoDaReserva > 0,
      faltaReserva: Math.max(0, reservaMinima - reservaDepoisDaCompra),
      mesesComSobra: sobraAposMeta > 0
        ? Math.ceil(Math.max(0, valorVista - valorDisponivelGuardado) / sobraAposMeta)
        : null,
      opcaoMenorCusto,
      opcaoMenorImpactoMensal,
      taxaMensalPercentual: taxaMensal,
    },
  }
}
