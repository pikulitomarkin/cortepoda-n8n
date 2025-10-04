# 🌿 Corte e Poda Beta - Guia de Execução

## ✅ Status do Projeto
- ✅ Repositório clonado e dependências instaladas
- ✅ ApiService.js criado e integrado
- ✅ Workflow n8n pronto para importação
- ✅ App.js modificado para usar API
- ✅ SyncService atualizado
- ✅ Arquivos .env configurados

## 🚀 Como Executar

### 1. Instalar ferramentas globais
```powershell
# Instalar n8n
npm install -g n8n

# Instalar Expo CLI
npm install -g @expo/cli

# Instalar ngrok
winget install Ngrok.Ngrok
```

### 2. Configurar ngrok
```powershell
# Cadastre-se em ngrok.com e copie seu authtoken
ngrok config add-authtoken SEU_AUTHTOKEN
```

### 3. Executar em 3 terminais

**Terminal 1 - n8n:**
```powershell
n8n
```
- Abra http://localhost:5678
- Crie conta/faça login
- Importe o workflow: `n8n-workflow-corte-poda-beta.json`
- Ative o workflow

**Terminal 2 - ngrok:**
```powershell
ngrok http 5678
```
- Copie a URL gerada (ex: https://abc123.ngrok.io)

**Terminal 3 - Configurar e executar app:**
```powershell
# Editar .env com a URL do ngrok
# EXPO_PUBLIC_API_URL=https://abc123.ngrok.io/webhook/corte-poda-beta

# Executar app
npm start
```

## 🧪 Testes Rápidos

### 1. Testar API
```powershell
# Ping
curl "https://SEU_NGROK/webhook/corte-poda-beta/vaos/ping"

# Listar vãos
curl "https://SEU_NGROK/webhook/corte-poda-beta/vaos"
```

### 2. No App
1. Faça login (admin/eletro1234 ou usuario/esul1234)
2. Adicione um vão manualmente
3. Importe planilha CSV de exemplo
4. Altere status: pendente → iniciado → concluído
5. Verifique execuções no n8n

## 📦 Criar Novo Repositório GitHub

```powershell
# Remover remote original
git remote remove origin

# Adicionar novo remote (crie o repo 'corte-poda-beta' no GitHub primeiro)
git remote add origin https://github.com/SEU_USUARIO/corte-poda-beta.git

# Fazer commit das mudanças
git add .
git commit -m "Integração n8n: ApiService + workflow corte-poda-beta"

# Push para novo repositório
git branch -M main
git push -u origin main
```

## 📁 Arquivos Importantes

- `services/ApiService.js` - Cliente HTTP para API n8n
- `n8n-workflow-corte-poda-beta.json` - Workflow completo para importar
- `.env.example` / `.env` - Configurações da API
- `README-N8N-INTEGRATION.md` - Documentação detalhada
- `App.js` - Modificado com integrações da API

## 🔧 Endpoints Ativos

- GET `/corte-poda-beta/vaos` - Lista vãos
- POST `/corte-poda-beta/vaos/add` - Adiciona vão
- POST `/corte-poda-beta/vaos/update` - Atualiza status
- POST `/corte-poda-beta/vaos/import` - Importa CSV/JSON
- POST `/corte-poda-beta/vaos/clear` - Limpa dados (admin)
- GET `/corte-poda-beta/vaos/ping` - Teste conectividade

## ⚠️ Importante

1. **ngrok URL muda** a cada reinicialização - atualize no .env
2. **Dados persistem** no workflow n8n (static data)
3. **App funciona offline** - sincroniza quando volta online
4. **Admin pode** importar/limpar; usuário comum só altera status

## 🎯 Próximos Passos

1. Para produção: use n8n Cloud ou self-hosted
2. Para persistência real: configure PostgreSQL no workflow
3. Para segurança: implemente autenticação JWT
4. Para IA: adicione nós OpenAI para análise automática