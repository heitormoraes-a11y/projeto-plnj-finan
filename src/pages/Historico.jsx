import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { requisicao } from '../services/api'
import { usarMoeda } from '../utils/formatadores'
import { usarPreferencias } from '../contexto/PreferenciasContexto'
import '../styles/paginas.css'

export default function Historico() {
  const { t, preferencias } = usarPreferencias()
  const formatar = usarMoeda()
  const [analises, setAnalises] = useState([])
  const [erro, setErro] = useState('')
  const [carregando, setCarregando] = useState(true)

  const carregar = useCallback(async () => {
    setErro('')
    setCarregando(true)
    try {
      const dados = await requisicao('/analises')
      setAnalises(Array.isArray(dados) ? dados : [])
    } catch (erroApi) {
      setErro(erroApi.message)
    } finally {
      setCarregando(false)
    }
  }, [])

  useEffect(() => {
    carregar()
  }, [carregar])

  return (
    <div>
      <div className="page-header">
        <h1>Histórico de análises</h1>
        <p>Consulte as análises de compra salvas na sua conta.</p>
      </div>

      {carregando && <div className="card estado-vazio"><p>Carregando histórico...</p></div>}
      {erro && (
        <div className="card estado-vazio">
          <p role="alert">{erro}</p>
          <button type="button" className="btn btn-outline" onClick={carregar}>Tentar novamente</button>
        </div>
      )}
      {!carregando && !erro && analises.length === 0 && (
        <div className="card estado-vazio">
          <p>Você ainda não salvou análises.</p>
          <Link to="/analise" className="btn btn-primary">Analisar uma compra</Link>
        </div>
      )}
      {!carregando && !erro && analises.length > 0 && (
        <section className="card">
          <ul className="resultado-lista">
            {analises.map((analise) => (
              <li key={analise.id}>
                <span>
                  <strong>{analise.produto_nome || 'Compra analisada'}</strong>
                  <br />
                  <span className="texto-suave">
                    {new Date(analise.criado_em).toLocaleString(preferencias.idioma)}
                    {' · '}{analise.resultado}
                  </span>
                </span>
                <strong>{formatar(Number(analise.preco_considerado))}</strong>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
