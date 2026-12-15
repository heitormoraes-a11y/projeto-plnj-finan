import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { usarMoeda } from '../utils/formatadores'
import { usarPreferencias } from '../contexto/PreferenciasContexto'
import { requisicao } from '../services/api'
import '../styles/paginas.css'

export default function Produtos() {
  const navigate = useNavigate()
  const { t, preferencias } = usarPreferencias()
  const formatar = usarMoeda()
  const porPagina = 20
  const [busca, setBusca] = useState('')
  const [produtos, setProdutos] = useState([])
  const [carregando, setCarregando] = useState(false)
  const [erro, setErro] = useState('')
  const [pesquisou, setPesquisou] = useState(false)
  const [avisoBusca, setAvisoBusca] = useState('')
  const [origemBusca, setOrigemBusca] = useState('')
  const [fontesBusca, setFontesBusca] = useState([])
  const [consultadoEm, setConsultadoEm] = useState('')
  const [pagina, setPagina] = useState(1)

  async function pesquisar(evento) {
    evento.preventDefault()
    if (busca.trim().length < 2) {
      setErro(t('termoBuscaCurto'))
      return
    }
    setCarregando(true)
    setErro('')
    setAvisoBusca('')
    setOrigemBusca('')
    setFontesBusca([])
    setConsultadoEm('')
    setPagina(1)
    setPesquisou(true)
    try {
      const dados = await requisicao(`/produtos/buscar?q=${encodeURIComponent(busca.trim())}`)
      setProdutos(dados.produtos || [])
      setAvisoBusca(dados.aviso || '')
      setOrigemBusca(dados.origem || '')
      setFontesBusca(dados.fontes || [])
      setConsultadoEm(dados.consultadoEm || '')
    } catch (erroBusca) {
      setProdutos([])
      setErro(erroBusca.message)
    } finally {
      setCarregando(false)
    }
  }

  const paginas = Math.max(1, Math.ceil(produtos.length / porPagina))
  const produtosPagina = produtos.slice((pagina - 1) * porPagina, pagina * porPagina)

  return (
    <div className="produtos-pagina">
      <div className="page-header produtos-cabecalho">
        <h1>{t('pesquisarTitulo')}</h1>
        <p>{t('pesquisarDesc')}</p>
      </div>

      <section className="produtos-pesquisa vidro-superficie" aria-label={t('pesquisarTitulo')}>
        <form className="pesquisa" onSubmit={pesquisar}>
          <label className="sr-only" htmlFor="busca-produtos">{t('pesquisarTitulo')}</label>
          <input
            id="busca-produtos"
            className="campo-input"
            type="search"
            placeholder={t('termoPlaceholder')}
            value={busca}
            onChange={(evento) => setBusca(evento.target.value)}
          />
          <button className="btn btn-primary" type="submit" disabled={carregando}>
            {carregando ? t('pesquisando') : t('pesquisarBtn')}
          </button>
        </form>
      </section>

      {(origemBusca || avisoBusca) && (
        <div className="produto-analisado-info produtos-origem" role="status">
          {origemBusca && <p><strong>{t('fontesConsulta')}:</strong> {origemBusca}</p>}
          {consultadoEm && (
            <p>
              {t('consultadoEm')}: {new Date(consultadoEm).toLocaleString(preferencias.idioma)}.
              {' '}{avisoBusca}
            </p>
          )}
          {fontesBusca.length > 0 && (
            <ul className="produtos-fontes">
              {fontesBusca.map((fonte) => {
                const estado = fonte.estado === 'ok'
                  ? `${fonte.quantidade} ${t('fonteDisponivel')}`
                  : fonte.estado === 'sem_resultados'
                    ? t('fonteSemResultados')
                    : fonte.estado === 'demonstracao'
                      ? t('fonteDemonstrativa')
                      : fonte.estado === 'nao_configurada'
                        ? t('fonteNaoConfigurada')
                        : t('fonteIndisponivel')
                return <li key={fonte.nome}>{fonte.nome}: {estado}</li>
              })}
            </ul>
          )}
        </div>
      )}

      {erro && <div className="card vidro-superficie produtos-estado" role="alert"><p>{erro}</p></div>}
      {carregando && <div className="card vidro-superficie produtos-estado" role="status"><p>{t('buscar')}</p></div>}
      {!carregando && pesquisou && produtos.length === 0 && !erro && (
        <div className="card vidro-superficie produtos-estado"><p>{t('nenhumProduto')}</p></div>
      )}

      <div className="grade-produtos produtos-grade" aria-live="polite">
        {produtosPagina.map((produto) => (
          <article className="cartao-produto produto-vidro" key={produto.idExterno}>
            <div className="cartao-produto-imagem">
              {produto.imagem && produto.url ? (
                <a href={produto.url} target="_blank" rel="noreferrer" aria-label={`${t('irAoProduto')}: ${produto.nome}`}>
                  <img src={produto.imagem} alt={produto.nome} loading="lazy" referrerPolicy="no-referrer" />
                </a>
              ) : produto.imagem ? (
                <img src={produto.imagem} alt={produto.nome} loading="lazy" referrerPolicy="no-referrer" />
              ) : <span>{t('imagemIndisponivel')}</span>}
              <span className="cartao-produto-categoria">{produto.categoria || t('produto')}</span>
            </div>
            <div className="cartao-produto-conteudo">
              <h3>{produto.nome}</h3>
              <span className="cartao-produto-loja">{produto.loja || produto.origem}</span>
              <strong className="cartao-produto-preco">
                {produto.preco == null ? t('precoIndisponivel') : formatar(produto.preco, produto.moeda)}
              </strong>
              {produto.precoOriginal != null && produto.moedaOriginal && produto.moedaOriginal !== produto.moeda && (
                <span className="cartao-produto-loja">
                  {t('precoOriginal')}: {formatar(produto.precoOriginal, produto.moedaOriginal)}
                  {produto.cotacao?.data ? ` · ${t('cotacaoDe')} ${produto.cotacao.data}` : ''}
                </span>
              )}
              {produto.disponibilidade && (
                <span className="produto-disponibilidade">{t('disponibilidade')}: {produto.disponibilidade}</span>
              )}
              {produto.conversaoIndisponivel && (
                <span className="produto-aviso" role="status">{t('cambioSemConversao')}</span>
              )}
              <div className="cartao-produto-rodape">
                <button
                  type="button"
                  className="btn btn-primary btn-pequeno"
                  onClick={() => navigate('/analise', { state: { produto: { ...produto, idBanco: produto.idExterno } } })}
                >
                  {t('analisar')}
                </button>
                {produto.url && (
                  <a className="btn btn-outline btn-pequeno" href={produto.url} target="_blank" rel="noreferrer">{t('irAoProduto')}</a>
                )}
              </div>
            </div>
          </article>
        ))}
      </div>
      {paginas > 1 && (
        <nav className="produtos-paginacao" aria-label={t('pesquisarTitulo')}>
          <button type="button" className="btn btn-outline btn-pequeno" onClick={() => setPagina((atual) => atual - 1)} disabled={pagina === 1}>
            {t('anterior')}
          </button>
          <span>{t('pagina')} {pagina} / {paginas}</span>
          <button type="button" className="btn btn-outline btn-pequeno" onClick={() => setPagina((atual) => atual + 1)} disabled={pagina === paginas}>
            {t('proxima')}
          </button>
        </nav>
      )}
    </div>
  )
}
