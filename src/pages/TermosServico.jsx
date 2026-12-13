import { Link } from 'react-router-dom'
import '../styles/paginas.css'

/**
 * Termos de Serviço — regras de uso do Planpay, deixando claro que
 * a ferramenta não é consultoria financeira profissional e que a
 * análise de compra é uma estimativa baseada nos números informados.
 */
export default function TermosServico() {
  return (
    <div className="pagina-legal">
      <p className="pagina-legal-voltar"><Link to="/">← Voltar à página inicial</Link></p>
      <h1>Termos de Serviço</h1>
      <p className="pagina-legal-atualizada">Última atualização: dezembro de 2025</p>

      <section>
        <h2>1. O que é o Planpay</h2>
        <p>
          O Planpay é uma ferramenta gratuita de organização financeira pessoal e análise de
          compras, mantida como projeto de estudo por Heitor Moraes. Ao criar uma conta ou usar
          o site, você concorda com estes termos.
        </p>
        <p>Contato: <a href="mailto:contato@planpay.app">contato@planpay.app</a></p>
      </section>

      <section>
        <h2>2. O Planpay NÃO é consultoria financeira</h2>
        <p>
          <strong>Importante:</strong> o Planpay não é um consultor, planejador ou assessor
          financeiro. Nenhuma informação exibida no site constitui recomendação de investimento,
          de crédito ou de compra. Para decisões financeiras relevantes, procure um profissional
          habilitado.
        </p>
      </section>

      <section>
        <h2>3. A análise de compra é uma estimativa</h2>
        <p>
          A "análise de compra" compara o preço que você informa com a renda, os gastos e a
          reserva que você mesmo cadastrou. O resultado (compra tranquila, apertada ou não
          recomendada) é <strong>apenas uma estimativa aritmética</strong> baseada nos números
          informados por você — não considera outras dívidas, despesas variáveis, juros reais do
          parcelamento, impostos ou sua situação futura.
        </p>
        <p>
          Se os números informados estiverem errados, a análise também estará. Você é
          responsável pela veracidade das informações que cadastra.
        </p>
      </section>

      <section>
        <h2>4. Sobre preços e produtos de terceiros</h2>
        <ul>
          <li>
            Os preços exibidos podem vir da API do Mercado Livre ou, se indisponível, de um catálogo
            DummyJSON claramente marcado como demonstração; câmbio vem da BrasilAPI/AwesomeAPI. O Planpay <strong>não garante</strong>
            que os preços estejam atualizados, corretos ou disponíveis.
          </li>
          <li>
            Quando fornecido pela fonte, o link leva ao anúncio original; produtos demonstrativos não têm link de compra. A compra,
            o pagamento e o pós-venda são de inteira responsabilidade do vendedor — o Planpay
            não intermedia nem processa pagamentos.
          </li>
          <li>
            Nenhum preço, desconto ou avaliação é inventado pelo Planpay; quando um dado não está
            disponível, o site mostra "indisponível".
          </li>
        </ul>
      </section>

      <section>
        <h2>5. Sua conta</h2>
        <ul>
          <li>Você é responsável por manter sua senha em segurança.</li>
          <li>Informe apenas dados verdadeiros e não use o serviço para fins ilícitos.</li>
          <li>Você pode excluir sua conta e todos os dados vinculados a qualquer momento na tela Perfil ou pedindo por e-mail.</li>
        </ul>
      </section>

      <section>
        <h2>6. Disponibilidade e limites</h2>
        <p>
          Como projeto de estudo, o Planpay pode ficar indisponível, mudar ou ser descontinuado
          sem aviso prévio. O serviço é oferecido "no estado em que se encontra", sem garantia
          de funcionamento contínuo.
        </p>
      </section>

      <section>
        <h2>7. Propriedade intelectual</h2>
        <p>
          O código, o nome e o visual do Planpay pertencem ao responsável pelo projeto. Ícones e
          símbolos da interface são próprios (glifos de texto) ou de bibliotecas livres de
          direitos. Marcas citadas (Amazon, Mercado Livre, OpenAI etc.) pertencem aos seus
          respectivos donos e não têm relação de patrocínio com o Planpay.
        </p>
      </section>

      <section>
        <h2>8. Privacidade</h2>
        <p>
          O tratamento dos seus dados pessoais segue o descrito na{' '}
          <Link to="/politica-privacidade">Política de Privacidade</Link>, em conformidade com a LGPD.
        </p>
      </section>

      <p className="pagina-legal-voltar">
        Leia também: <Link to="/politica-privacidade">Política de Privacidade</Link> ·{' '}
        <Link to="/">Página inicial</Link>
      </p>
    </div>
  )
}
