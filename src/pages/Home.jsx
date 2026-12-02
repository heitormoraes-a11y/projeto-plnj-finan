import { Link } from 'react-router-dom'
import { pegarToken } from '../utils/autenticacao'
import '../styles/paginas.css'

// Destaques apresentados na página inicial
const recursos = [
  {
    icone: '◔',
    titulo: 'Controle completo',
    texto: 'Acompanhe renda, gastos, reserva e metas em um único painel.',
  },
  {
    icone: '⌕',
    titulo: 'Pesquisa de produtos',
    texto: 'Busque produtos reais em catálogo aberto e veja o impacto no seu orçamento.',
  },
  {
    icone: '✦',
    titulo: 'Análise de compra',
    texto: 'Compare o preço do produto com os seus números antes de decidir.',
  },
]

/**
 * Página inicial (apresentação da plataforma).
 * Se a pessoa já estiver logada, o botão principal leva ao painel.
 */
export default function Home() {
  const logado = Boolean(pegarToken())

  return (
    <div className="home">
      {/* Cabeçalho com navegação pública */}
      <header className="home-topo">
        <div className="container home-topo-conteudo">
          <div className="home-topo-acoes">
            {logado ? (
              <Link to="/dashboard" className="btn btn-primary">Ir para o painel</Link>
            ) : (
              <>
                <Link to="/entrar" className="btn btn-outline">Entrar</Link>
                <Link to="/cadastro" className="btn btn-primary">Criar conta</Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Apresentação principal */}
      <section className="container home-hero">
        <div className="home-hero-texto">
          <span className="selo">Controle financeiro pessoal</span>
          <h1>
            Decida suas compras com <span>consciência financeira</span>
          </h1>
          <p>
            O Finora organiza sua vida financeira e mostra, antes de comprar, se aquela
            despesa cabe no seu planejamento — sem planilhas complicadas.
          </p>

          <div className="home-hero-botoes">
            <Link to={logado ? '/dashboard' : '/cadastro'} className="btn btn-primary">
              {logado ? 'Ir para o painel' : 'Começar gratuitamente'}
            </Link>
            {!logado && (
              <Link to="/entrar" className="btn btn-outline">
                Já tenho conta
              </Link>
            )}
          </div>

          {/* Cartão de prévia do painel (apenas visual) */}
          <div className="hero-preview">
            <div className="hero-preview-topo">
              <span className="hero-preview-ponto" />
              Painel Finora
            </div>
            <div className="hero-preview-valores">
              <div>
                <span className="hero-preview-rotulo">Saldo livre</span>
                <strong className="hero-preview-valor">—</strong>
              </div>
              <div>
                <span className="hero-preview-rotulo">Metas</span>
                <strong className="hero-preview-valor">—</strong>
              </div>
            </div>
            <div className="hero-preview-barra">
              <div className="hero-preview-preenchido" />
            </div>
            <p className="hero-preview-nota">
              Os valores aparecem aqui depois que você configura o painel.
            </p>
          </div>
        </div>
      </section>

      {/* Recursos */}
      <section className="container home-recursos">
        {recursos.map((recurso) => (
          <article key={recurso.titulo} className="card home-recurso">
            <span className="home-recurso-icone">{recurso.icone}</span>
            <h3>{recurso.titulo}</h3>
            <p>{recurso.texto}</p>
          </article>
        ))}
      </section>

      <footer className="home-rodape">
        <div className="container">
          <span>© {new Date().getFullYear()} Finora · Projeto acadêmico</span>
        </div>
      </footer>
    </div>
  )
}
