import nodemailer from 'nodemailer'

export function emailRecuperacaoConfigurado() {
  return Boolean(
    process.env.SMTP_HOST &&
    process.env.SMTP_PORT &&
    process.env.SMTP_FROM &&
    process.env.FRONTEND_URL,
  )
}

export async function enviarLinkRecuperacao(destinatario, token) {
  if (!emailRecuperacaoConfigurado()) {
    throw new Error('Configure SMTP_HOST, SMTP_PORT, SMTP_FROM e FRONTEND_URL.')
  }

  const transportador = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT),
    secure: process.env.SMTP_SECURE === 'true',
    auth: process.env.SMTP_USER
      ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD }
      : undefined,
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    socketTimeout: 8000,
  })
  const link = new URL('/recuperar-senha', process.env.FRONTEND_URL)
  link.searchParams.set('token', token)

  await transportador.sendMail({
    from: process.env.SMTP_FROM,
    to: destinatario,
    subject: 'Redefinição da senha do PlanPay',
    text: `Use este código para redefinir sua senha (válido por 1 hora): ${token}\n\n${link}`,
  })
}
