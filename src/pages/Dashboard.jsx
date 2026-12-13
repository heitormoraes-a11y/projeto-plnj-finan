import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import CartaoResumo from '../components/CartaoResumo'
import BarraProgresso from '../components/BarraProgresso'
import CampoFormulario from '../components/CampoFormulario'
import { requisicao } from '../services/api'
import { usarMoeda } from '../utils/formatadores'
import { usarPreferencias } from '../contexto/PreferenciasContexto'
import '../styles/paginas.css'

/**
 * Painel principal: carrega dados financeiros e metas do usuário logado.
 */
export default function Dashboard() {
  const { t } = usarPreferencias()
  const formatar = usarMoeda()
  const [financeiro, setFinanceiro] = useState(null)
  const [metas, setMetas] = useState([])
  const [erro, setErro] = useState('')
  const [indicadores, setIndicadores] = useState(null)
  const [erroIndicadores, setErroIndicadores] = useState('')

  useEffect(() => {
    Promise.all([requisicao('/financeiro'), requisicao('/financeiro/metas')])
      .then(([dadosFinanceiros, listaMetas]) => {
        setFinanceiro(dadosFinanceiros)
        setMetas(Array.isArray(listaMetas) ? listaMetas : [])
      })
      .catch((erroApi) => setErro(erroApi.message))
    // Indicadores (Selic/CDI) via backend; erro não bloqueia o painel
    requisicao('/indicadores')
      .then(setIndicadores)
      .catch((erroApi) => setErroIndicadores(erroApi.message))
  }, [])

  if (erro) {
    return (
      <div className="card estado-vazio">
        <p>{erro}</p>
        <Link to="/configuracao" className="btn btn-outline">
          {t('abrirConfiguracao')}
        </Link>
      </div>
    )
  }

  if (!financeiro) {
    return (
      <div className="card estado-vazio">
        <p>{t('carregando')}</p>
      </div>
    )
  }

  const rendaMensal = Number(financeiro.renda_mensal) || 0
  const gastosMensais = Number(financeiro.gastos_mensais) || 0
  const dinheiroGuardado = Number(financeiro.dinheiro_guardado) || 0
  const economiaPretendida = Number(financeiro.economia_pretendida) || 0

  const saldoLivre = rendaMensal - gastosMensais - economiaPretendida
  const percentualGastos = rendaMensal > 0 ? (gastosMensais / rendaMensal) * 100 : 0
  const reservaMeses = gastosMensais > 0 ? dinheiroGuardado / gastosMensais : 0
  const semDados = rendaMensal === 0 && gastosMensais === 0 && dinheiroGuardado === 0

  return (
    <div className="dashboard">
      <div className="page-header dashboard-saudacao">
        <div>
          <h1>{t('resumoFinanceiro')}</h1>
          <p>{t('resumoMes')}</p>
        </div>
        <Link to="/produtos" className="btn btn-primary">
          {t('pesquisarProdutos')}
        </Link>
      </div>

      {semDados && (
        <div className="card estado-vazio">
          <p>{t('dadosFinanceirosVazios')}</p>
          <Link to="/configuracao" className="btn btn-primary">{t('configurarAgora')}</Link>
        </div>
      )}

      <section className="grid-indicadores dashboard-indicadores">
        <CartaoResumo titulo={t('sobraLivre')} valor={formatar(saldoLivre)} descricao={t('descSobra')} destaque />
        <CartaoResumo titulo={t('rendaMensal')} valor={formatar(rendaMensal)} descricao={t('descRenda')} />
        <CartaoResumo titulo={t('totalGuardado')} valor={formatar(dinheiroGuardado)} descricao={t('descGuardado')} />
        <CartaoResumo titulo={t('gastosMensais')} valor={formatar(gastosMensais)} descricao={t('descGastos')} />
      </section>

      <div className="dashboard-conteudo">
        <section className="card dashboard-resumo">
          <div className="card-titulo">
            <h2>{t('resumoFinanceiro')}</h2>
            <Link to="/configuracao">{t('configuracao')}</Link>
          </div>

          <div className="resumo-barras">
            <BarraProgresso
              rotulo={t('gastosSobreRenda')}
              valor={percentualGastos}
              cor={percentualGastos > 70 ? 'perigo' : 'primaria'}
            />
            <BarraProgresso
              rotulo={t('economiaPretendida')}
              valor={rendaMensal > 0 ? (economiaPretendida / rendaMensal) * 100 : 0}
              cor="sucesso"
            />
          </div>

          <ul className="resumo-lista">
            <li>
              <span>{t('sobraPorMes')}</span>
              <strong>{formatar(saldoLivre)}</strong>
            </li>
            <li>
              <span>{t('reservaCobre')}</span>
              <strong>
                {gastosMensais > 0
                  ? `${reservaMeses.toFixed(1)} ${t('mesesGastos')}`
                  : '—'}
              </strong>
            </li>
          </ul>
        </section>

        <SecaoMetas metas={metas} t={t} formatar={formatar} />
      </div>

      <SecaoIndicadores indicadores={indicadores} erro={erroIndicadores} t={t} />
    </div>
  )
}

