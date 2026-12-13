import { Link } from 'react-router-dom'
import { pegarToken } from '../utils/autenticacao'
import { usarPreferencias } from '../contexto/PreferenciasContexto'
import '../styles/paginas.css'

/**
 * Página inicial (apresentação da plataforma).
 * Se a pessoa já estiver logada, o botão principal leva ao painel.
 */
export default function Home() {
  const logado = Boolean(pegarToken())
  const { t } = usarPreferencias()
  const recursos = [
    { icone: '◔', titulo: t('homeRecursoControleTitulo'), texto: t('homeRecursoControleTexto') },
    { icone: '⌕', titulo: t('homeRecursoPesquisaTitulo'), texto: t('homeRecursoPesquisaTexto') },
    { icone: '✦', titulo: t('homeRecursoAnaliseTitulo'), texto: t('homeRecursoAnaliseTexto') },
  ]

  return (
    <div className="home">
      <header className="home-topo">
        <div className="container home-topo-conteudo">
          <Link to="/" className="home-marca">
            <span className="home-marca-simbolo" aria-hidden="true">P</span>
            <span>PlanPay</span>
          </Link>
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

      <section className="container home-hero">
        <div className="home-hero-copy">
          <div className="home-hero-texto">
            <span className="selo">{t('homeSelo')}</span>
            <h1>
              {t('homeTitulo1')} <span>{t('homeTitulo2')}</span>
            </h1>
            <p>{t('homeTexto')}</p>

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
          </div>
        </div>
        <div className="hero-preview">
          <div className="hero-preview-cabecalho">
            <div>
              <span className="hero-preview-topo">{t('homePreviewEtiqueta')}</span>
              <h2>{t('homePreviewTitulo')}</h2>
            </div>
            <span className="hero-preview-icone" aria-hidden="true">↗</span>
          </div>
          <div className="hero-preview-linhas" aria-hidden="true">
            <span />
            <span />
            <span />
          </div>
          <div className="hero-preview-rodape">
            <span>{t('homePreviewLinha1')}</span>
            <span>{t('homePreviewLinha2')}</span>
          </div>
        </div>
      </section>

      <section className="container home-recursos">
        <div className="home-recursos-cabecalho">
          <span className="home-recursos-sobretitulo">{t('homeRecursosEtiqueta')}</span>
          <h2>{t('homeRecursosTitulo')}</h2>
        </div>
        {recursos.map((recurso) => (
          <article key={recurso.titulo} className="home-recurso">
            <span className="home-recurso-icone">{recurso.icone}</span>
            <div>
              <h3>{recurso.titulo}</h3>
              <p>{recurso.texto}</p>
            </div>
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
