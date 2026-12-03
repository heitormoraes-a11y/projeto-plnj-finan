import '../styles/components.css'

/**
 * Cartão que mostra um valor financeiro resumido.
 *
 * Props:
 * - titulo: nome do indicador (ex: "Renda mensal")
 * - valor: texto pronto (normalmente formatado com usarMoeda)
 * - descricao: texto de apoio abaixo do valor
 * - destaque: quando true, usa o destaque da marca (usado no saldo)
 */
export default function CartaoResumo({ titulo, valor, descricao, destaque = false }) {
  return (
    <div className={destaque ? 'cartao-resumo destaque' : 'cartao-resumo'}>
      <span className="cartao-resumo-titulo">{titulo}</span>
      <strong className="cartao-resumo-valor">{valor}</strong>
      {descricao && <span className="cartao-resumo-descricao">{descricao}</span>}
    </div>
  )
}
