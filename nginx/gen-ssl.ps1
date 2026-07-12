# Nginx SSL 自签名证书生成脚本
# 生产环境请使用 Let's Encrypt 正式证书

$domain = "localhost"
$certDir = Join-Path $PSScriptRoot "ssl"

# 创建证书目录
if (-not (Test-Path $certDir)) {
    New-Item -ItemType Directory -Path $certDir -Force | Out-Null
}

# 生成自签名证书
openssl req -x509 -nodes -days 365 -newkey rsa:2048 `
    -keyout (Join-Path $certDir "privkey.pem") `
    -out (Join-Path $certDir "fullchain.pem") `
    -subj "/CN=$domain" `
    -addext "subjectAltName=DNS:$domain,DNS:localhost,IP:127.0.0.1"

Write-Host "SSL certificates generated:"
Write-Host "  Key:  $certDir\privkey.pem"
Write-Host "  Cert: $certDir\fullchain.pem"