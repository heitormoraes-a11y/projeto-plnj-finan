// Tokens de recuperação de senha: uso único, validade de 1 hora.
// Guardados em memória (reiniciar a API invalida os tokens pendentes).
import crypto from 'node:crypto'

const TOKENS = new Map();
const VALIDADE_MS = 60 * 60 * 1000;

// Gera um token aleatório de 48 caracteres hex
export function gerarToken() {
  return crypto.randomBytes(24).toString("hex");
}

// Cria e guarda um token para o e-mail informado (invalida os anteriores)
export function criarToken(email) {
  const chave = String(email).trim().toLowerCase();
  // Remove tokens antigos expirados
  for (const [k, v] of TOKENS) {
    if (Date.now() - v.criadoEm > VALIDADE_MS) TOKENS.delete(k);
  }
  const token = gerarToken();
  TOKENS.set(token, { email: chave, criadoEm: Date.now(), usado: false });
  return token;
}

// Valida o token: existe, não usado e dentro do prazo. Devolve o e-mail.
export function validarToken(token) {
  const registro = TOKENS.get(String(token || ""));
  if (
    !registro ||
    registro.usado ||
    Date.now() - registro.criadoEm > VALIDADE_MS
  ) {
    return null;
  }
  return registro.email;
}

// Marca o token como usado (não pode ser reutilizado)
export function consumirToken(token) {
  const registro = TOKENS.get(String(token || ""));
  if (registro) registro.usado = true;
}
