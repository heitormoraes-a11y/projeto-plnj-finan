# PlanPay — referência de desenvolvimento

## Aplicação principal

A aplicação ativa é a raiz do repositório: `src/` (React/Vite) e `backend/src/` (Express). `project-financer/` e `teste-finora/` são projetos antigos de scaffold e não são usados pelos scripts da raiz.

## Desenvolvimento

- Frontend: `npm run dev` na raiz, normalmente em `http://localhost:5173`.
- Backend: configure `backend/.env`, rode `npm run migrate` e `npm run dev` em `backend/`.
- PostgreSQL local com Docker: `cd backend && docker compose up -d db`.
- Verificação: `GET /api/status`, `npm run build` na raiz e `npm test` no backend.

## Dados e autenticação

- PostgreSQL é o armazenamento único para usuários, dados financeiros, metas, produtos, análises, sessões de refresh e preferências.
- Quando o banco está indisponível, a API responde com erro `503`; não lê nem grava um JSON alternativo.
- Senhas usam bcrypt. JWT de acesso tem duração curta; refresh é aleatório, armazenado como hash no PostgreSQL e entregue ao navegador por cookie HttpOnly.
- Preferências são guardadas no PostgreSQL quando autenticado e mantidas localmente como conveniência.
- Recuperação de senha persiste hashes de token no banco. Em produção requer SMTP; em desenvolvimento devolve token para testes.
- Nunca coloque credenciais verdadeiras em arquivos versionados. `backend/.env` é local e ignorado pelo Git.

## Integrações externas

- Busca: API documentada do Mercado Livre e, com credenciais opcionais (`EBAY_CLIENT_ID` e `EBAY_CLIENT_SECRET`), eBay Browse API. Os resultados exibem preço e link do anúncio de origem e não são armazenados em cache; preço e disponibilidade devem ser confirmados na loja. DummyJSON é fallback exclusivamente demonstrativo, sem link de compra ou disponibilidade real.
- Câmbio: BrasilAPI e AwesomeAPI. Na indisponibilidade, valores permanecem na moeda original e não são convertidos por paridade inventada.
- OpenAI é opcional e só explica valores calculados pelo backend. A análise numérica não depende da IA.
- Recuperação de senha em produção exige SMTP.
