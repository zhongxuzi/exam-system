#!/bin/bash
# Nginx SSL 自签名证书生成脚本
# 生产环境请使用 Let's Encrypt 正式证书

DOMAIN="${1:-localhost}"
CERT_DIR="$(dirname "$0")/ssl"

mkdir -p "$CERT_DIR"

openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
    -keyout "$CERT_DIR/privkey.pem" \
    -out "$CERT_DIR/fullchain.pem" \
    -subj "/CN=$DOMAIN" \
    -addext "subjectAltName=DNS:$DOMAIN,DNS:localhost,IP:127.0.0.1"

echo "SSL certificates generated:"
echo "  Key:  $CERT_DIR/privkey.pem"
echo "  Cert: $CERT_DIR/fullchain.pem"