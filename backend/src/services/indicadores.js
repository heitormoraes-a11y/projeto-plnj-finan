// Serviço de indicadores econômicos e feriados via BrasilAPI.
// Selic/CDI: https://brasilapi.com.br/api/taxas/v1
// Feriados:  https://brasilapi.com.br/api/feriados/v1/{ano}
// Não exige chave de API.

import { buscarCotacao } from "./cambio.js";

export { buscarCotacao };

const TEMPO_LIMITE_MS = 8000;
const cacheTaxas = { dados: null, expiraEm: 0 };

async function buscarComLimite(url) {
  const controlador = new AbortController();
  const cronometro = setTimeout(() => controlador.abort(), TEMPO_LIMITE_MS);
  try {
    const resposta = await fetch(url, { signal: controlador.signal });
    if (!resposta.ok)
      throw new Error(`HTTP ${resposta.status} ao consultar ${url}`);
    return await resposta.json();
  } finally {
    clearTimeout(cronometro);
  }
}

// Taxas oficiais atuais (Selic, CDI etc.)
// A BrasilAPI devolve um array: [{ "nome": "Selic", "valor": 13.75 }, ...]
export async function buscarTaxas() {
  if (cacheTaxas.dados && cacheTaxas.expiraEm > Date.now()) return cacheTaxas.dados;
  const dados = await buscarComLimite("https://brasilapi.com.br/api/taxas/v1");
  if (!Array.isArray(dados)) {
    throw new Error("A BrasilAPI não retornou a lista de taxas.");
  }
  const valorPorNome = (nome) => {
    const item = dados.find((taxa) => String(taxa?.nome || "").toLowerCase() === nome);
    return item ? Number(item.valor) : null;
  };
  const selic = valorPorNome("selic");
  if (!Number.isFinite(selic)) {
    throw new Error("A BrasilAPI não retornou a taxa Selic.");
  }
  const resultado = {
    selic,
    cdi: valorPorNome("cdi"),
    ipca: valorPorNome("ipca"),
    poupanca: valorPorNome("poupanca") ?? valorPorNome("poupança"),
    fonte: "BrasilAPI",
  };
  cacheTaxas.dados = resultado;
  cacheTaxas.expiraEm = Date.now() + 30 * 60 * 1000;
  return resultado;
}

// Feriados nacionais de um ano (padrão: ano atual)
export async function buscarFeriados(ano) {
  const anoNumero = Number(ano) || new Date().getFullYear();
  if (!Number.isInteger(anoNumero) || anoNumero < 1900 || anoNumero > 2200) {
    throw new Error("Informe um ano válido para consultar os feriados.");
  }
  const dados = await buscarComLimite(
    `https://brasilapi.com.br/api/feriados/v1/${anoNumero}`,
  );
  if (!Array.isArray(dados)) {
    throw new Error("A BrasilAPI não retornou a lista de feriados.");
  }
  return dados.map((feriado) => ({
    data: feriado.date,
    nome: feriado.name,
    tipo: feriado.type,
    diaSemana: feriado.week_day,
  }));
}

// Próximos N feriados nacionais a partir de hoje (usado no planejamento por período)
export async function proximosFeriados(quantidade = 3, anoInicial) {
  const limite = Math.min(Math.max(Number(quantidade) || 3, 1), 12);
  const lista = [];
  let ano = Number(anoInicial) || new Date().getFullYear();
  const hoje = new Date().toISOString().slice(0, 10);

  // Consulta no máximo 2 anos para achar feriados futuros
  for (
    let tentativa = 0;
    tentativa < 2 && lista.length < limite;
    tentativa += 1
  ) {
    const feriados = await buscarFeriados(ano + tentativa);
    for (const feriado of feriados) {
      if (feriado.data >= hoje) lista.push(feriado);
    }
  }
  lista.sort((a, b) => a.data.localeCompare(b.data));
  return lista.slice(0, limite);
}
