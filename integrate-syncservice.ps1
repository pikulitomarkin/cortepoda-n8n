# Script para atualizar SyncService.js
$syncServicePath = ".\services\StorageService.js"
$content = Get-Content $syncServicePath -Raw -Encoding UTF8

# Adicionar import do ApiService
$importPattern = "import \* as Network from 'expo-network';"
$newImport = "import * as Network from 'expo-network';
import { ApiService } from './ApiService';"

if ($content -notmatch "ApiService") {
    $content = $content -replace [regex]::Escape($importPattern), $newImport
    Write-Host "✅ Import do ApiService adicionado ao StorageService"
}

# Substituir a função simulateServerData
$oldSimulateServerData = @'
  // Simular dados do servidor
  async simulateServerData(userRole) {
    // Para admin, retornar dados base
    // Para user, retornar dados já importados pelo admin
    if (userRole === 'admin') {
      return [];
    } else {
      // Simular dados que o admin já importou
      return [
        {
          id: 1,
          descricao: 'Vão 1 - Entrada Principal',
          localizacao: 'Portão de Acesso',
          area: '120m²',
          dataNecessidade: '25/07/2025',
          status: 'pendente',
          dataInicio: null,
          dataConclusao: null,
          createdBy: 'Admin',
          createdAt: Date.now() - 24 * 60 * 60 * 1000 // 1 dia atrás
        },
        {
          id: 2,
          descricao: 'Vão 2 - Lateral Esquerda',
          localizacao: 'Lado da Rua Principal',
          area: '95m²',
          dataNecessidade: '28/07/2025',
          status: 'pendente',
          dataInicio: null,
          dataConclusao: null,
          createdBy: 'Admin',
          createdAt: Date.now() - 24 * 60 * 60 * 1000
        },
        {
          id: 3,
          descricao: 'Vão 3 - Área dos Fundos',
          localizacao: 'Fundo do Terreno',
          area: '200m²',
          dataNecessidade: '30/07/2025',
          status: 'pendente',
          dataInicio: null,
          dataConclusao: null,
          createdBy: 'Admin',
          createdAt: Date.now() - 24 * 60 * 60 * 1000
        }
      ];
    }
  },
'@

$newSimulateServerData = @'
  // Buscar dados reais da API n8n
  async simulateServerData(userRole) {
    try {
      const response = await ApiService.listVaos(userRole);
      return response?.vaos || [];
    } catch (error) {
      console.log('Erro ao buscar dados da API n8n:', error.message);
      // Fallback para dados de exemplo apenas se não conseguir conectar
      if (userRole === 'admin') {
        return [];
      } else {
        return [
          {
            id: 1,
            descricao: 'Vão 1 - Entrada Principal (Exemplo)',
            localizacao: 'Portão de Acesso',
            area: '120m²',
            dataNecessidade: '25/07/2025',
            status: 'pendente',
            dataInicio: null,
            dataConclusao: null,
            criadoPor: 'Admin',
            criadoEm: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
          }
        ];
      }
    }
  },
'@

$content = $content -replace [regex]::Escape($oldSimulateServerData), $newSimulateServerData

# Adicionar método para sincronizar mudanças pendentes
$recordChangePattern = "  async recordChange\(type, data, user\) {"
$newSyncPendingChanges = @'
  // Tentar enviar mudanças pendentes para a API
  async syncPendingChanges() {
    const pendingChanges = await this.loadPendingChanges();
    const synced = [];
    
    for (const change of pendingChanges) {
      try {
        switch (change.type) {
          case 'UPDATE_STATUS':
            await ApiService.updateStatus(change.itemId, change.status, change.user);
            synced.push(change.id);
            break;
          case 'ADD_ITEM':
            await ApiService.addVao(change.item, change.user);
            synced.push(change.id);
            break;
          default:
            break;
        }
      } catch (error) {
        console.log(`Erro ao sincronizar mudança ${change.type}:`, error.message);
      }
    }
    
    // Remover mudanças sincronizadas
    if (synced.length > 0) {
      const remaining = pendingChanges.filter(change => !synced.includes(change.id));
      await StorageService.savePendingChanges(remaining);
    }
    
    return synced.length;
  },

  async recordChange(type, data, user) {
'@

$content = $content -replace [regex]::Escape($recordChangePattern), $newSyncPendingChanges

# Salvar arquivo
Set-Content $syncServicePath -Value $content -Encoding UTF8
Write-Host "✅ SyncService atualizado para usar API n8n"