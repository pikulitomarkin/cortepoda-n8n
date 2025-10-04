// services/ApiService.js
import { Platform } from 'react-native';

const API_URL = process.env.EXPO_PUBLIC_API_URL;
const API_KEY = process.env.EXPO_PUBLIC_API_KEY;

async function request(path, method = 'GET', body) {
  if (!API_URL) {
    console.warn('EXPO_PUBLIC_API_URL não configurada, modo offline');
    throw new Error('API_URL_NOT_CONFIGURED');
  }
  
  const url = `${API_URL}${path}`;
  const headers = {
    'Content-Type': 'application/json',
  };
  
  if (API_KEY) {
    headers['x-api-key'] = API_KEY;
  }

  try {
    const res = await fetch(url, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
      timeout: 10000, // 10 segundos
    });
    
    if (!res.ok) {
      const txt = await res.text().catch(() => '');
      throw new Error(`HTTP ${res.status}: ${txt}`);
    }
    
    return res.json();
  } catch (error) {
    console.error(`Erro na API ${method} ${path}:`, error.message);
    throw error;
  }
}

export const ApiService = {
  /**
   * Lista todos os vãos do sistema
   * @param {string} role - Papel do usuário ('admin' ou 'user')
   * @returns {Promise<{vaos: Array}>}
   */
  async listVaos(role = 'admin') {
    const response = await request('/vaos', 'GET');
    return response;
  },

  /**
   * Adiciona um novo vão
   * @param {Object} vao - Dados do vão {descricao, localizacao, area, dataNecessidade}
   * @param {string} user - Nome do usuário
   * @returns {Promise<{vao: Object}>}
   */
  async addVao(vao, user) {
    return request('/vaos/add', 'POST', { ...vao, user });
  },

  /**
   * Atualiza o status de um vão
   * @param {number|string} id - ID do vão
   * @param {string} status - Novo status ('pendente', 'iniciado', 'concluido')
   * @param {string} user - Nome do usuário
   * @returns {Promise<{vao: Object}>}
   */
  async updateStatus(id, status, user) {
    return request('/vaos/update', 'POST', { id, status, user });
  },

  /**
   * Limpa todos os dados (apenas admin)
   * @param {string} user - Nome do usuário
   * @returns {Promise<{cleared: boolean}>}
   */
  async clearData(user) {
    return request('/vaos/clear', 'POST', { user });
  },

  /**
   * Importa dados em lote (CSV ou JSON)
   * @param {Array|string} items - Array de objetos ou string CSV
   * @param {string} user - Nome do usuário
   * @param {string} action - Ação ('add' ou 'replace')
   * @returns {Promise<{imported: number, vaos: Array}>}
   */
  async importVaos(items, user, action = 'add') {
    return request('/vaos/import', 'POST', { items, user, action });
  },

  /**
   * Sincronização completa - busca dados do servidor
   * @param {string} role - Papel do usuário
   * @returns {Promise<{vaos: Array, serverTime: string}>}
   */
  async syncData(role = 'admin') {
    const response = await request('/vaos/sync', 'GET');
    return response;
  },

  /**
   * Testa conectividade com a API
   * @returns {Promise<boolean>}
   */
  async ping() {
    try {
      await request('/vaos/ping', 'GET');
      return true;
    } catch (error) {
      return false;
    }
  }
};

export default ApiService;