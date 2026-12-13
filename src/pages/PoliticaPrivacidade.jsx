import { Link } from 'react-router-dom'
import '../styles/paginas.css'

/**
 * Política de Privacidade — descreve de forma honesta o que o Planpay
 * coleta, por que, com quem compartilha e como o usuário pode pedir
 * a exclusão dos dados (direitos garantidos pela LGPD, Lei 13.709/2018).
 */
export default function PoliticaPrivacidade() {
  return (
    <div className="pagina-legal">
      <p className="pagina-legal-voltar"><Link to="/">← Voltar à página inicial</Link></p>
      <h1>Política de Privacidade</h1>
      <p className="pagina-legal-atualizada">Última atualização: dezembro de 2025</p>

      <section>
        <h2>1. Quem somos</h2>
        <p>
          O Planpay é uma aplicação web de estudo, mantida por Heitor Moraes, para
          organização financeira pessoal e análise de compras. Este site <strong>não é um
          produto comercial</strong> e não oferece consultoria financeira profissional.
        </p>
        <p>
          Contato sobre privacidade: <a href="mailto:contato@planpay.app">contato@planpay.app</a>
        </p>
      </section>

      <section>
        <h2>2. Quais dados coletamos</h2>
        <ul>
          <li><strong>Dados de conta:</strong> nome e e-mail informados no cadastro.</li>
          <li><strong>Senha:</strong> armazenada apenas como hash criptográfico (bcrypt) — ninguém, nem a equipe do projeto, consegue ler a sua senha original.</li>
          <li><strong>Dados financeiros que você informa:</strong> renda mensal, gastos mensais, dinheiro guardado e economia pretendida, além das metas que você criar.</li>
          <li><strong>Análises de compra:</strong> o preço considerado e o resultado calculado ficam vinculados à sua conta.</li>
          <li><strong>Dados no seu navegador:</strong> o token de acesso (JWT) fica no <em>localStorage</em>; o token de renovação é um cookie HttpOnly, inacessível a scripts da página. As preferências ficam sincronizadas com a conta e também são armazenadas localmente. Nada disso é enviado para servidores de publicidade.</li>
        </ul>
        <p>O Planpay <strong>não coleta</strong> dados sensíveis (origem racial, saúde, biometria, religião etc.) e não usa cookies de rastreamento.</p>
      </section>

      <section>
        <h2>3. Para que servem os dados</h2>
        <ul>
          <li>Criar e autenticar sua conta (nome, e-mail, hash da senha).</li>
          <li>Calcular o painel financeiro e a análise de compra com os números que você informou.</li>
          <li>Manter sua sessão aberta entre páginas (token salvo no navegador).</li>
          <li>Lembrar suas preferências de idioma e moeda na conta e neste navegador.</li>
        </ul>
        <p>
          Os dados financeiros são usados <strong>apenas para os cálculos que você pede</strong> — nunca
          para vender, pontuar ou perfilhar você.
        </p>
      </section>

      <section>
        <h2>4. Compartilhamento com terceiros</h2>
        <ul>
          <li>
            <strong>OpenAI (opcional):</strong> quando a "explicação por IA" está ativa, os números da
            análise (preço, renda, gastos e reserva) são enviados ao serviço da OpenAI para gerar um
            texto explicativo. O texto é gerado por um modelo de linguagem e serve apenas de apoio.
            Se a chave de IA não estiver configurada, nada é enviado.
          </li>
          <li>
            <strong>APIs públicas de dados:</strong> anúncios do Mercado Livre e catálogo demonstrativo (DummyJSON) quando a API real não estiver disponível, câmbio
            (BrasilAPI/AwesomeAPI) e feriados são buscados pelo backend, que atua apenas como
            intermediário — não enviamos seus dados pessoais a esses serviços.
          </li>
          <li>Nenhum outro compartilhamento é feito. Não há anunciantes, redes de rastreamento ou venda de dados.</li>
        </ul>
      </section>

      <section>
        <h2>5. Como pedir a exclusão dos seus dados</h2>
        <p>
          A qualquer momento, você pode <strong>excluir sua conta e todos os dados vinculados</strong>
          (dados financeiros, metas e análises) na tela <Link to="/perfil">Perfil</Link>, no botão
          "Excluir minha conta e meus dados". A exclusão é imediata e permanente.
        </p>
        <p>
          Você também pode pedir por e-mail: <a href="mailto:contato@planpay.app">contato@planpay.app</a>
        </p>
        <p>
          Para encerrar a sessão neste dispositivo, use o botão Sair no perfil; isso revoga o refresh token
          no servidor e remove o token de acesso local.
        </p>
      </section>

      <section>
        <h2>6. Seus direitos (LGPD)</h2>
        <p>
          Nos termos da Lei nº 13.709/2018 (LGPD), você pode solicitar: confirmação de
          tratamento, acesso aos seus dados, correção de dados incompletos ou desatualizados,
          anonimização, bloqueio ou eliminação de dados desnecessários, portabilidade e
          informação sobre compartilhamentos. Basta pedir pelo e-mail de contato acima.
        </p>
      </section>

      <section>
        <h2>7. Segurança</h2>
        <ul>
          <li>Senhas são guardadas com hash bcrypt e nunca em texto puro.</li>
          <li>As rotas da API exigem token de sessão para acessar dados financeiros.</li>
          <li>Em produção, o servidor usa variáveis de ambiente seguras; o código não tem segredos versionados.</li>
        </ul>
      </section>

      <section>
        <h2>8. Projeto de estudo</h2>
        <p>
          A recuperação de senha em produção requer um servidor SMTP configurado pelo operador.
          O Planpay é uma ferramenta de apoio e não substitui aconselhamento financeiro profissional.
        </p>
      </section>

      <p className="pagina-legal-voltar">
        Leia também: <Link to="/termos-de-servico">Termos de Serviço</Link> ·{' '}
        <Link to="/">Página inicial</Link>
      </p>
    </div>
  )
}
