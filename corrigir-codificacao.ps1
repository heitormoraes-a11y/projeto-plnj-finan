# Corrige mojibake (UTF-8 lido como CP1252 e regravado como UTF-8)
# Reversão: texto atual -> bytes CP1252 -> bytes originais UTF-8 -> decodifica UTF-8
Set-Location "c:\Users\heitor_moraes.EDU_FIESC\Documents\projeto"

$arquivos = @()
$arquivos += Get-ChildItem src, backend/src, docs, backend/migrations -Recurse -Include *.js,*.jsx,*.md -ErrorAction SilentlyContinue
$arquivos += Get-Item package.json, backend/package.json, package-lock.json, backend/package-lock.json, index.html, backend/.env.example, backend/.env, backend/migrate-config.js, README.md, .env.example -ErrorAction SilentlyContinue

$cp1252 = [System.Text.Encoding]::GetEncoding(1252)
$utf8 = [System.Text.UTF8Encoding]::new($false) # sem BOM

$corrigidos = 0; $ok = 0
foreach ($a in $arquivos) {
  if (-not $a) { continue }
  $texto = [System.IO.File]::ReadAllText($a.FullName, $utf8) # lê sem BOM também
  $marcas = @([char]0x00C3, [char]0x00E2, [char]0x00C2)
  $temMojibake = $false
  foreach ($m in $marcas) { if ($texto.IndexOf($m) -ge 0) { $temMojibake = $true; break } }
  if (-not $temMojibake) { $ok += 1; continue }

  $bytesOriginais = $cp1252.GetBytes($texto)
  $corrigido = [System.Text.Encoding]::UTF8.GetString($bytesOriginais)

  # Se após a correção ainda ficar com marca de mojibake, a reversão não se aplica: pula
  $ainda = $false
  foreach ($m in $marcas) { if ($corrigido.IndexOf($m) -ge 0) { $ainda = $true; break } }
  if ($ainda) {
    Write-Output "PULAR (não reversível): $($a.FullName)"
    continue
  }
  [System.IO.File]::WriteAllText($a.FullName, $corrigido, $utf8)
  $corrigidos += 1
}
Write-Output "CORRIGIDOS: $corrigidos | JÁ OK: $ok"
