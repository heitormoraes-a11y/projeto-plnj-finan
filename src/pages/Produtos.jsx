import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { usarMoeda } from '../utils/formatadores'
import { usarPreferencias } from '../contexto/PreferenciasContexto'
import { requisicao } from '../services/api'
import '../styles/paginas.css'

export default function Produtos() {
  const navigate = useNavigate()
  const { t } = usarPreferencias()
  const formatar = usarMoeda()
  const [busca, setBusca] = useState('')
  const [produtos, setProdutos] = useState([])
  const [carregando, setCarregando] = useState(false)
  const [erro, setErro] = useState('')
  const [pesquisou, setPesquisou] = useState(false)
  const [avisoBusca, setAvisoBusca] = useState('')
  const [origemBusca, setOrigemBusca] = useState('')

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
    setPesquisou(true)
    try {
      const dados = await requisicao(`/produtos/buscar?q=${encodeURIComponent(busca.trim())}`)
      setProdutos(dados.produtos || [])
      setAvisoBusca(dados.aviso || '')
      setOrigemBusca(dados.origem || '')
    } catch (erroBusca) {
      setProdutos([])
      setErro(erroBusca.message)
    } finally {
      setCarregando(false)
    }
  }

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
        <p className="produto-analisado-info produtos-origem" role="status">
          {origemBusca}{avisoBusca ? ` — ${avisoBusca}` : ''}
        </p>
      )}

      {erro && <div className="card vidro-superficie produtos-estado" role="alert"><p>{erro}</p></div>}
      {carregando && <div className="card vidro-superficie produtos-estado" role="status"><p>{t('buscar')}</p></div>}
      {!carregando && pesquisou && produtos.length === 0 && !erro && (
        <div className="card vidro-superficie produtos-estado"><p>{t('nenhumProduto')}</p></div>
      )}

      <div className="grade-produtos produtos-grade" aria-live="polite">
        {produtos.map((produto) => (
          <article className="cartao-produto produto-vidro" key={produto.idExterno}>
            <div className="cartao-produto-imagem">
              {produto.imagem ? <img src={produto.imagem} alt={produto.nome} /> : <span>{t('imagemIndisponivel')}</span>}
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
    </div>
  )
}
