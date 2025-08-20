# 🌿 CM Corte de Vegetação

Sistema inteligente desenvolvido para controlar e gerenciar as atividades de corte de vegetação, permitindo o registro, acompanhamento e geração de relatórios das operações realizadas.

**Versão**: 2.1.1 | **Data**: 19 de agosto de 2025 | **Status**: ✅ Funcional - Ícones CM

## 🚀 Funcionalidades Principais

- **📊 Importação Inteligente**: Importação de planilhas CSV/Excel com **priorização automática por data de vencimento**
- **⚡ Gestão de Status**: Controle completo do status de cada vão (pendente, iniciado, concluído)
- **🎯 Acompanhamento de Prazos**: Identificação visual de vãos com prazos urgentes ou atrasados
- **📄 Geração de Relatórios**: Criação de relatórios em PDF com estatísticas e detalhes das atividades
- **📱 Funcionamento Offline**: Armazenamento local de dados para uso sem conexão com internet
- **🔒 Segurança Aprimorada**: Interface de login sem exposição de credenciais
- **🎨 Visual Moderno**: Interface atualizada com logo CM e design profissional
- **🔔 Notificações Push**: Sistema inteligente de alertas sobre vãos urgentes e atualizações **(NOVO v2.1)**

## 🛠️ Tecnologias e Arquitetura

- **Framework**: React Native 0.79.5 + Expo ~53.0.0
- **Linguagem**: JavaScript ES6+
- **Armazenamento**: AsyncStorage para persistência local
- **Bibliotecas Core**:
  - `expo-document-picker` - Seleção de arquivos
  - `expo-file-system` - Manipulação de arquivos
  - `expo-print` - Geração de PDF
  - `expo-sharing` - Compartilhamento
  - `expo-linear-gradient` - Gradientes visuais
  - `expo-notifications` - Sistema de notificações push **(NOVO v2.1)**
- **Sincronização**: Sistema em tempo real com Firebase (opcional)
- **Build**: React Native CLI + EAS Build

## ⚡ Melhorias da Versão 2.1

### 🔔 NOVO: Sistema de Notificações Push
```javascript
// Configuração automática de notificações
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});
```

**Recursos de Notificação:**
- 🚨 **Alertas de Urgência**: Notificações automáticas para vãos próximos do vencimento
- 📊 **Status de Progresso**: Alertas quando vãos são iniciados ou concluídos
- 📥 **Importação Completa**: Confirmação quando novos dados são importados
- ⚙️ **Configuração Flexível**: Ativar/desativar notificações pelo painel admin
- 🧪 **Modo Teste**: Botão para testar funcionamento das notificações

### 🎯 Funcionalidades Anteriores (v2.0)

### 🎯 Priorização Automática
```javascript
// Vãos são automaticamente ordenados por urgência na importação
novosVaos.sort((a, b) => {
  const dataA = new Date(a.dataNecessidade);
  const dataB = new Date(b.dataNecessidade);
  return dataA.getTime() - dataB.getTime(); // Mais urgente primeiro
});
```

### 🔒 Segurança Aprimorada
- Remoção de credenciais da interface de login
- Descrições funcionais dos tipos de acesso
- Interface mais limpa e segura

### 🎨 Visual Renovado
- Logo CM integrado em todos os assets
- Nome atualizado: "CM Corte de Vegetação"
- Design moderno com gradientes verdes
- Interface mais intuitiva e profissional

## 🚀 Como Executar o Projeto

### 📋 Pré-requisitos

- ✅ **Node.js** 18+ instalado
- ✅ **Expo CLI** instalado: `npm install -g @expo/cli`
- ✅ **Expo Go** app no dispositivo móvel (para testes)
- ✅ **Android Studio** (para build nativo)

### 🔧 Instalação e Execução

1. **Clone e Configure**:
   ```powershell
   cd "c:\Users\Ana\Desktop\corte e poda\corte-poda-build"
   npm install
   ```

2. **Desenvolvimento com Expo**:
   ```powershell
   npx expo start
   ```

3. **Build Local (APK)**:
   ```powershell
   # Instalar dependências nativas
   npm install
   
   # Build para Android
   npx react-native run-android --variant=release
   ```

4. **Build com EAS (Recomendado)**:
   ```powershell
   # Configurar EAS
   npm install -g eas-cli
   eas login
   
   # Build Android
   eas build --platform android --profile production
   ```

### ⚡ Scripts Rápidos

- **🔥 Execução Rápida**: `executar-app.bat` (Windows)
- **📱 Build Nativo**: `build-nativo.bat`
- **☁️ Build Online**: `build-railway.bat`

## 📁 Estrutura do Projeto

```
corte-poda-build/
├── 📱 App.js                 # Componente principal (2500+ linhas)
├── ⚙️  app.json              # Configurações do Expo
├── 📦 package.json           # Dependências do projeto
├── 🎨 assets/                # Recursos visuais
│   ├── 🔷 icon.png           # Ícone principal (1024x1024)
│   ├── 🚀 splash.png         # Tela de abertura
│   ├── 🤖 adaptive-icon.png  # Ícone Android adaptativo
│   ├── 🌐 favicon.png        # Favicon web
│   └── 🔔 notification-icon.png # Ícone de notificação **(NOVO v2.1)**
├── 📱 android/               # Configurações Android nativas
├── 🔧 build-*.bat           # Scripts de build automatizados
├── 📄 eas.json              # Configurações EAS Build
└── 📚 *.md                  # Documentação completa
```

