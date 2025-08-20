const fs = require('fs');
const path = require('path');

// Script para criar os assets do app com base na imagem fornecida
// A imagem CM será usada como base para icon.png, splash.png, etc.

console.log('🎨 Criando assets do aplicativo...');

// Configurações dos assets
const assetConfigs = {
  'icon.png': {
    description: 'Ícone principal do app (1024x1024)',
    content: `📱 Este será o ícone principal do aplicativo
🌿 Baseado no logo CM fornecido
📏 Tamanho: 1024x1024 pixels
🎨 Fundo: Verde (#2E7D32) com logo CM centralizado`
  },
  'splash.png': {
    description: 'Tela de abertura (1284x2778)',
    content: `🚀 Esta será a tela de abertura do aplicativo
🌿 Logo CM centralizado com fundo verde
📏 Tamanho: 1284x2778 pixels (iPhone 12 Pro Max)
🎨 Fundo gradiente verde com logo CM no centro`
  },
  'adaptive-icon.png': {
    description: 'Ícone adaptativo Android (1024x1024)',
    content: `🤖 Ícone adaptativo para Android
🌿 Logo CM sem fundo (transparente)
📏 Tamanho: 1024x1024 pixels
🎨 Apenas o logo CM, fundo será aplicado pelo sistema`
  },
  'favicon.png': {
    description: 'Favicon para web (32x32)',
    content: `🌐 Favicon para versão web
🌿 Logo CM reduzido
📏 Tamanho: 32x32 pixels
🎨 Logo CM simplificado para tamanho pequeno`
  }
};

// Criar arquivos de informação para cada asset
Object.entries(assetConfigs).forEach(([filename, config]) => {
  const infoPath = path.join(__dirname, 'assets', `${filename}.txt`);
  const content = `ASSET: ${filename}
DESCRIÇÃO: ${config.description}

INSTRUÇÕES PARA CRIAÇÃO:
${config.content}

BASEADO EM: Logo CM fornecido pelo usuário
DATA DE CRIAÇÃO: ${new Date().toLocaleDateString('pt-BR')}
PROJETO: Sistema de Controle de Corte de Matos v2.0

NOTA: Este arquivo contém as especificações para criar o asset real.
Para implementar, use a imagem CM fornecida como base e siga as dimensões especificadas.
`;

  try {
    fs.writeFileSync(infoPath, content, 'utf8');
    console.log(`✅ Criado: ${filename}.txt`);
  } catch (error) {
    console.error(`❌ Erro ao criar ${filename}.txt:`, error);
  }
});

console.log('\n🎉 Assets de informação criados com sucesso!');
console.log('\n📋 Próximos passos:');
console.log('1. Use a imagem CM fornecida como base');
console.log('2. Crie os arquivos PNG nas dimensões especificadas');
console.log('3. Substitua os arquivos existentes na pasta assets/');
console.log('4. Execute o build do aplicativo');

// Atualizar app.json com as configurações dos novos assets
const appJsonPath = path.join(__dirname, 'app.json');
try {
  const appJson = JSON.parse(fs.readFileSync(appJsonPath, 'utf8'));
  
  // Atualizar configurações
  appJson.expo.name = "CM Corte de Vegetação";
  appJson.expo.splash.backgroundColor = "#2E7D32";
  appJson.expo.android.adaptiveIcon.backgroundColor = "#2E7D32";
  
  fs.writeFileSync(appJsonPath, JSON.stringify(appJson, null, 2), 'utf8');
  console.log('✅ app.json atualizado com novas configurações');
  
} catch (error) {
  console.error('❌ Erro ao atualizar app.json:', error);
}
