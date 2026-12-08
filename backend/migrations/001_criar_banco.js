// Migration 001 — cria o schema inicial do planpay.
// Equivalente ao antigo backend/sql/01_criar_banco.sql (mantido como
// referência). Use: npm run migrate  |  desfazer: npm run migrate:down
// Executa com node-pg-migrate, que lê DATABASE_URL ou as vars do backend/.env.
exports.up = (pgm) => {
  pgm.createTable('usuarios', {
    id: { type: 'serial', primaryKey: true },
    nome: { type: 'varchar(120)', notNull: true },
    email: { type: 'varchar(180)', notNull: true, unique: true },
    senha_hash: { type: 'text', notNull: true },
    criado_em: { type: 'timestamp', notNull: true, default: pgm.func('CURRENT_TIMESTAMP') },
  })

  pgm.createTable('dados_financeiros', {
    id: { type: 'serial', primaryKey: true },
    usuario_id: {
      type: 'integer',
      notNull: true,
      unique: true,
      references: 'usuarios(id)',
      onDelete: 'CASCADE',
    },
    renda_mensal: { type: 'numeric(12,2)', notNull: true, default: 0, check: 'renda_mensal >= 0' },
    gastos_mensais: { type: 'numeric(12,2)', notNull: true, default: 0, check: 'gastos_mensais >= 0' },
    dinheiro_guardado: { type: 'numeric(12,2)', notNull: true, default: 0, check: 'dinheiro_guardado >= 0' },
    economia_pretendida: { type: 'numeric(12,2)', notNull: true, default: 0, check: 'economia_pretendida >= 0' },
    atualizado_em: { type: 'timestamp', notNull: true, default: pgm.func('CURRENT_TIMESTAMP') },
  })

  pgm.createTable('metas', {
    id: { type: 'serial', primaryKey: true },
    usuario_id: { type: 'integer', notNull: true, references: 'usuarios(id)', onDelete: 'CASCADE' },
    descricao: { type: 'varchar(180)', notNull: true },
    valor_objetivo: { type: 'numeric(12,2)', notNull: true, check: 'valor_objetivo > 0' },
    valor_atual: { type: 'numeric(12,2)', notNull: true, default: 0, check: 'valor_atual >= 0' },
    criado_em: { type: 'timestamp', notNull: true, default: pgm.func('CURRENT_TIMESTAMP') },
  })

  pgm.createTable('produtos', {
    id: { type: 'serial', primaryKey: true },
    id_externo: { type: 'varchar(100)', unique: true },
    nome: { type: 'text', notNull: true },
    categoria: { type: 'varchar(100)' },
    loja: { type: 'varchar(180)' },
    preco: { type: 'numeric(12,2)' },
    imagem_url: { type: 'text' },
    url_produto: { type: 'text' },
    origem: { type: 'varchar(60)', notNull: true, default: 'mercado_livre' },
    atualizado_em: { type: 'timestamp', notNull: true, default: pgm.func('CURRENT_TIMESTAMP') },
  })

  pgm.createTable('analises', {
    id: { type: 'serial', primaryKey: true },
    usuario_id: { type: 'integer', notNull: true, references: 'usuarios(id)', onDelete: 'CASCADE' },
    produto_id: { type: 'integer', references: 'produtos(id)', onDelete: 'SET NULL' },
    preco_considerado: { type: 'numeric(12,2)', notNull: true, check: 'preco_considerado >= 0' },
    resultado: { type: 'text', notNull: true },
    criado_em: { type: 'timestamp', notNull: true, default: pgm.func('CURRENT_TIMESTAMP') },
  })

  pgm.createIndex('metas', 'usuario_id', { name: 'idx_metas_usuario' })
  pgm.createIndex('analises', 'usuario_id', { name: 'idx_analises_usuario' })
}

// Reverter: apaga tudo na ordem inversa (só perde o schema criado aqui)
exports.down = (pgm) => {
  pgm.dropIndex('analises', 'idx_analises_usuario')
  pgm.dropIndex('metas', 'idx_metas_usuario')
  pgm.dropTable('analises')
  pgm.dropTable('produtos')
  pgm.dropTable('metas')
  pgm.dropTable('dados_financeiros')
  pgm.dropTable('usuarios')
}
