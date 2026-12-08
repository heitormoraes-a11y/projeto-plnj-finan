export default async function run(page) {
  // Faz login com o usuário de teste já cadastrado e salva a sessão
  const resposta = await page.evaluate(async () => {
    const r = await fetch('http://localhost:3000/api/usuarios/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'heitor@teste.com', senha: 'teste123' }),
    })
    return { status: r.status, corpo: await r.json() }
  })
  if (resposta.corpo.token) {
    await page.evaluate((dados) => {
      localStorage.setItem('planpay_token', dados.token)
      localStorage.setItem('planpay_usuario', JSON.stringify(dados.usuario))
    }, resposta.corpo)
  }
  await page.goto('http://localhost:5173/perfil')
  await page.waitForTimeout(1200)
  return resposta
}
