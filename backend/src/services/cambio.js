// Servi�o de c�mbio no backend.
// Fonte principal: BrasilAPI (https://brasilapi.com.br/api/cambio/v1/{moeda})
// Fallback: AwesomeAPI (https://economia.awesomeapi.com.br)
// Nenhuma das duas exige chave de API.

const TEMPO_LIMITE_MS = 8000;

// Faz fetch com limite de tempo; erro claro se a rede n�o responder.
async function buscarComLimite(url) {
  const controlador = new AbortController();
  const cronometro = setTimeout(() => controlador.abort(), TEMPO_LIMITE_MS);
  try {
    const resposta = await fetch(url, { signal: controlador.signal });
    if (!resposta.ok) {
      throw new Error(`HTTP ${resposta.status} ao consultar ${url}`);
    }
    return await resposta.json();
  } finally {
    clearTimeout(cronometro);
  }
}

// Fonte principal: BrasilAPI.
// Endpoint: /cambio/v1/cotacao/{moeda}/{data} (a data � obrigat�ria).
// Fins de semana/dias sem boletim retornam o �ltimo boletim PTAX dispon�vel.
// Devolve o valor de COMPRA do boletim de FECHAMENTO PTAX (ou o �ltimo do dia).
async function buscarBrasilAPI(moeda) {
  const moedaAlvo = moeda.toUpperCase();
  // A BrasilAPI pode ainda n�o ter o boletim do dia: tenta hoje e at� 3 dias anteriores
  const hoje = new Date();
  let ultimoErro = null;
  for (let diasAtras = 0; diasAtras <= 3; diasAtras += 1) {
    const data = new Date(hoje);
    data.setDate(hoje.getDate() - diasAtras);
    const dataISO = data.toISOString().slice(0, 10);
    try {
      const dados = await buscarComLimite(
        `https://brasilapi.com.br/api/cambio/v1/cotacao/${moedaAlvo}/${dataISO}`,
      );
      const boletins = Array.isArray(dados?.cotacoes) ? dados.cotacoes : [];
      if (boletins.length === 0) throw new Error("sem boletins nesta data");
      // Prefere o boletim de fechamento PTAX; sen�o usa o �ltimo do dia
      const boletim =
        boletins.find((b) => b.tipo_boletim === "FECHAMENTO PTAX") ||
        boletins[boletins.length - 1];
      const valor = Number(boletim.cotacao_compra);
      if (!Number.isFinite(valor) || valor <= 0) throw new Error("cota��o inv�lida");
      return {
        valor, // quanto 1 unidade da moeda vale em BRL (compra)
        data: boletim.data_hora_cotacao || dados?.data || null,
        fonte: "BrasilAPI",
      };
    } catch (erro) {
      ultimoErro = erro.message;
    }
  }
  throw new Error(`BrasilAPI n�o retornou cota��o de ${moedaAlvo}: ${ultimoErro}`);
}

// Fallback: AwesomeAPI (formato USD-BRL, EUR-BRL etc.)
async function buscarAwesomeAPI(moeda) {
  const moedaAlvo = moeda.toUpperCase();
  const dados = await buscarComLimite(
    `https://economia.awesomeapi.com.br/json/last/${moedaAlvo}-BRL`,
  );
  const item = dados?.[`${moedaAlvo}BRL`];
  const valor = Number(item?.bid);
  if (!Number.isFinite(valor) || valor <= 0) {
    throw new Error(`A AwesomeAPI n�o retornou cota��o para ${moedaAlvo}.`);
  }
  return {
    valor, // quanto 1 unidade da moeda vale em BRL
    data: item?.create_date || null,
    fonte: "AwesomeAPI",
  };
}

// Devolve quanto 1 unidade da moeda vale em BRL.
// Tenta BrasilAPI primeiro, depois AwesomeAPI; erro claro se ambas falharem.
export async function buscarCotacao(moeda) {
  const moedaLimpa = String(moeda || "")
    .trim()
    .toUpperCase();
  if (!/^[A-Z]{3}$/.test(moedaLimpa)) {
    throw new Error("Informe uma moeda v�lida com 3 letras (ex.: USD, EUR).");
  }
  if (moedaLimpa === "BRL") {
    return { moeda: "BRL", valor: 1, data: null, fonte: "paridade pr�pria" };
  }

  let erroBrasilAPI = null;
  let erroAwesomeAPI = null;

  try {
    return await buscarBrasilAPI(moedaLimpa);
  } catch (erro) {
    erroBrasilAPI = erro.message;
  }

  try {
    return await buscarAwesomeAPI(moedaLimpa);
  } catch (erro) {
    erroAwesomeAPI = erro.message;
  }

  throw new Error(
    `N�o foi poss�vel obter a cota��o de ${moedaLimpa}: BrasilAPI (${erroBrasilAPI}) e AwesomeAPI (${erroAwesomeAPI}). Verifique sua conex�o e tente novamente.`,
  );
}
