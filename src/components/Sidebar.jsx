import { NavLink } from 'react-router-dom'
import { pegarUsuario } from '../utils/autenticacao'
import { usarPreferencias, MOEDAS, IDIOMAS } from '../contexto/PreferenciasContexto'
import '../styles/layout.css'

// Chaves de tradução de cada item do menu
const itensMenu = [
  { para: '/dashboard', icone: '▦', chave: 'dashboard' },
  { para: '/produtos', icone: '⌕', chave: 'produtos' },
  { para: '/analise', icone: '⚖', chave: 'analise' },
  { para: '/historico', icone: '◷', chave: 'historico' },
  { para: '/perfil', icone: '☺', chave: 'perfil' },
  { para: '/configuracao', icone: '⚙', chave: 'configuracao' },
]

/**
 * Menu lateral exibido nas páginas da área logada.
 * Inclui o seletor de idioma e moeda no rodapé.
 */
export default function Sidebar() {
  const usuario = pegarUsuario()
  const { preferencias, atualizar, t, erroPreferencias, erroCambio } = usarPreferencias()

  const iniciais = usuario?.nome
    ? usuario.nome.split(' ').map((parte) => parte[0]).join('').slice(0, 2)
    : ''

  return (
    <aside className="sidebar">
      <nav className="sidebar-nav">
        <span className="sidebar-titulo">{t('menu')}</span>
        {itensMenu.map((item) => (
          <NavLink
            key={item.para}
            to={item.para}
            className={({ isActive }) => (isActive ? 'sidebar-link ativo' : 'sidebar-link')}
          >
            <span className="sidebar-icone">{item.icone}</span>
            {t(item.chave)}
          </NavLink>
        ))}
      </nav>

      {/* Idioma e moeda de exibição */}
      <div className="sidebar-preferencias">
        {(erroPreferencias || erroCambio) && (
          <p className="texto-suave" role="status">{erroPreferencias || 'Cotação de câmbio indisponível; os valores serão exibidos na moeda original.'}</p>
        )}
        <label className="preferencia-seletor">
          <span>{t('idioma')}</span>
          <select
            value={preferencias.idioma}
            onChange={(evento) => atualizar({ idioma: evento.target.value })}
          >
            {IDIOMAS.map((idioma) => (
              <option key={idioma.codigo} value={idioma.codigo}>
                {idioma.rotulo}
              </option>
            ))}
          </select>
        </label>

        <label className="preferencia-seletor">
          <span>{t('moeda')}</span>
          <select
            value={preferencias.moeda}
            onChange={(evento) => atualizar({ moeda: evento.target.value })}
          >
            {MOEDAS.map((moeda) => (
              <option key={moeda.codigo} value={moeda.codigo}>
                {moeda.rotulo}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="sidebar-rodape">
        <div className="perfil-rapido">
          <div className="avatar">{iniciais}</div>
          <div className="perfil-rapido-info">
            <strong>{usuario?.nome || 'Usuário'}</strong>
            <span>{usuario?.email}</span>
          </div>
        </div>
      </div>
    </aside>
  )
}
