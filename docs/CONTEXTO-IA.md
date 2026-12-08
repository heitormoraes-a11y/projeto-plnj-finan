# CONTEXTO DO PROJETO PLANPAY (guia para IA / novos devs)

> Objetivo: dar 100% do contexto necessário para mexer no projeto com segurança,
> sem expor segredos. **Nunca coloque senhas, chaves de API ou tokens em código
> versionado — o lugar deles é `backend/.env` (fora do Git).**
>
> Nome do projeto: **Planpay** (anteriormente "Finora"). Chaves do localStorage
> migraram de `finora_*` para `planpay_*` com migração automática em
> `src/utils/autenticacao.js`.

## 1. Stack e comandos

| Camada   | Tecnologia            | Como rodar (Windows/PowerShell)                            |
| -------- | --------------------- | ---------------------------------------------------------- |
| Frontend | React 19 + Vite 8     | `npm run dev` (raiz) → http://localhost:5173               |
| Backend  | Node + Express (ESM)  | `cd backend; npm run dev` → http://localhost:3000          |
| Banco    | PostgreSQL (opcional) | migrations com `npm run migrate` (backend), banco `planpay` |
| Build    | Vite                  | `npm run build` (saída em `dist/`)                         |

## 2. Ambiente desta máquina (dev)

- Windows x64, PowerShell 5.1 (sem `&&`; use `;`).
- PostgreSQL 17 e 18 instalados como serviço (`postgresql-x64-17`, `postgresql-x64-18`),
  escutando nas portas **5432 e 5433**. O `backend/.env` aponta `DB_PORT=5433`.
- A senha do usuário `postgres` **não está documentada** neste arquivo de propósito;
  se o banco não conectar, o projeto continua no fallback (item 3).
- O backend roda na porta 3000 (ou `PORT` do `backend/.env`); CORS aceita
  `localhost:517x` em dev e só `FRONTEND_URL` em produção (`NODE_ENV=production`).

## 3. Fallback local (importante!)

Quando o PostgreSQL não está acessível (senha errada, serviço parado), as rotas
tentam o banco primeiro e **caem automaticamente para arquivos JSON** em
`backend/data/`:

- `usuarios.json` — contas (senha só como hash bcrypt)
- `financeiro.json` — dados financeiros e metas por usuário

Regra implementada por `eErroDeConexao()` em `routes/usuarios.js`,
`routes/financeiro.js` e `services/armazenamentoFinanceiro.js`.
**Não remova esse fallback** — é o que mantém o app rodando em qualquer PC.

## 4. Autenticação

- `POST /api/usuarios/cadastro` e `/login` devolvem `{ usuario, tokenAcesso, tokenRefresh }`.
- tokenAcesso = JWT HS256 de **15 min**; tokenRefresh = opaco de **7 dias, uso único**
  (rotação via `POST /usuarios/atualizar-token`; reuso revoga todas as sessões).
  `POST /usuarios/logout` revoga a sessão. Ver `backend/src/seguranca/sessoes.js`.
- Frontend guarda em `localStorage`: `planpay_token` (acesso), `planpay_refresh`
  e `planpay_usuario` (ver `src/utils/autenticacao.js`); toda chamada via
  `src/services/api.js` inclui `Authorization: Bearer <token>` e renova sozinha.
- Usuário de teste em dev: **heitor@teste.com / senha teste123** (fallback JSON).

## 5. LGPD (não quebrar)

- Rotas públicas: `/politica-privacidade` e `/termos-de-servico` (React Router).
- `DELETE /api/usuarios/conta` (autenticado): exclui conta + dados financeiros,
  metas e análises (PostgreSQL usa `ON DELETE CASCADE`; fallback JSON usa
  `armazenamentoFinanceiro.excluirTudo`) e revoga todas as sessões.
- Cadastro exige aceite dos termos (checkbox em `pages/Cadastro.jsx`).
- Banner de aviso de armazenamento local: `components/AvisoArmazenamento.jsx`,
  montado em `src/main.jsx`, chave de aceite `planpay_aceite_armazenamento`.

## 6. Segurança do backend (não quebrar)

- Rate limit: `backend/src/seguranca/rateLimit.js` (login 10/15min, cadastro 5/h, global 300/min).
- Validação: `zod` em `backend/src/seguranca/validacao.js` — toda rota usa `validar(schema)`.
- Queries: sempre parametrizadas (`$1, $2...`), nunca concatenar string.
- Logs: pino (`backend/src/seguranca/logger.js`) com redact de senha/token.
- Migrations: `node-pg-migrate` (`backend/migrations/`), `npm run migrate` / `migrate:down`.

## 7. Acessibilidade (não quebrar)

- Contraste: variáveis `--text-soft`/`--text-muted` em `src/styles/global.css`.
- Skip link "Pular para o conteúdo" em `layouts/LayoutApp.jsx` e `LayoutPublico.jsx`.
- Foco visível global (`:focus-visible`) e `prefers-reduced-motion` no global.css.

## 8. APIs externas (todas via backend, nunca direto do React)

| Uso                           | Serviço                           | Chave?           |
| ----------------------------- | --------------------------------- | ---------------- |
| Catálogo produtos             | DummyJSON (demonstração)          | não              |
| Câmbio                        | BrasilAPI com fallback AwesomeAPI | não              |
| Selic/CDI/poupança e feriados | BrasilAPI                         | não              |
| Explicação por IA (opcional)  | OpenAI                            | `OPENAI_API_KEY` |
| Produto Amazon por link       | amazon-buddy (pendente de troca)  | não              |

## 9. Teste manual rápido (QA)

- Servidor headless disponível para verificar telas (ver skill browser-automation);
  usuário de teste do item 4 serve para logar em `/perfil`.
- Ao terminar mudanças: `npm run build` deve passar sem erro.

## 10. Segurança

- `.env` (raiz e backend) e `backend/data/` **não vão para o Git** (ver `.gitignore`).
- Se precisar de novas chaves/segredos: só via variáveis de ambiente.
- Nunca logue senhas/tokens; erros de auth são genéricos de propósito
  ("E-mail ou senha incorretos") para não revelar quais e-mails existem.