### 🔧 Configurações de Build

- **`eas.json`**: Perfis de build (preview, production)
- **`android/`**: Keystore e configurações nativas
- **`build-*.bat`**: Scripts automatizados para Windows

## 📱 Build para Produção

### 🎯 APK Local (Testado e Funcional)
```powershell
# Build local v2.1.1 - APK com ícones CM corrigidos
cd "c:\Users\Ana\Desktop\corte e poda\corte-poda-build"
npx react-native run-android --mode=release

# Arquivo gerado: android/app/build/outputs/apk/release/app-release.apk (61.3MB)
```

### ☁️ Build EAS (Online)
```powershell
# Build na nuvem com EAS
eas build --platform android --profile production
```

## 👥 Sistema de Acesso

### 🔐 Tipos de Usuário
- **👨‍💼 Usuário Operacional**: 
  - Gerenciar vãos e atualizar status
  - Visualizar relatórios
  - Sincronizar dados
  
- **🛠️ Administrador**: 
  - Acesso completo do usuário operacional
  - Importação de planilhas
  - Limpeza de dados
  - Configurações avançadas

### 🔑 Credenciais de Acesso
**⚠️ Para fins de desenvolvimento:**
- **Usuário**: `usuario` / `esul1234`
- **Admin**: `admin` / `eletro1234`

> **Nota de Segurança**: Na versão 2.0, as senhas não são mais exibidas na interface de login por questões de segurança.

## 📊 Histórico de Builds

### 🎯 Build Local Confirmado (v2.1.1)
- **Data**: 19 de agosto de 2025 - 21:40
- **Método**: React Native CLI com Gradle + Java 17
- **Resultado**: ✅ APK gerado (61.3MB) - Ícones CM Corrigidos
- **Compatibilidade**: Android 5.0+ (API 21+) - Expandida
- **Status**: ✅ Funcional em produção - Ícones CM implementados
- **Tempo de Build**: 2m 18s (361 tasks executadas)
- **Bundle**: 724 módulos, 17.9MB JavaScript
- **Instalação**: ✅ Sucesso no dispositivo SM-T225

### 🔧 Melhorias Implementadas v2.1.1
- ✅ **Assets Corrigidos**: Ícones CM profissionais gerados automaticamente
- ✅ **Problema Resolvido**: Eliminação dos quadrados vermelhos
- ✅ **Ícones Nativos**: Todos os tamanhos mipmap (mdpi, hdpi, xhdpi, xxhdpi, xxxhdpi)
- ✅ **Splash Screen**: Tela de abertura com logo CM centralizado
- ✅ **Java 17**: Configuração correta para Android Gradle Plugin
- ✅ **Build Otimizado**: 61.3MB com bundle JavaScript de 17.9MB
- ✅ **Instalação Validada**: Testado no dispositivo SM-T225

### ☁️ Builds EAS (GitHub Actions)
- **Total de Workflows**: 132+ execuções
- **Plataforma**: Android
- **Status**: Configurado e funcional

## 🔧 Solução de Problemas

### ❗ Erro Common: PowerShell && Operator
```powershell
# ❌ ERRO: cd "path" && command
# ✅ CORRETO: cd "path"; command

# Exemplo correto:
cd "c:\Users\Ana\Desktop\corte e poda\corte-poda-build"; npm start
```

### 📱 Problemas de Build
1. **Metro Bundler**: `npx expo start --clear`
2. **Cache Issues**: `npm start -- --reset-cache`
3. **Dependencies**: `rm -rf node_modules && npm install`

## 🆘 Suporte e Documentação

### 📚 Documentação Disponível
- `MELHORIAS_CONCLUIDAS.md` - Resumo das atualizações v2.0
- `ASSETS_ATUALIZADOS.md` - Especificações visuais
- `CONFIGURACAO_FINALIZADA.md` - Setup completo
- `BUILD_NATIVO.md` - Guia de build local

### 🚨 Reportar Problemas
Para problemas, bugs ou sugestões:
1. Verifique a documentação acima
2. Consulte os logs de build
3. Abra uma issue detalhada

---

## 🏆 Status do Projeto

**Versão**: 2.1.1 | **Status**: ✅ **PRODUÇÃO** - Ícones CM Funcionais  
**Última Atualização**: 19 de agosto de 2025 - 21:40  
**Desenvolvido para**: Gestão profissional de corte de vegetação  

### ✅ Funcionalidades Validadas
- ✅ Importação com priorização por data
- ✅ Interface de login segura
- ✅ Build local funcional (APK 61.3MB)
- ✅ **Ícones CM profissionais** **(CORRIGIDO v2.1.1)**
- ✅ **Splash screen CM** **(CORRIGIDO v2.1.1)**
- ✅ Sistema offline/online
- ✅ **Notificações push inteligentes** **(NOVO v2.1)**

**© 2025 CM Corte de Vegetação - Sistema Inteligente de Gestão**
