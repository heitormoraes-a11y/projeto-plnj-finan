# PlanPay

Aplicação de organização financeira e análise de compras. O projeto usa React/Vite no frontend, Node.js/Express na API e PostgreSQL como armazenamento principal.

## Requisitos

- Node.js 20.19+ ou 22.12+
- Docker com Docker Compose (ou PostgreSQL 16+ já instalado)

## Executar localmente

1. Copie `backend/.env.example` para `backend/.env`. Defina uma senha local para `DB_PASSWORD` e gere `JWT_SECRET` com pelo menos 32 caracteres aleatórios. O arquivo `.env` é ignorado pelo Git.
2. Na pasta `backend`, inicie o PostgreSQL:

   ```sh
   docker compose up -d db
   ```

   Se usar PostgreSQL instalado, configure `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER` e `DB_PASSWORD` no `backend/.env`.
3. Na mesma pasta, crie o schema e inicie a API:

   ```sh
   npm install
   npm run migrate
   npm run dev
   ```

   A API usa `http://localhost:3000`; `GET /api/status` informa se o banco está conectado. Se o schema não existir, as rotas privadas não simulam persistência em JSON.
4. Em outro terminal, na raiz, instale e inicie o frontend:

   ```sh
   npm install
   npm run dev
   ```

   Abra `http://localhost:5173`.

## Configurações externas opcionais

- `MERCADOLIVRE_ACCESS_TOKEN`: token da API documentada do Mercado Livre. A busca tenta consultar Mercado Livre e, quando configurado, eBay Browse API; os anúncios, preços e links vêm da fonte correspondente e devem ser confirmados na loja antes da compra.
- `EBAY_CLIENT_ID` e `EBAY_CLIENT_SECRET`: credenciais opcionais do eBay Developer Program para habilitar a segunda fonte. `EBAY_MARKETPLACE_ID` escolhe o marketplace (padrão `EBAY_US`). Sem anúncios reais disponíveis, DummyJSON pode aparecer como catálogo **demonstrativo**, sem links de compra nem disponibilidade real.
- `OPENAI_API_KEY` e `OPENAI_MODEL`: explicações complementares. Os cálculos são feitos pelo backend e continuam disponíveis se a IA falhar.
- SMTP (`SMTP_HOST`, `SMTP_PORT`, `SMTP_FROM`, credenciais opcionais) e `FRONTEND_URL`: envio real dos links de recuperação de senha em produção. Em desenvolvimento, o token é retornado para testes locais.
- Câmbio: BrasilAPI e AwesomeAPI são consultadas pelo backend. Se ambas estiverem indisponíveis, a aplicação conserva e exibe a moeda original, sem conversão 1:1 fictícia.

Não use tokens de demonstração nem segredos de desenvolvimento em produção. O refresh token de sessão é enviado em cookie HttpOnly; o JWT de acesso tem duração curta.

## Testes

```sh
npm run build
npm --prefix backend run check
npm --prefix backend test
```

As migrations versionadas em `backend/migrations/` são a fonte canônica do schema.

## CI e manutenção

- O workflow `.github/workflows/ci.yml` valida build, sintaxe e testes em pushes e pull requests.
- `.github/dependabot.yml` verifica atualizações semanais de npm e GitHub Actions.
- Não faça merge automático sem revisar o diff e os resultados da CI.
