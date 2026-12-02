import { useEffect, useState } from 'react'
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
  // Os campos ficam como texto enquanto a pessoa digita (senão apagar o campo viraria 0)
  const [valores, setValores] = useState({ rendaMensal: '', dinheiroGuardado: '', gastosMensais: '', economiaPretendida: '' })
  const [erro, setErro] = useState('')
  const [carregando, setCarregando] = useState(false)
  const [carregandoDados, setCarregandoDados] = useState(true)

  // Carrega os valores já salvos para o usuário não digitar tudo de novo
  useEffect(() => {
    requisicao('/financeiro')
      .then((dados) => {
        setValores({
          rendaMensal: String(dados.renda_mensal ?? ''),
          gastosMensais: String(dados.gastos_mensais ?? ''),
          dinheiroGuardado: String(dados.dinheiro_guardado ?? ''),
          economiaPretendida: String(dados.economia_pretendida ?? ''),
        })
      })
      .catch(() => setErro('Não foi possível carregar seus dados. Confira se a API está rodando.'))
      .finally(() => setCarregandoDados(false))
  }, [])

  function atualizarCampo(evento) {
    const { name, value } = evento.target
    setValores({ ...valores, [name]: value })
  }

  async function enviarFormulario(evento) {
    evento.preventDefault()
    setErro('')
    setCarregando(true)
    try {
      // Converte para número na hora de enviar (campo vazio = 0)
      const valoresNumericos = {
        rendaMensal: Number(valores.rendaMensal) || 0,
        gastosMensais: Number(valores.gastosMensais) || 0,
        dinheiroGuardado: Number(valores.dinheiroGuardado) || 0,
        economiaPretendida: Number(valores.economiaPretendida) || 0,
      }
      await requisicao('/financeiro', { method: 'PUT', body: JSON.stringify(valoresNumericos) })
      navigate('/dashboard')
    } catch (erroSalvar) {
      setErro(erroSalvar.message)
    } finally {
      setCarregando(false)
    }
  }

  const sobraMensal =
    (Number(valores.rendaMensal) || 0) -
    (Number(valores.gastosMensais) || 0) -
    (Number(valores.economiaPretendida) || 0)

  return (
    <div className="pagina-estreita">
      <div className="page-header">
        <h1>Configuração financeira</h1>
        <p>Informe seus números para que as recomendações fiquem mais precisas.</p>
      </div>

      {carregandoDados && <div className="card estado-vazio"><p>Carregando seus dados...</p></div>}

      <form className="card" onSubmit={enviarFormulario} style={carregandoDados ? { visibility: 'hidden' } : undefined}>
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
