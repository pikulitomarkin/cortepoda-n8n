# Script para integrar ApiService no App.js
$appJsPath = ".\App.js"
$content = Get-Content $appJsPath -Raw -Encoding UTF8

# 1. Adicionar import do ApiService
$importPattern = "import \* as Notifications from 'expo-notifications';"
$newImport = "import * as Notifications from 'expo-notifications';
import { ApiService } from './services/ApiService';"

if ($content -notmatch "ApiService") {
    $content = $content -replace [regex]::Escape($importPattern), $newImport
    Write-Host "✅ Import do ApiService adicionado"
}

# 2. Modificar função adicionarVao para usar API
$oldAdicionarVao = @'
    const novosVaos = [...matos, vao];
    setMatos(novosVaos);
    salvarDados(novosVaos);
    setNovoVao({ descricao: '', localizacao: '', area: '', dataNecessidade: '' });
    setModalVisible(false);
    Alert.alert('Sucesso', 'Vão adicionado com sucesso!');
'@

$newAdicionarVao = @'
    const novosVaos = [...matos, vao];
    setMatos(novosVaos);
    salvarDados(novosVaos);
    
    // Tentar enviar para API n8n
    try {
      await ApiService.addVao(vao, usuario?.username || 'unknown');
      console.log('✅ Vão enviado para API n8n');
    } catch (error) {
      console.log('⚠️ Erro ao enviar para API (mantendo offline):', error.message);
    }
    
    setNovoVao({ descricao: '', localizacao: '', area: '', dataNecessidade: '' });
    setModalVisible(false);
    Alert.alert('Sucesso', 'Vão adicionado com sucesso!');
'@

$content = $content -replace [regex]::Escape($oldAdicionarVao), $newAdicionarVao

# 3. Modificar função alterarStatus para usar API
$oldAlterarStatus = @'
    setMatos(novosVaos);
    salvarDados(novosVaos);
  };
'@

$newAlterarStatus = @'
    setMatos(novosVaos);
    salvarDados(novosVaos);
    
    // Tentar enviar para API n8n
    try {
      await ApiService.updateStatus(id, novoStatus, usuario?.username || 'unknown');
      console.log('✅ Status enviado para API n8n');
    } catch (error) {
      console.log('⚠️ Erro ao enviar status para API (mantendo offline):', error.message);
    }
  };
'@

$content = $content -replace [regex]::Escape($oldAlterarStatus), $newAlterarStatus

# 4. Modificar função limparDadosImportados para usar API
$oldLimparDados = @'
              setMatos([]);
              await AsyncStorage.removeItem('matos');
'@

$newLimparDados = @'
              setMatos([]);
              await AsyncStorage.removeItem('matos');
              
              // Tentar limpar na API n8n
              try {
                await ApiService.clearData(usuario?.username || 'admin');
                console.log('✅ Dados limpos na API n8n');
              } catch (error) {
                console.log('⚠️ Erro ao limpar dados na API:', error.message);
              }
'@

$content = $content -replace [regex]::Escape($oldLimparDados), $newLimparDados

# 5. Adicionar sincronização automática na função carregarDados
$oldCarregarDados = @'
  const carregarDados = async () => {
    try {
      const dadosSalvos = await AsyncStorage.getItem('vaos');
      if (dadosSalvos) {
        setMatos(JSON.parse(dadosSalvos));
      } else {
        // Adicionar um vão de exemplo se não houver dados
        adicionarVaoExemplo();
      }
    } catch (erro) {
      console.log('Erro ao carregar dados:', erro);
      adicionarVaoExemplo();
    }
  };
'@

$newCarregarDados = @'
  const carregarDados = async () => {
    try {
      const dadosSalvos = await AsyncStorage.getItem('vaos');
      if (dadosSalvos) {
        setMatos(JSON.parse(dadosSalvos));
      } else {
        // Tentar sincronizar com API primeiro
        try {
          const apiData = await ApiService.listVaos(usuario?.tipo || 'admin');
          if (apiData?.vaos && apiData.vaos.length > 0) {
            setMatos(apiData.vaos);
            salvarDados(apiData.vaos);
            console.log('✅ Dados sincronizados da API n8n');
          } else {
            // Adicionar um vão de exemplo se não houver dados
            adicionarVaoExemplo();
          }
        } catch (error) {
          console.log('⚠️ Erro ao sincronizar com API, usando dados locais:', error.message);
          // Adicionar um vão de exemplo se não houver dados
          adicionarVaoExemplo();
        }
      }
    } catch (erro) {
      console.log('Erro ao carregar dados:', erro);
      adicionarVaoExemplo();
    }
  };
'@

$content = $content -replace [regex]::Escape($oldCarregarDados), $newCarregarDados

# Salvar arquivo
Set-Content $appJsPath -Value $content -Encoding UTF8
Write-Host "✅ Integrações do ApiService aplicadas ao App.js"