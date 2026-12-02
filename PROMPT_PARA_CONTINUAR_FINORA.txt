import '../styles/components.css'

/**
 * Barra de progresso horizontal simples.
 *
 * Props:
 * - rotulo: texto acima da barra
 * - valor: percentual preenchido (0 a 100)
 * - cor: classe de cor ('primaria', 'sucesso', 'alerta', 'perigo')
 */
export default function BarraProgresso({ rotulo, valor, cor = 'primaria' }) {
  const percentual = Math.min(Math.max(valor, 0), 100)

  return (
    <div className="barra">
      <div className="barra-topo">
        <span>{rotulo}</span>
        <span>{Math.round(percentual)}%</span>
      </div>
      <div className="barra-trilha">
        <div className={`barra-preenchimento ${cor}`} style={{ width: `${percentual}%` }} />
      </div>
    </div>
  )
}
