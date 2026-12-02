import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import CartaoResumo from '../components/CartaoResumo'
import BarraProgresso from '../components/BarraProgresso'
import CampoFormulario from '../components/CampoFormulario'
import { pegarUsuario } from '../utils/autenticacao'
import { requisicao } from '../services/api'
import { formatarMoeda } from '../utils/formatadores'
import '../styles/paginas.css'

/**
 * Painel principal: carrega dados financeiros e metas do usuário logado.
 */
export default function Dashboard() {
  const usuario = pegarUsuario()
  const [financeiro, setFinanceiro] = useState(null)
  const [metas, setMetas] = useState([])
  const [erro, setErro] = useState('')

  useEffect(() => {
    Promise.all([requisicao('/financeiro'), requisicao('/financeiro/metas')])
      .then(([dadosFinanceiros, listaMetas]) => {
        setFinanceiro(dadosFinanceiros)
        setMetas(Array.isArray(listaMetas) ? listaMetas : [])
      })
      .catch((erroApi) => setErro(erroApi.message))
  }, [])

  if (erro) {
    return (
      <div className="card estado-vazio">
        <p>{erro}</p>
        <Link to="/configuracao" className="btn btn-outline">
          Abrir configuração financeira
        </Link>
      </div>
    )
  }

  if (!financeiro) {
    return (
      <div className="card estado-vazio">
        <p>Carregando...</p>
      </div>
    )
  }

  const rendaMensal = Number(financeiro.renda_mensal) || 0
  const gastosMensais = Number(financeiro.gastos_mensais) || 0
  const dinheiroGuardado = Number(financeiro.dinheiro_guardado) || 0
  const economiaPretendida = Number(financeiro.economia_pretendida) || 0

  const saldoLivre = rendaMensal - gastosMensais
  const percentualGastos = rendaMensal > 0 ? (gastosMensais / rendaMensal) * 100 : 0
  const reservaMeses = gastosMensais > 0 ? dinheiroGuardado / gastosMensais : 0
  const semDados = rendaMensal === 0 && gastosMensais === 0 && dinheiroGuardado === 0

  return (
    <div className="dashboard">
      <div className="page-header dashboard-saudacao">
        <div>
          <h1>Olá, {usuario?.nome?.split(' ')[0] || 'usuário'} 👋</h1>
          <p>Aqui está o resumo da sua situação financeira deste mês.</p>
        </div>
        <Link to="/produtos" className="btn btn-primary">
          Pesquisar produtos
        </Link>
      </div>

      {semDados && (
        <div className="card estado-vazio">
          <p>Você ainda não informou seus dados financeiros.</p>
          <Link to="/configuracao" className="btn btn-primary">Configurar agora</Link>
        </div>
      )}

      <section className="grid-indicadores">
        <CartaoResumo titulo="Sobra livre no mês" valor={saldoLivre} descricao="Renda menos gastos" destaque />
        <CartaoResumo titulo="Renda mensal" valor={rendaMensal} descricao="Receita recorrente" />
        <CartaoResumo titulo="Total guardado" valor={dinheiroGuardado} descricao="Reserva atual" />
        <CartaoResumo titulo="Gastos mensais" valor={gastosMensais} descricao="Despesas do mês" />
      </section>

      <div className="dashboard-conteudo">
        <section className="card">
          <div className="card-titulo">
            <h2>Resumo financeiro</h2>
            <Link to="/configuracao">Editar</Link>
          </div>

          <div className="resumo-barras">
            <BarraProgresso
              rotulo="Gastos sobre a renda"
              valor={percentualGastos}
              cor={percentualGastos > 70 ? 'perigo' : 'primaria'}
            />
            <BarraProgresso
              rotulo="Economia pretendida"
              valor={rendaMensal > 0 ? (economiaPretendida / rendaMensal) * 100 : 0}
              cor="sucesso"
            />
          </div>

          <ul className="resumo-lista">
            <li>
              <span>Sobra livre por mês</span>
              <strong>{formatarMoeda(saldoLivre)}</strong>
            </li>
            <li>
              <span>Reserva cobre</span>
              <strong>
                {gastosMensais > 0
                  ? `${reservaMeses.toFixed(1)} meses de gastos`
                  : 'Informe seus gastos para ver'}
              </strong>
            </li>
          </ul>
        </section>

        <SecaoMetas metas={metas} />
      </div>
    </div>
  )
}

/**
 * Lista de metas com formulário para criar nova meta.
 */
function SecaoMetas({ metas }) {
  const [descricao, setDescricao] = useState('')
  const [valorObjetivo, setValorObjetivo] = useState('')
  const [valorAtual, setValorAtual] = useState('')
  const [erro, setErro] = useState('')
  const [salvando, setSalvando] = useState(false)
  const [lista, setLista] = useState(metas)

  useEffect(() => setLista(metas), [metas])

  async function removerMeta(id) {
    try {
      await requisicao(`/financeiro/metas/${id}`, { method: 'DELETE' })
      setLista(lista.filter((meta) => meta.id !== id))
    } catch (erroRemover) {
      setErro(erroRemover.message)
    }
  }

  async function criarMeta(evento) {
    evento.preventDefault()
    setErro('')
    setSalvando(true)
    try {
      const novaMeta = await requisicao('/financeiro/metas', {
        method: 'POST',
        body: JSON.stringify({
          descricao,
          valorObjetivo: Number(valorObjetivo),
          valorAtual: Number(valorAtual) || 0,
        }),
      })
      setLista([novaMeta, ...lista])
      setDescricao('')
      setValorObjetivo('')
      setValorAtual('')
    } catch (erroMeta) {
      setErro(erroMeta.message)
    } finally {
      setSalvando(false)
    }
  }

  return (
    <section className="card">
      <div className="card-titulo">
        <h2>Metas</h2>
        <span>{lista.length > 0 ? `${lista.length} cadastrada(s)` : 'Nenhuma meta ainda'}</span>
      </div>

      {lista.length > 0 && (
        <ul className="resultado-lista">
          {lista.map((meta) => (
            <li key={meta.id}>
              <span>{meta.descricao}</span>
              <strong>
                {formatarMoeda(Number(meta.valor_atual))} de {formatarMoeda(Number(meta.valor_objetivo))}
                <button
                  type="button"
                  className="btn btn-outline btn-pequeno"
                  onClick={() => removerMeta(meta.id)}
                >
                  Remover
                </button>
              </strong>
            </li>
          ))}
        </ul>
      )}

      <form className="form-meta" onSubmit={criarMeta}>
        <CampoFormulario
          label="Descrição da meta"
          name="descricao"
          value={descricao}
          onChange={(evento) => setDescricao(evento.target.value)}
          placeholder="Ex.: Reserva de emergência"
        />
        <div className="form-grade">
          <CampoFormulario
            label="Valor objetivo (R$)"
            tipo="number"
            name="valorObjetivo"
            value={valorObjetivo}
            onChange={(evento) => setValorObjetivo(evento.target.value)}
            min="0"
          />
          <CampoFormulario
            label="Já guardado (R$)"
            tipo="number"
            name="valorAtual"
            value={valorAtual}
            onChange={(evento) => setValorAtual(evento.target.value)}
            min="0"
          />
        </div>
        {erro && <p role="alert">{erro}</p>}
        <button type="submit" className="btn btn-primary" disabled={salvando}>
          {salvando ? 'Salvando...' : 'Criar meta'}
        </button>
      </form>
    </section>
  )
}
