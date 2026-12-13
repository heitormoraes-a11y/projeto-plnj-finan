import { useState } from 'react'
import { Link } from 'react-router-dom'

const CHAVE = 'planpay_aceite_armazenamento'

/**
 * Banner de aviso sobre armazenamento local (LGPD/art. 8º do Marco Civil).
 * O Planpay guarda o token de acesso e as preferências no localStorage;
 * o refresh fica em cookie HttpOnly no backend.
 * Ao recusar, informamos que o login não funcionará sem o armazenamento.
 */
export default function AvisoArmazenamento() {
  const [visivel, setVisivel] = useState(() => {
    try {
      return !localStorage.getItem(CHAVE)
    } catch {
      return false // se o navegador bloquear localStorage, o aviso é desnecessário
    }
  })

  if (!visivel) return null

  function aceitar() {
    try {
      localStorage.setItem(CHAVE, 'aceito')
    } catch { /* ignora */ }
    setVisivel(false)
  }

  function recusar() {
    alert(
      'Sem o armazenamento local, o planpay não consegue manter você conectado. ' +
        'Você pode continuar usando a página inicial, mas o login não funcionará neste dispositivo.',
    )
    setVisivel(false)
  }

  return (
    <div className="aviso-armazenamento" role="dialog" aria-label="Aviso sobre armazenamento local">
      <p>
        Usamos o <strong>armazenamento local do seu navegador</strong> (não cookies de rastreamento)
        para guardar o token de acesso e suas preferências de idioma e moeda; o token de renovação
        fica em cookie HttpOnly. Nenhum dado é
        compartilhado com anunciantes. Detalhes na{' '}
        <Link to="/politica-privacidade">Política de Privacidade</Link>.
      </p>
      <div className="aviso-armazenamento-acoes">
        <button type="button" className="btn btn-primary btn-pequeno" onClick={aceitar}>
          Aceitar
        </button>
        <button type="button" className="btn btn-outline btn-pequeno" onClick={recusar}>
          Recusar
        </button>
      </div>
    </div>
  )
}
