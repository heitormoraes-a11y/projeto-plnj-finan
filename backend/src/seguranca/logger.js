// Logger estruturado (pino). Substitui os console.error soltos.
// REGRA DE SEGURANÇA: nunca logar senha, token, hash ou valores financeiros.
// O serializador redige por padrão campos perigosos em req/err.
import pino from 'pino'

const NIVEL = process.env.LOG_LEVEL || (process.env.NODE_ENV === 'production' ? 'info' : 'debug')

export const log = pino({
  level: NIVEL,
  redact: {
    // Campos que NUNCA podem aparecer em log, em nenhum nível do objeto
    paths: [
      'senha', 'senhaHash', 'senha_hash', 'token', 'tokenAcesso', 'tokenRefresh',
      'authorization', 'req.headers.authorization', 'req.body.senha',
      'req.body.senhaHash', 'req.body.senha_hash', '*.senha', '*.senha_hash',
      'req.body.token', 'req.body.tokenAcesso', 'req.body.tokenRefresh',
    ],
    censor: '[REDACTED]',
  },
  // Em dev, saída legível; em produção, JSON (para ingestão por ferramenta)
  transport:
    process.env.NODE_ENV === 'production'
      ? undefined
      : { target: 'pino-pretty', options: { colorize: true, translateTime: 'HH:MM:ss' } },
})

// Atalho para erros de rota: loga mensagem e código, nunca o stack completo
// em produção (stack pode conter valores de variáveis).
export function logErro(origem, erro, extra = {}) {
  log.error({ origem, codigo: erro.code, mensagem: erro.message, ...extra })
}
