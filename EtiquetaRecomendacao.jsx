import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import CampoFormulario from '../components/CampoFormulario'
import { formatarMoeda } from '../utils/formatadores'
import { requisicao } from '../services/api'
import '../styles/paginas.css'

/**
 * Configuração financeira inicial.
 * Os valores são informados pela pessoa e salvos na API.
 */
export default function Configuracao() {
  const navigate = useNavigate()
  const [valores, setValores] = useState({ rendaMensal: 0, dinheiroGuardado: 0, gastosMensais: 0, economiaPretendida: 0 })
  const [erro, setErro] = useState('')
  const [carregando, setCarregando] = useState(false)

  function atualizarCampo(evento) {
    const { name, value } = evento.target
    setValores({ ...valores, [name]: Number(value) })
  }

  async function enviarFormulario(evento) {
    evento.preventDefault()
    setErro('')
    setCarregando(true)
    try {
      await requisicao('/financeiro', { method: 'PUT', body: JSON.stringify(valores) })
      navigate('/dashboard')
    } catch (erroSalvar) {
      setErro(erroSalvar.message)
    } finally {
      setCarregando(false)
    }
  }

  const sobraMensal = valores.rendaMensal - valores.gastosMensais - valores.economiaPretendida

  return (
    <div className="pagina-estreita">
      <div className="page-header">
        <h1>Configuração financeira</h1>
        <p>Informe seus números para que as recomendações fiquem mais precisas.</p>
      </div>

      <form className="card" onSubmit={enviarFormulario}>
        <div className="form-grade">
          <CampoFormulario
            label="Renda mensal (R$)"
            tipo="number"
            name="rendaMensal"
            value={valores.rendaMensal}
            onChange={atualizarCampo}
            min="0"
          />
          <CampoFormulario
            label="Dinheiro guardado (R$)"
            tipo="number"
            name="dinheiroGuardado"
            value={valores.dinheiroGuardado}
            onChange={atualizarCampo}
            min="0"
          />
          <CampoFormulario
            label="Gastos mensais (R$)"
            tipo="number"
            name="gastosMensais"
            value={valores.gastosMensais}
            onChange={atualizarCampo}
            min="0"
          />
          <CampoFormulario
            label="Quanto pretende economizar (R$)"
            tipo="number"
            name="economiaPretendida"
            value={valores.economiaPretendida}
            onChange={atualizarCampo}
            min="0"
          />
          <CampoFormulario
        </div>

        {erro && <p role="alert">{erro}</p>}
        <div className="form-rodape">
          <p className="form-resumo">
            Sobra estimada por mês: <strong>{formatarMoeda(sobraMensal)}</strong>
          </p>
          <div className="form-acoes">
            <Link to="/dashboard" className="btn btn-outline">
              Pular por agora
            </Link>
            <button type="submit" className="btn btn-primary" disabled={carregando}>
              {carregando ? 'Salvando...' : 'Salvar e continuar'}
            </button>
          </div>
        </div>
      </form>
    </div>
  )
}