/**
 * Cartões com as taxas oficiais atuais (Selic/CDI), via backend.
 */
function SecaoIndicadores({ indicadores, erro, t }) {
  if (!indicadores) {
    return (
      <section className="card dashboard-indicadores-card">
        <div className="card-titulo">
          <h2>{t('indicadoresTitulo')}</h2>
        </div>
        <p className="texto-suave">{erro ? `${t('indicadoresErro')} ${erro}` : t('carregando')}</p>
      </section>
    )
  }
  return (
    <section className="card dashboard-indicadores-card">
      <div className="card-titulo">
        <h2>{t('indicadoresTitulo')}</h2>
        <span>{t('indicadoresDesc')}</span>
      </div>
      <div className="grid-indicadores dashboard-indicadores-mercado">
        <CartaoResumo titulo={t('selic')} valor={`${indicadores.selic}%`} descricao={t('indicadoresDesc')} />
        {indicadores.cdi != null && (
          <CartaoResumo titulo={t('cdi')} valor={`${indicadores.cdi}%`} descricao={t('indicadoresDesc')} />
        )}
        {indicadores.poupanca != null && (
          <CartaoResumo titulo={t('poupanca')} valor={`${indicadores.poupanca}%`} descricao={t('indicadoresDesc')} />
        )}
      </div>
    </section>
  )
}

/**
 * Lista de metas com formulário para criar nova meta.
 */
function SecaoMetas({ metas, t, formatar }) {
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
    <section className="card dashboard-metas">
      <div className="card-titulo">
        <h2>{t('metas')}</h2>
        <span>{lista.length > 0 ? `${lista.length} ${t('metasCadastradas')}` : t('nenhumaMeta')}</span>
      </div>

      {lista.length > 0 && (
        <ul className="resultado-lista">
          {lista.map((meta) => (
            <li key={meta.id}>
              <span>{meta.descricao}</span>
              <strong>
                {formatar(Number(meta.valor_atual))} {t('metaProgressoSeparador')} {formatar(Number(meta.valor_objetivo))}
                <button
                  type="button"
                  className="btn btn-outline btn-pequeno"
                  onClick={() => removerMeta(meta.id)}
                >
                  {t('remover')}
                </button>
              </strong>
            </li>
          ))}
        </ul>
      )}

      <form className="form-meta" onSubmit={criarMeta}>
        <CampoFormulario
          label={t('descMeta')}
          name="descricao"
          value={descricao}
          onChange={(evento) => setDescricao(evento.target.value)}
          placeholder={t('metaPlaceholder')}
        />
        <div className="form-grade">
          <CampoFormulario
            label={t('valorObjetivo')}
            tipo="number"
            name="valorObjetivo"
            value={valorObjetivo}
            onChange={(evento) => setValorObjetivo(evento.target.value)}
            min="0"
            step="any"
          />
          <CampoFormulario
            label={t('jaGuardado')}
            tipo="number"
            name="valorAtual"
            value={valorAtual}
            onChange={(evento) => setValorAtual(evento.target.value)}
            min="0"
            step="any"
          />
        </div>
        {erro && <p role="alert">{erro}</p>}
        <button type="submit" className="btn btn-primary" disabled={salvando}>
          {salvando ? t('salvando') : t('criarMeta')}
        </button>
      </form>
    </section>
  )
}
