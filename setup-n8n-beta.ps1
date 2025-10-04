# Setup e Execução - Corte e Poda Beta

Write-Host "🌿 Configurando Corte e Poda Beta com n8n..." -ForegroundColor Green

# 1. Verificar dependências
Write-Host "`n📋 Verificando dependências..." -ForegroundColor Yellow

# Node.js
try {
    $nodeVersion = node --version
    Write-Host "✅ Node.js: $nodeVersion" -ForegroundColor Green
}
catch {
    Write-Host "❌ Node.js não encontrado. Instale em: https://nodejs.org/" -ForegroundColor Red
    exit 1
}

# npm
try {
    $npmVersion = npm --version
    Write-Host "✅ npm: $npmVersion" -ForegroundColor Green
}
catch {
    Write-Host "❌ npm não encontrado" -ForegroundColor Red
    exit 1
}

# 2. Instalar dependências do projeto
Write-Host "`n📦 Instalando dependências do projeto..." -ForegroundColor Yellow
npm install

# 3. Instalar n8n globalmente
Write-Host "`n🔧 Verificando n8n..." -ForegroundColor Yellow
try {
    $null = Get-Command n8n -ErrorAction Stop
    Write-Host "✅ n8n já instalado" -ForegroundColor Green
}
catch {
    Write-Host "📥 Instalando n8n globalmente..." -ForegroundColor Yellow
    npm install -g n8n
}

# 4. Instalar Expo CLI
Write-Host "`n📱 Verificando Expo CLI..." -ForegroundColor Yellow
try {
    $null = Get-Command expo -ErrorAction Stop
    Write-Host "✅ Expo CLI já instalado" -ForegroundColor Green
}
catch {
    Write-Host "📥 Instalando Expo CLI..." -ForegroundColor Yellow
    npm install -g @expo/cli
}

# 5. Verificar ngrok
Write-Host "`n🌐 Verificando ngrok..." -ForegroundColor Yellow
try {
    $null = Get-Command ngrok -ErrorAction Stop
    Write-Host "✅ ngrok já instalado" -ForegroundColor Green
}
catch {
    Write-Host "📥 Instalando ngrok..." -ForegroundColor Yellow
    try {
        winget install Ngrok.Ngrok
        Write-Host "✅ ngrok instalado via winget" -ForegroundColor Green
    }
    catch {
        Write-Host "⚠️ Instale ngrok manualmente em: https://ngrok.com/download" -ForegroundColor Yellow
    }
}

# 6. Criar arquivo .env se não existir
Write-Host "`n⚙️ Configurando variáveis de ambiente..." -ForegroundColor Yellow
if (-not (Test-Path ".env")) {
    Copy-Item ".env.example" ".env"
    Write-Host "✅ Arquivo .env criado a partir do .env.example" -ForegroundColor Green
    Write-Host "⚠️ IMPORTANTE: Edite o arquivo .env com sua URL do ngrok!" -ForegroundColor Yellow
} else {
    Write-Host "✅ Arquivo .env já existe" -ForegroundColor Green
}

# 7. Informações finais
Write-Host "`n🎯 Próximos passos:" -ForegroundColor Cyan
Write-Host "1. Configure seu token ngrok: ngrok config add-authtoken SEU_TOKEN" -ForegroundColor White
Write-Host "2. Inicie o n8n: n8n" -ForegroundColor White
Write-Host "3. Importe o workflow: n8n-workflow-corte-poda-beta.json" -ForegroundColor White
Write-Host "4. Em outro terminal, execute: ngrok http 5678" -ForegroundColor White
Write-Host "5. Atualize EXPO_PUBLIC_API_URL no .env com a URL do ngrok" -ForegroundColor White
Write-Host "6. Execute o app: npm start" -ForegroundColor White

Write-Host "`n📚 Documentação completa: README-N8N-INTEGRATION.md" -ForegroundColor Cyan
Write-Host "🎉 Setup concluído!" -ForegroundColor Green