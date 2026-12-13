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
      setErro('Cadastre seus dados financeiros antes de analisar. Vá em Configuração.')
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
    <div className="pagina-estreita">
      <div className="page-header">
        <h1>{t('analiseTitulo')}</h1>
        <p>{t('analiseDesc')}</p>
      </div>

      {/* Produto vindo da pesquisa */}
      {produto && (
        <section className="card produto-analisado">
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
                Fonte: {formatar(produto.precoOriginal, produto.moedaOriginal)}
                {produto.cotacao?.fonte ? ` · câmbio ${produto.cotacao.fonte}` : ''}
                {produto.cotacao?.data ? ` (${produto.cotacao.data})` : ''}
              </p>
            )}
            {produtoSemConversao && (
              <p role="status" className="texto-suave">
                Não foi possível converter para reais. Informe manualmente um preço em BRL para analisar; o produto não será salvo como se o valor original fosse em reais.
              </p>
            )}
            {produto.url && (
              <a className="btn btn-outline btn-pequeno" href={produto.url} target="_blank" rel="noreferrer" style={{ marginTop: 8, display: 'inline-block' }}>
                Ir para a loja
              </a>
            )}
          </div>
        </section>
      )}

      {!produto && (
        <div className="card estado-vazio" style={{ marginBottom: 18 }}>
          <p>{t('escolhaProduto')}</p>
          <Link to="/produtos" className="btn btn-outline">{t('irParaProdutos')}</Link>
        </div>
      )}

      <form className="card" onSubmit={analisar}>
        <div className="card-titulo">
          <h2>Calcular</h2>
        </div>

        <CampoFormulario
          label={produtoSemConversao ? 'Informe o preço em reais (BRL)' : produto ? t('precoConsiderado') : t('precoProduto')}
          tipo="number"
          name="preco"
          value={preco}
          onChange={(evento) => setPreco(evento.target.value)}
          min="0"
          step="any"
        />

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
        {parcelas > 1 && (
          <>
            <CampoFormulario
              label="Juros mensais informados pela loja (%)"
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
              Deixe em branco se a loja não informar uma taxa. Não estimamos juros por conta própria.
            </p>
          </>
        )}
        {parcelas > 1 && !taxaMensalPercentual && (
          <p className="texto-suave">
            Simulação sem juros porque nenhuma taxa foi informada. Se a loja informar juros ou total diferente, atualize o valor ou a taxa antes de comparar.
          </p>
        )}

        {erro && <p role="alert">{erro}</p>}

        <button type="submit" className="btn btn-primary" disabled={enviando}>
          {enviando ? t('analisando') : t('analisarCompra')}
        </button>
      </form>

      {/* Resultado com números concretos */}
      {resultado && (
        <section className="card">
          <div className="card-titulo">
            <h2>{t('resultado')}</h2>
          </div>

          <div className="resultado-destaque">
            <EtiquetaClassificacao classificacao={resultado.classificacao} />
            <p>{resultado.analise?.resultado}</p>
          </div>

          <ul className="resultado-lista">
            <li>
              <span>{t('sobraMensal')}</span>
              <strong>{formatar(resultado.numeros.sobraMensalDepoisDaCompra)}</strong>
            </li>
            <li>
              <span>{t('saldoAntesDaCompra')}</span>
              <strong>{formatar(resultado.numeros.disponivelDepoisDaMeta)}</strong>
            </li>
            <li>
              <span>Reserva após o pagamento considerado</span>
              <strong>{formatar(resultado.numeros.reservaDepoisDaCompra)}</strong>
            </li>
            {resultado.numeros.valorRetiradoDaReserva > 0 && (
              <li>
                <span>Valor retirado da reserva</span>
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
                  <span>{t('parceladoEm')} {parcelas}x</span>
                  <strong>{formatar(valorParcela)} {t('porMes')}</strong>
                </li>
                {resultado.numeros.totalParcelado != null && (
                  <li>
                    <span>Total parcelado</span>
                    <strong>{formatar(resultado.numeros.totalParcelado)}</strong>
                  </li>
                )}
                <li>
                  <span>Menor custo total</span>
                  <strong>
                    {resultado.numeros.opcaoMenorCusto === 'empate'
                      ? 'Empate no cenário sem juros informados'
                      : resultado.numeros.opcaoMenorCusto === 'avista' ? 'À vista' : 'Parcelado'}
                  </strong>
                </li>
                <li>
                  <span>Menor impacto mensal</span>
                  <strong>{resultado.numeros.opcaoMenorImpactoMensal === 'avista' ? 'À vista' : 'Parcelado'}</strong>
                </li>
                {resultado.numeros.custoExtra > 0 && (
                  <li>
                    <span>Diferença para pagamento à vista</span>
                    <strong>{formatar(resultado.numeros.custoExtra)}</strong>
                  </li>
                )}
                {parcelas > 1 && resultado.numeros.taxaMensalPercentual === 0 && (
                  <p className="texto-suave">
                    Simulação sem juros porque nenhuma taxa foi informada. Confirme o total e as condições reais com a loja.
                  </p>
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
              className="btn btn-primary btn-full"
              style={{ marginTop: 16 }}
            >
              {t('verNaLoja')} {produto.loja || '—'} →
            </a>
          )}
        </section>
      )}

      {/* Planejamento por período: próximos feriados nacionais (via backend) */}
      <section className="card">
        <div className="card-titulo">
          <h2>{t('proximosFeriados')}</h2>
        </div>
        {erroFeriados ? (
          <p className="texto-suave">{t('semFeriados')} {erroFeriados}</p>
        ) : feriados.length === 0 ? (
          <p className="texto-suave">Carregando...</p>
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
