# planpay

Aplicação de análise de compras e organização financeira pessoal.
Frontend em **React + Vite**, backend em **Node.js + Express**, banco **PostgreSQL**.

## Estrutura

```
src/        → frontend React (páginas, componentes, serviços)
backend/    → API Express (rotas, serviços, SQL das tabelas)
docs/       → notas de continuação do projeto
```

## Como rodar no Windows (PowerShell)

### 1. Banco de dados (pgAdmin)

1. No pgAdmin, crie um banco chamado `planpay` (Databases > Create > Database).
2. Abra o Query Tool conectado ao banco `planpay` e execute o script `backend/sql/01_criar_banco.sql`.

### 2. Backend

1. Copie `backend/.env.example` para `backend/.env` e preencha:
   - `DB_PASSWORD` → senha do seu PostgreSQL
   - `JWT_SECRET` → uma chave longa e aleatória
   - `OPENAI_API_KEY` (opcional, para explicação por IA)
2. Instale as dependências e inicie:

```powershell
cd backend
npm install
npm run dev
```

A API sobe em `http://localhost:3000`. Verifique em `http://localhost:3000/api/status` — deve responder `"banco":"conectado"`.

### 3. Frontend

```powershell
cd ..   # raiz do projeto
npm install
npm run dev
```

Abra `http://localhost:5173`.

Opcional: copie `.env.example` (raiz) para `.env` se quiser apontar a API para outro endereço (`VITE_API_URL`).

## Observações

- A busca de produtos usa o catálogo público DummyJSON como demonstração (a API do Mercado Livre passou a exigir token). O link "ver na loja" leva a uma busca real no Mercado Livre.
- Nenhum preço, desconto ou avaliação é inventado — os números exibidos vêm da API consultada ou do que você informa.
- Câmbio (fonte principal BrasilAPI, fallback AwesomeAPI), Selic/CDI e feriados nacionais são buscados pelo **backend** em `/api/indicadores`. Nenhuma dessas APIs públicas exige chave; o React nunca chama as APIs externas diretamente.
