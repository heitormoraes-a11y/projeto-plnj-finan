import { Link } from 'react-router-dom'
import { pegarToken } from '../utils/autenticacao'
import { usarPreferencias } from '../contexto/PreferenciasContexto'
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
    texto: 'Pesquise produtos e confira a origem dos dados e o impacto no seu orçamento.',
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
  const { t } = usarPreferencias()

  return (
    <div className="home">
      {/* Cabeçalho com navegação pública */}
      <header className="home-topo">
        <div className="container home-topo-conteudo">
          <div className="home-topo-acoes">
            {logado ? (
              <Link to="/dashboard" className="btn btn-primary">{t('irPainel')}</Link>
            ) : (
              <>
                <Link to="/entrar" className="btn btn-outline">{t('entrar')}</Link>
                <Link to="/cadastro" className="btn btn-primary">{t('criarConta')}</Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Apresentação principal */}
      <section className="container home-hero">
        <div className="home-hero-texto">
          <span className="selo">{t('homeSelo')}</span>
          <h1>
            {t('homeTitulo1')} <span>{t('homeTitulo2')}</span>
          </h1>
          <p>
            {t('homeTexto')}
          </p>

          <div className="home-hero-botoes">
            <Link to={logado ? '/dashboard' : '/cadastro'} className="btn btn-primary">
              {logado ? t('irPainel') : t('comecar')}
            </Link>
            {!logado && (
              <Link to="/entrar" className="btn btn-outline">
                {t('tenhoConta')}
              </Link>
            )}
          </div>

          {/* Cartão de prévia do painel (apenas visual) */}
          <div className="hero-preview">
            <div className="hero-preview-topo">
              <span className="hero-preview-ponto" />
              Painel Planpay
            </div>
            <div className="hero-preview-valores">
              <div className="hero-preview-item">
                <span className="hero-preview-rotulo">Saldo livre</span>
                <strong className="hero-preview-valor indisponivel">—</strong>
              </div>
              <div className="hero-preview-item">
                <span className="hero-preview-rotulo">Metas</span>
                <strong className="hero-preview-valor indisponivel">—</strong>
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
          <span>
            © {new Date().getFullYear()} Planpay · Projeto acadêmico mantido por Heitor Moraes ·{' '}
            <a href="mailto:contato@planpay.app">contato@planpay.app</a>
          </span>
          <nav className="home-rodape-links" aria-label="Links legais">
            <Link to="/politica-privacidade">Política de Privacidade</Link>
            <Link to="/termos-de-servico">Termos de Serviço</Link>
          </nav>
          <span className="home-rodape-aviso">
            O Planpay não é consultoria financeira profissional. A análise de compra é uma
            estimativa baseada nos números que você informa.
          </span>
        </div>
      </footer>
    </div>
  )
}
