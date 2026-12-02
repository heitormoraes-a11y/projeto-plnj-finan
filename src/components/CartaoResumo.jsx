import { formatarMoeda } from '../utils/formatadores'
import '../styles/components.css'

/**
 * Cartão que mostra um valor financeiro resumido.
 *
 * Props:
 * - titulo: nome do indicador (ex: "Renda mensal")
 * - valor: número que será formatado em reais
 * - descricao: texto de apoio abaixo do valor
 * - destaque: quando true, usa o gradiente da marca (usado no saldo)
 */
export default function CartaoResumo({ titulo, valor, descricao, destaque = false }) {
  return (
    <div className={destaque ? 'cartao-resumo destaque' : 'cartao-resumo'}>
      <span className="cartao-resumo-titulo">{titulo}</span>
      <strong className="cartao-resumo-valor">{formatarMoeda(valor)}</strong>
      {descricao && <span className="cartao-resumo-descricao">{descricao}</span>}
    </div>
  )
}
