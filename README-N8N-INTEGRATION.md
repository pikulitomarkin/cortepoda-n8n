# Corte e Poda Beta - Integração n8n

Este projeto é uma versão melhorada do aplicativo Corte de Matos com backend n8n, substituindo o armazenamento local por uma API REST completa.

## 🔧 Configuração

### 1. Instalar e configurar n8n

```powershell
# Instalar n8n globalmente
npm install -g n8n

# Configurar variáveis de ambiente (opcional)
$env:N8N_PORT="5678"
$env:N8N_HOST="localhost"

# Iniciar n8n
n8n
```

### 2. Importar o workflow

1. Abra n8n no navegador (http://localhost:5678)
2. Vá em **Workflows** → **Import from file**
3. Selecione o arquivo `n8n-workflow-corte-poda-beta.json`
4. Ative o workflow após a importação

### 3. Expor endpoints com ngrok

```powershell
# Instalar ngrok (se não tiver)
winget install Ngrok.Ngrok

# Configurar token (registre-se em ngrok.com)
ngrok config add-authtoken SEU_NGROK_TOKEN

# Expor n8n publicamente
ngrok http 5678
```

Anote a URL gerada (ex: `https://abc123.ngrok.io`)

### 4. Configurar variáveis do app

Crie um arquivo `.env` na raiz do projeto:

```env
# Ambiente de desenvolvimento
NODE_ENV=development
EXPO_PUBLIC_ENV=development

# API n8n (substitua pela sua URL do ngrok)
EXPO_PUBLIC_API_URL=https://abc123.ngrok.io/webhook/corte-poda-beta
EXPO_PUBLIC_API_KEY=

# Opcional: chave da API do Google Maps
GOOGLE_MAPS_API_KEY=
```

### 5. Instalar dependências e executar

```powershell
# Instalar dependências
npm install

# Instalar Expo CLI (se não tiver)
npm install -g @expo/cli

# Executar o aplicativo
npm start
```

## 📡 Endpoints da API

O workflow n8n expõe os seguintes endpoints:

### GET /corte-poda-beta/vaos
Lista todos os vãos cadastrados
```json
{
  "success": true,
  "vaos": [...],
  "total": 5,
  "serverTime": "2025-10-03T21:36:00.000Z"
}
```

### POST /corte-poda-beta/vaos/add
Adiciona um novo vão
```json
{
  "descricao": "Vão Principal",
  "localizacao": "Entrada Norte",
  "area": "150m²",
  "dataNecessidade": "2025-12-31",
  "user": "admin"
}
```

### POST /corte-poda-beta/vaos/update
Atualiza o status de um vão
```json
{
  "id": 1234567890,
  "status": "iniciado",
  "user": "operador"
}
```

### POST /corte-poda-beta/vaos/clear
Limpa todos os dados (apenas admin)
```json
{
  "user": "admin"
}
```

### POST /corte-poda-beta/vaos/import
Importa dados em lote (CSV ou JSON)
```json
{
  "items": [
    {
      "descricao": "Vão 1",
      "localizacao": "Local 1",
      "area": "100m²",
      "dataNecessidade": "31/12/2025"
    }
  ],
  "user": "admin",
  "action": "add"
}
```

### GET /corte-poda-beta/vaos/ping
Testa conectividade com a API
```json
{
  "success": true,
  "message": "Corte e Poda Beta API está funcionando",
  "timestamp": "2025-10-03T21:36:00.000Z",
  "version": "1.0.0"
}
```

## 🔄 Funcionamento Híbrido

O aplicativo funciona em modo híbrido:

- **Online**: Sincroniza com a API n8n automaticamente
- **Offline**: Mantém dados locais no AsyncStorage
- **Sincronização**: Ao voltar online, envia mudanças pendentes

## 🧪 Testes

### Testar conectividade
```javascript
import { ApiService } from './services/ApiService';

// Testar ping
const isOnline = await ApiService.ping();
console.log('API Online:', isOnline);
```

### Testar importação via CSV
1. Prepare um arquivo CSV:
```csv
Descricao,Localizacao,Area,DataNecessidade
Vão Teste 1,Local A,100m²,31/12/2025
Vão Teste 2,Local B,150m²,15/01/2026
```

2. Use a função de importação no app ou teste direto na API

### Monitorar execuções
- Acesse o n8n (http://localhost:5678)
- Vá em **Executions** para ver logs de cada chamada
- Cada endpoint executa independentemente

## 🔧 Troubleshooting

### Problema: "API_URL_NOT_CONFIGURED"
- Verifique se o arquivo `.env` existe e tem `EXPO_PUBLIC_API_URL`
- Reinicie o servidor Expo após alterar `.env`

### Problema: Endpoints não respondem
- Verifique se o workflow está ativo no n8n
- Confirme que a URL do ngrok está correta
- Teste o ping: `curl https://SUA_URL/webhook/corte-poda-beta/vaos/ping`

### Problema: Dados não persistem
- Os dados ficam no n8n workflow static data
- Para persistência real, configure PostgreSQL ou outro banco

## 🚀 Próximos Passos

1. **Deploy em produção**: Use n8n Cloud ou self-hosted
2. **Banco de dados**: Migre de static data para PostgreSQL
3. **Autenticação**: Implemente JWT ou API keys
4. **IA**: Adicione nós OpenAI para análise automática
5. **WebSockets**: Para atualizações em tempo real

## 📝 Diferenças da Versão Original

- ✅ Backend real (n8n) em vez de simulação
- ✅ API REST completa com validações
- ✅ Armazenamento persistente (static data)
- ✅ Normalização automática de datas
- ✅ Logs detalhados de todas as operações
- ✅ Modo híbrido online/offline
- ✅ Pronto para escalabilidade