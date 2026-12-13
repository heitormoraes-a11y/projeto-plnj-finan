import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import CampoFormulario from '../components/CampoFormulario'
import { requisicao } from '../services/api'
import { usarMoeda } from '../utils/formatadores'
import { usarPreferencias } from '../contexto/PreferenciasContexto'
import '../styles/paginas.css'

// Etiqueta da classificação devolvida pela análise
function EtiquetaClassificacao({ classificacao }) {
  const map = {
    tranquila: { classe: 'tranquila', texto: 'Compra tranquila' },
    apertada: { classe: 'apertada', texto: 'Compra apertada' },
    'nao-recomendada': { classe: 'nao-recomendada', texto: 'Compra não recomendada' },
  }
  const item = map[classificacao] || map['nao-recomendada']
  return (
    <span className={`etiqueta ${item.classe}`}>
      <span className="etiqueta-ponto" />
      {item.texto}
    </span>
  )
}

/**
 * Análise de compra usando os dados financeiros reais.
 * Mostra o que falta para pagar à vista, quantos meses de sobra,
 * e um botão para abrir o produto na loja (quando veio da pesquisa).
 */
export default function AnaliseCompra() {
  const local = useLocation()
  const produto = local.state?.produto
  const produtoSemConversao = Boolean(produto?.conversaoIndisponivel)
  const { t, preferencias } = usarPreferencias()
  const formatar = usarMoeda()

  const [financeiro, setFinanceiro] = useState(null)
  const [preco, setPreco] = useState(produtoSemConversao ? '' : produto?.preco ?? '')
  const [parcelas, setParcelas] = useState(12)
  const [taxaMensalPercentual, setTaxaMensalPercentual] = useState('')
  const [resultado, setResultado] = useState(null)
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [feriados, setFeriados] = useState([])
  const [erroFeriados, setErroFeriados] = useState('')

  useEffect(() => {
    requisicao('/financeiro')
      .then(setFinanceiro)
      .catch((erroApi) => setErro(erroApi.message))
    // Feriados ajudam a planejar a compra por período (ex.: receber 13º antes)
    requisicao('/indicadores/feriados/proximos?quantidade=3')
      .then(setFeriados)
      .catch((erroApi) => setErroFeriados(erroApi.message))
  }, [])

  async function analisar(evento) {
    evento.preventDefault()
    setErro('')
    if (!financeiro) {
      setErro(t('cadastreFinancasAntes'))
      return
    }
    setEnviando(true)
    try {
      const resposta = await requisicao('/analises', {
        method: 'POST',
        body: JSON.stringify({
          preco: Number(preco),
          parcelas,
          taxaMensalPercentual: Number(taxaMensalPercentual) || 0,
          produto: produtoSemConversao ? null : produto,
        }),
      })
      setResultado(resposta)
    } catch (erroAnalise) {
      setErro(erroAnalise.message)
    } finally {
      setEnviando(false)
    }
  }

  const valorParcela = resultado?.numeros?.valorParcela
    ?? (parcelas > 0 ? Number(preco) / parcelas : 0)

  return (
    <div className="pagina-estreita analise-pagina">
      <div className="page-header analise-cabecalho">
        <h1>{t('analiseTitulo')}</h1>
        <p>{t('analiseDesc')}</p>
      </div>

      {/* Produto vindo da pesquisa */}
      {produto && (
        <section className="card vidro-card produto-analisado">
          {produto.imagem && <img src={produto.imagem} alt={produto.nome} />}
          <div>
            <span className="produto-analisado-loja">
              {produto.loja || produto.origem || t('produtoEncontrado')}
            </span>
            <h2>{produto.nome}</h2>
            <strong className="produto-analisado-preco">
              {produto.preco == null
                ? t('precoIndisponivel')
                : formatar(produto.preco, produto.moeda)}
            </strong>
            {produto.precoOriginal != null && produto.moedaOriginal && produto.moedaOriginal !== produto.moeda && (
              <p className="texto-suave">
                {t('precoOriginal')}: {formatar(produto.precoOriginal, produto.moedaOriginal)}
                {produto.cotacao?.fonte ? ` · câmbio ${produto.cotacao.fonte}` : ''}
                {produto.cotacao?.data ? ` (${produto.cotacao.data})` : ''}
              </p>
            )}
            {produtoSemConversao && (
              <p role="status" className="texto-suave">
                {t('conversaoProdutoIndisponivel')}
              </p>
            )}
            {produto.url && (
              <a className="btn btn-outline btn-pequeno" href={produto.url} target="_blank" rel="noreferrer">
                {t('irParaLoja')}
              </a>
            )}
          </div>
        </section>
      )}

      {!produto && (
        <div className="card estado-vazio vidro-card analise-vazio">
          <p>{t('escolhaProduto')}</p>
          <Link to="/produtos" className="btn btn-outline">{t('irParaProdutos')}</Link>
        </div>
      )}

      <form className="card vidro-card analise-formulario" onSubmit={analisar}>
        <div className="card-titulo analise-secao-titulo">
          <div>
            <span className="analise-etiqueta-secao">{t('simulacao')}</span>
            <h2>{t('calcular')}</h2>
          </div>
        </div>

        <CampoFormulario
          label={produtoSemConversao ? t('precoEmReais') : produto ? t('precoConsiderado') : t('precoProduto')}
          tipo="number"
          name="preco"
          value={preco}
          onChange={(evento) => setPreco(evento.target.value)}
          min="0"
          step="any"
        />

        <div className="analise-campo-grupo">
          <span className="analise-rotulo-grupo">{t('formaPagamento')}</span>
          <div className="seletor-parcelas">
            {[1, 2, 3, 6, 10, 12, 24].map((opcao) => (
              <button
                type="button"
                key={opcao}
                className={opcao === parcelas ? 'filtro ativo' : 'filtro'}
                onClick={() => {
                  setParcelas(opcao)
                  setResultado(null)
                }}
              >
                {opcao === 1 ? t('avista') : `${opcao}x`}
              </button>
            ))}
          </div>
        </div>
        {parcelas > 1 && (
          <>
            <CampoFormulario
              label={t('jurosLoja')}
              tipo="number"
              name="taxaMensalPercentual"
              value={taxaMensalPercentual}
              onChange={(evento) => {
                setTaxaMensalPercentual(evento.target.value)
                setResultado(null)
              }}
              min="0"
              max="100"
              step="0.01"
            />
            <p className="texto-suave">
              {t('jurosOpcional')}
            </p>
          </>
        )}
        {parcelas > 1 && !taxaMensalPercentual && (
          <p className="texto-suave">
            {t('jurosNaoInformados')}
          </p>
        )}

        {erro && <p role="alert">{erro}</p>}

        <button type="submit" className="btn btn-primary analise-submit" disabled={enviando}>
          {enviando ? t('analisando') : t('analisarCompra')}
        </button>
      </form>

      {/* Resultado com números concretos */}
      {resultado && (
        <section className="card vidro-card analise-resultado" aria-live="polite">
          <div className="card-titulo analise-secao-titulo">
            <div>
              <span className="analise-etiqueta-secao">{t('resultado')}</span>
              <h2>{t('resultado')}</h2>
            </div>
          </div>

          <div className="resultado-destaque">
            <EtiquetaClassificacao classificacao={resultado.classificacao} />
            <p>{resultado.analise?.resultado}</p>
          </div>

          <div className="analise-resumo-valores">
            <div className="analise-valor-card">
              <span>{t('sobraMensal')}</span>
              <strong>{formatar(resultado.numeros.sobraMensalDepoisDaCompra)}</strong>
            </div>
            <div className="analise-valor-card">
              <span>{t('saldoAntesDaCompra')}</span>
              <strong>{formatar(resultado.numeros.disponivelDepoisDaMeta)}</strong>
            </div>
          </div>

          {parcelas > 1 && (
            <div className="analise-comparacao">
              <h3>{t('comparacaoPagamento')}</h3>
              <div className="analise-comparacao-grade">
                <article className="analise-opcao-pagamento">
                  <span className="analise-rotulo-grupo">{t('avista')}</span>
                  <strong>{formatar(resultado.numeros.precoVista)}</strong>
                  <span>{t('pagamentoUnico')}</span>
                  {resultado.numeros.opcaoMenorCusto === 'avista' && (
                    <small>{t('menorCusto')}</small>
                  )}
                  {resultado.numeros.opcaoMenorImpactoMensal === 'avista' && (
                    <small>{t('menorImpacto')}</small>
                  )}
                </article>
                <article className="analise-opcao-pagamento">
                  <span className="analise-rotulo-grupo">{t('parceladoEm')} {parcelas}x</span>
                  <strong>{formatar(resultado.numeros.totalParcelado)}</strong>
                  <span>{formatar(valorParcela)} {t('porMes')}</span>
                  {resultado.numeros.opcaoMenorCusto === 'parcelado' && (
                    <small>{t('menorCusto')}</small>
                  )}
                  {resultado.numeros.opcaoMenorImpactoMensal === 'parcelado' && (
                    <small>{t('menorImpacto')}</small>
                  )}
                  {resultado.numeros.opcaoMenorCusto === 'empate' && (
                    <small>{t('empateCusto')}</small>
                  )}
                </article>
              </div>
            </div>
          )}

          <ul className="resultado-lista">
            <li>
              <span>{t('reservaAposPagamento')}</span>
              <strong>{formatar(resultado.numeros.reservaDepoisDaCompra)}</strong>
            </li>
            {resultado.numeros.valorRetiradoDaReserva > 0 && (
              <li>
                <span>{t('valorRetiradoReserva')}</span>
                <strong>{formatar(resultado.numeros.valorRetiradoDaReserva)}</strong>
              </li>
            )}
            <li>
              <span>{t('dinheiroGuardado')}</span>
              <strong>{formatar(resultado.numeros.dinheiroGuardado)}</strong>
            </li>
            {resultado.numeros.faltaReserva > 0 && (
              <li>
                <span>{t('faltaReserva')}</span>
                <strong>{formatar(resultado.numeros.faltaReserva)}</strong>
              </li>
            )}
            {resultado.numeros.mesesComSobra > 0 && (
              <li>
                <span>{t('mesesSobra')}</span>
                <strong>{resultado.numeros.mesesComSobra} {resultado.numeros.mesesComSobra === 1 ? t('mes') : t('meses')}</strong>
              </li>
            )}
            {parcelas > 1 && (
              <>
                <li>
                  <span>{t('menorCusto')}</span>
                  <strong>
                    {resultado.numeros.opcaoMenorCusto === 'empate'
                      ? t('empateCusto')
                      : resultado.numeros.opcaoMenorCusto === 'avista' ? t('avista') : t('parceladoEm')}
                  </strong>
                </li>
                {resultado.numeros.custoExtra > 0 && (
                  <li>
                    <span>{t('diferencaVista')}</span>
                    <strong>{formatar(resultado.numeros.custoExtra)}</strong>
                  </li>
                )}
                {parcelas > 1 && resultado.numeros.taxaMensalPercentual === 0 && (
                  <li className="analise-nota-juros">
                    {t('confirmarJurosLoja')}
                  </li>
                )}
              </>
            )}
          </ul>

          {resultado.explicacao?.explicacao && (
            <p className="produto-analisado-info">{resultado.explicacao.explicacao}</p>
          )}

          {/* Botão para o produto na loja real */}
          {produto?.url && (
            <a
              href={produto.url}
              target="_blank"
              rel="noreferrer"
              className="btn btn-primary btn-full analise-link-loja"
            >
              {t('verNaLoja')} {produto.loja || '—'} →
            </a>
          )}
        </section>
      )}

      {/* Planejamento por período: próximos feriados nacionais (via backend) */}
      <section className="card vidro-card analise-feriados">
        <div className="card-titulo analise-secao-titulo">
          <h2>{t('proximosFeriados')}</h2>
        </div>
        {erroFeriados ? (
          <p className="texto-suave">{t('semFeriados')}</p>
        ) : feriados.length === 0 ? (
          <p className="texto-suave">{t('carregando')}</p>
        ) : (
          <ul className="resultado-lista">
            {feriados.map((feriado) => (
              <li key={feriado.data}>
                <span>
                  {new Date(`${feriado.data}T12:00:00`).toLocaleDateString(preferencias.idioma)} — {feriado.nome}
                </span>
                <strong>{feriado.diaSemana}</strong>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
