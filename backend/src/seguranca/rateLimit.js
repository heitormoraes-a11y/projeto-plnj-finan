// Rate limit por IP para as rotas sensíveis a força bruta.
// login: 10 tentativas por IP a cada 15 min; cadastro: 5 por hora.
// Recomendado em produção colocar um limite global atrás de um proxy/nginx.
import rateLimit from 'express-rate-limit'

const padrao = ({ windowMs, max, mensagem }) =>
  rateLimit({
    windowMs,
    max,
    standardHeaders: true, // RateLimit-* headers
    legacyHeaders: false,
    message: { erro: mensagem },
  })

export const limiteLogin = padrao({
  windowMs: 15 * 60 * 1000,
  max: 10,
  mensagem: 'Muitas tentativas de login. Tente novamente em 15 minutos.',
})

export const limiteCadastro = padrao({
  windowMs: 60 * 60 * 1000,
  max: 5,
  mensagem: 'Muitas contas criadas a partir desta conexão. Tente novamente mais tarde.',
})

export const limiteRecuperacao = padrao({
  windowMs: 60 * 60 * 1000,
  max: 5,
  mensagem: 'Muitas solicitações de recuperação. Tente novamente em 1 hora.',
})

export const limiteGlobal = padrao({
  windowMs: 60 * 1000,
  max: 300, // proteção ampla contra abuso geral; rotas de auth têm limites próprios
  mensagem: 'Muitas requisições. Aguarde um instante.',
})
