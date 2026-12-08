-- Execute este arquivo conectado ao banco planpay no pgAdmin.
-- Primeiro crie um banco chamado planpay em Databases > Create > Database.

CREATE TABLE IF NOT EXISTS usuarios (
  id SERIAL PRIMARY KEY,
  nome VARCHAR(120) NOT NULL,
  email VARCHAR(180) NOT NULL UNIQUE,
  senha_hash TEXT NOT NULL,
  criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS dados_financeiros (
  id SERIAL PRIMARY KEY,
  usuario_id INTEGER NOT NULL UNIQUE REFERENCES usuarios(id) ON DELETE CASCADE,
  renda_mensal NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (renda_mensal >= 0),
  gastos_mensais NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (gastos_mensais >= 0),
  dinheiro_guardado NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (dinheiro_guardado >= 0),
  economia_pretendida NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (economia_pretendida >= 0),
  atualizado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS metas (
  id SERIAL PRIMARY KEY,
  usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  descricao VARCHAR(180) NOT NULL,
  valor_objetivo NUMERIC(12,2) NOT NULL CHECK (valor_objetivo > 0),
  valor_atual NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (valor_atual >= 0),
  criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS produtos (
  id SERIAL PRIMARY KEY,
  id_externo VARCHAR(100) UNIQUE,
  nome TEXT NOT NULL,
  categoria VARCHAR(100),
  loja VARCHAR(180),
  preco NUMERIC(12,2),
  imagem_url TEXT,
  url_produto TEXT,
  origem VARCHAR(60) NOT NULL DEFAULT 'mercado_livre',
  atualizado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS analises (
  id SERIAL PRIMARY KEY,
  usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  produto_id INTEGER REFERENCES produtos(id) ON DELETE SET NULL,
  preco_considerado NUMERIC(12,2) NOT NULL CHECK (preco_considerado >= 0),
  resultado TEXT NOT NULL,
  criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_metas_usuario ON metas(usuario_id);
CREATE INDEX IF NOT EXISTS idx_analises_usuario ON analises(usuario_id);
CREATE INDEX IF NOT EXISTS idx_produtos_nome ON produtos USING gin (to_tsvector('portuguese', nome));
