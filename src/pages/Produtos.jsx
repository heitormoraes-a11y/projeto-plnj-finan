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

  async function pesquisar(evento) {
    evento.preventDefault()
    if (busca.trim().length < 2) {
      setErro('Digite pelo menos 2 caracteres.')
      return
    }
    setCarregando(true)
    setErro('')
    setPesquisou(true)
    try {
      const dados = await requisicao(`/produtos/buscar?q=${encodeURIComponent(busca.trim())}`)
      setProdutos(dados.produtos || [])
    } catch (erroBusca) {
      setProdutos([])
      setErro(erroBusca.message)
    } finally {
      setCarregando(false)
    }
  }

  return (
    <div>
      <div className="page-header">
        <h1>{t('pesquisarTitulo')}</h1>
        <p>{t('pesquisarDesc')}</p>
      </div>

      {/* Pesquisa no catálogo */}
      <form className="pesquisa" onSubmit={pesquisar}>
        <input className="campo-input" type="search" placeholder={t('termoPlaceholder')} value={busca} onChange={(evento) => setBusca(evento.target.value)} />
        <button className="btn btn-primary" type="submit" disabled={carregando}>{carregando ? t('pesquisando') : t('pesquisarBtn')}</button>
      </form>

      <p className="produto-analisado-info">
        {t('fonte')}
      </p>

      {erro && <div className="card estado-vazio"><p>{erro}</p></div>}
      {carregando && <div className="card estado-vazio"><p>{t('buscar')}</p></div>}
      {!carregando && pesquisou && produtos.length === 0 && !erro && <div className="card estado-vazio"><p>{t('nenhumProduto')}</p></div>}

      <div className="grade-produtos">
        {produtos.map((produto) => (
          <article className="cartao-produto" key={produto.idExterno}>
            <div className="cartao-produto-imagem">
              {produto.imagem ? <img src={produto.imagem} alt={produto.nome} /> : <span>Imagem não disponível</span>}
              <span className="cartao-produto-categoria">{produto.categoria || 'Produto'}</span>
            </div>
            <div className="cartao-produto-conteudo">
              <h3>{produto.nome}</h3>
              <span className="cartao-produto-loja">{produto.loja}</span>
              <strong className="cartao-produto-preco">
                {produto.preco == null ? t('precoIndisponivel') : formatar(produto.preco, produto.moeda)}
              </strong>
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
