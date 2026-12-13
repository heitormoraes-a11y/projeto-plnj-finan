exports.up = (pgm) => {
  pgm.createTable('sessoes', {
    token_hash: { type: 'char(64)', primaryKey: true },
    usuario_id: {
      type: 'integer',
      notNull: true,
      references: 'usuarios(id)',
      onDelete: 'CASCADE',
    },
    criado_em: { type: 'timestamp', notNull: true, default: pgm.func('CURRENT_TIMESTAMP') },
    expira_em: { type: 'timestamp', notNull: true },
    usado_em: { type: 'timestamp' },
  })
  pgm.createIndex('sessoes', ['usuario_id', 'expira_em'], { name: 'idx_sessoes_usuario_expira' })

  pgm.createTable('tokens_recuperacao', {
    token_hash: { type: 'char(64)', primaryKey: true },
    usuario_id: {
      type: 'integer',
      notNull: true,
      references: 'usuarios(id)',
      onDelete: 'CASCADE',
    },
    criado_em: { type: 'timestamp', notNull: true, default: pgm.func('CURRENT_TIMESTAMP') },
    expira_em: { type: 'timestamp', notNull: true },
    usado_em: { type: 'timestamp' },
  })
  pgm.createIndex('tokens_recuperacao', ['usuario_id', 'expira_em'], {
    name: 'idx_tokens_recuperacao_usuario_expira',
  })

  pgm.addColumns('produtos', {
    moeda: { type: 'varchar(3)', notNull: true, default: 'BRL' },
    preco_original: { type: 'numeric(12,2)' },
    moeda_original: { type: 'varchar(3)' },
    disponibilidade: { type: 'varchar(100)' },
    demonstracao: { type: 'boolean', notNull: true, default: false },
  })

  pgm.createTable('preferencias_usuario', {
    usuario_id: {
      type: 'integer',
      primaryKey: true,
      references: 'usuarios(id)',
      onDelete: 'CASCADE',
    },
    idioma: { type: 'varchar(5)', notNull: true, default: 'pt-BR' },
    moeda: { type: 'varchar(3)', notNull: true, default: 'BRL' },
    atualizado_em: { type: 'timestamp', notNull: true, default: pgm.func('CURRENT_TIMESTAMP') },
  })
}

exports.down = (pgm) => {
  pgm.dropTable('preferencias_usuario')
  pgm.dropColumns('produtos', ['moeda', 'preco_original', 'moeda_original', 'disponibilidade', 'demonstracao'])
  pgm.dropIndex('tokens_recuperacao', ['usuario_id', 'expira_em'], { name: 'idx_tokens_recuperacao_usuario_expira' })
  pgm.dropTable('tokens_recuperacao')
  pgm.dropIndex('sessoes', ['usuario_id', 'expira_em'], { name: 'idx_sessoes_usuario_expira' })
  pgm.dropTable('sessoes')
}
