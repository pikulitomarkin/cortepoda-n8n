import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  Alert,
  ScrollView,
  Modal,
  TextInput,
  Platform,
  ActivityIndicator,
  KeyboardAvoidingView,
  Image
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { StatusBar } from 'expo-status-bar';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { LinearGradient } from 'expo-linear-gradient';
import * as Notifications from 'expo-notifications';
import { ApiService } from './services/ApiService';
import { ApiService } from './services/ApiService';

// ConfiguraÃ§Ã£o das notificaÃ§Ãµes
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

// Ignorar avisos especÃ­ficos para SDK 29
// ConfiguraÃ§Ã£o silenciosa - removido LogBox por compatibilidade com Hermes
// LogBox.ignoreLogs(['Require cycle:', 'AsyncStorage has been extracted']);

// UsuÃ¡rios prÃ©-definidos
const USUARIOS = {
  'usuario': { senha: 'esul1234', tipo: 'usuario' },
  'admin': { senha: 'eletro1234', tipo: 'admin' }
};

export default function App() {
  // Estado para controle de inicializaÃ§Ã£o
  const [isInitialized, setIsInitialized] = useState(false);
  const [user, setUser] = useState(null);
  const [matos, setMatos] = useState([]);
  const [totalItems, setTotalItems] = useState(0);
  const [completedItems, setCompletedItems] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  
  // Estados para autenticaÃ§Ã£o
  const [logado, setLogado] = useState(false);
  const [carregando, setCarregando] = useState(true);
  const [usuario, setUsuario] = useState(null);
  const [username, setUsername] = useState('');
  const [senha, setSenha] = useState('');
  const [erroLogin, setErroLogin] = useState('');
  
  // Estado para sincronizaÃ§Ã£o
  const [sincronizando, setSincronizando] = useState(false);
  const [conectado, setConectado] = useState(true);
  const [ultimaSincronizacao, setUltimaSincronizacao] = useState(null);
  const [sincronizacaoAutomaticaAtiva, setSincronizacaoAutomaticaAtiva] = useState(false);
  const [mostrarNotificacaoSync, setMostrarNotificacaoSync] = useState(false);
  
  // Estado para adicionar novo vÃ£o
  const [modalVisible, setModalVisible] = useState(false);
  const [novoVao, setNovoVao] = useState({
    descricao: '',
    localizacao: '',
    area: '',
    dataNecessidade: ''
  });
  
  // Estado para importaÃ§Ã£o de Excel
  const [importando, setImportando] = useState(false);

  // Estado para notificaÃ§Ãµes push
  const [expoPushToken, setExpoPushToken] = useState('');
  const [notificacoesAtivas, setNotificacoesAtivas] = useState(true);
  const [notificationListener, setNotificationListener] = useState(null);
  const [responseListener, setResponseListener] = useState(null);

  useEffect(() => {
    verificarLogin();
  }, []);

  // Configurar notificaÃ§Ãµes push
  useEffect(() => {
    configurarNotificacoesPush();
    
    // Cleanup dos listeners
    return () => {
      if (notificationListener) {
        Notifications.removeNotificationSubscription(notificationListener);
      }
      if (responseListener) {
        Notifications.removeNotificationSubscription(responseListener);
      }
    };
  }, []);

  useEffect(() => {
    const completed = matos.filter(item => item.status === 'concluido').length;
    setCompletedItems(completed);
    setTotalItems(matos.length);
  }, [matos]);

  // Verificar conectividade
  useEffect(() => {
    // Carregar Ãºltima data de sincronizaÃ§Ã£o
    AsyncStorage.getItem('ultimaSincronizacao').then(data => {
      if (data) setUltimaSincronizacao(data);
    });
    
    // Em um app real, usaria NetInfo para monitorar conectividade
    setConectado(true);
  }, []);

  // Verificar vÃ£os urgentes periodicamente
  useEffect(() => {
    if (!logado || !notificacoesAtivas) return;
    
    // Verificar imediatamente
    verificarVaosUrgentes();
    
    // Verificar a cada 4 horas
    const intervalo = setInterval(() => {
      verificarVaosUrgentes();
    }, 4 * 60 * 60 * 1000); // 4 horas
    
    return () => clearInterval(intervalo);
  }, [matos, logado, notificacoesAtivas]);

  // Verificar se todos os componentes estÃ£o inicializados
  useEffect(() => {
    try {
      // Verificar se todos os mÃ³dulos necessÃ¡rios estÃ£o disponÃ­veis
      if (Platform && 
          AsyncStorage && 
          DocumentPicker && 
          FileSystem && 
          Print && 
          Sharing) {
        setIsInitialized(true);
      }
    } catch (error) {
      console.error("Erro na inicializaÃ§Ã£o:", error);
      Alert.alert(
        "Erro na InicializaÃ§Ã£o",
        "Houve um problema ao inicializar o aplicativo. Por favor, reinicie o aplicativo."
      );
    }
  }, []);

  // Inicializar sincronizaÃ§Ã£o automÃ¡tica em tempo real
  useEffect(() => {
    if (!logado || !conectado) {
      setSincronizacaoAutomaticaAtiva(false);
      return;
    }

    setSincronizacaoAutomaticaAtiva(true);

    const intervalo = setInterval(async () => {
      if (conectado && logado) {
        try {
          // Mostra notificaÃ§Ã£o de sincronizaÃ§Ã£o
          setMostrarNotificacaoSync(true);
          
          // Simulando verificaÃ§Ã£o de mudanÃ§as no servidor
          const dadosServidor = await verificarMudancasServidor();
          if (dadosServidor && dadosServidor.length !== matos.length) {
            // Se houver mudanÃ§as, atualiza os dados locais
            setMatos(dadosServidor);
            await salvarDados(dadosServidor);
            
            const agora = new Date().toLocaleString('pt-BR');
            setUltimaSincronizacao(agora);
            await AsyncStorage.setItem('ultimaSincronizacao', agora);
          } else {
            // Atualiza apenas o timestamp de sincronizaÃ§Ã£o
            const agora = new Date().toLocaleString('pt-BR');
            setUltimaSincronizacao(agora);
            await AsyncStorage.setItem('ultimaSincronizacao', agora);
          }
          
          // Esconde notificaÃ§Ã£o apÃ³s 2 segundos
          setTimeout(() => {
            setMostrarNotificacaoSync(false);
          }, 2000);
          
        } catch (erro) {
          console.log('Erro na sincronizaÃ§Ã£o automÃ¡tica:', erro);
          setMostrarNotificacaoSync(false);
        }
      }
    }, 30000); // 30 segundos

    return () => {
      clearInterval(intervalo);
      setSincronizacaoAutomaticaAtiva(false);
    };
  }, [logado, conectado, matos]);

  // ===== FUNÃ‡Ã•ES DE NOTIFICAÃ‡Ã•ES PUSH =====
  
  // Configurar notificaÃ§Ãµes push
  const configurarNotificacoesPush = async () => {
    try {
      // Solicitar permissÃµes
      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;
      
      if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }
      
      if (finalStatus !== 'granted') {
        Alert.alert(
          'PermissÃ£o Negada',
          'Para receber notificaÃ§Ãµes sobre vÃ£os urgentes, Ã© necessÃ¡rio permitir o envio de notificaÃ§Ãµes.'
        );
        setNotificacoesAtivas(false);
        return;
      }
      
      // Obter token do Expo Push
      const token = (await Notifications.getExpoPushTokenAsync()).data;
      setExpoPushToken(token);
      console.log('ðŸ”” Token de notificaÃ§Ã£o:', token);
      
      // Configurar canal de notificaÃ§Ã£o para Android
      if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('default', {
          name: 'CM Corte de VegetaÃ§Ã£o',
          importance: Notifications.AndroidImportance.MAX,
          vibrationPattern: [0, 250, 250, 250],
          lightColor: '#2E7D32',
        });
      }
      
      // Configurar listeners
      const notificationListener = Notifications.addNotificationReceivedListener(notification => {
        console.log('ðŸ”” NotificaÃ§Ã£o recebida:', notification);
      });
      
      const responseListener = Notifications.addNotificationResponseReceivedListener(response => {
        console.log('ðŸ”” Resposta da notificaÃ§Ã£o:', response);
        // Aqui pode navegar para tela especÃ­fica baseado na notificaÃ§Ã£o
      });
      
      setNotificationListener(notificationListener);
      setResponseListener(responseListener);
      
    } catch (error) {
      console.error('âŒ Erro ao configurar notificaÃ§Ãµes:', error);
      setNotificacoesAtivas(false);
    }
  };
  
  // Enviar notificaÃ§Ã£o local
  const enviarNotificacaoLocal = async (titulo, corpo, dados = {}) => {
    if (!notificacoesAtivas) return;
    
    try {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: titulo,
          body: corpo,
          data: dados,
          sound: true,
          priority: Notifications.AndroidNotificationPriority.HIGH,
        },
        trigger: null, // Imediata
      });
    } catch (error) {
      console.error('âŒ Erro ao enviar notificaÃ§Ã£o:', error);
    }
  };
  
  // Notificar sobre vÃ£os urgentes
  const verificarVaosUrgentes = async () => {
    if (!notificacoesAtivas || !matos.length) return;
    
    const hoje = new Date();
    const vaosUrgentes = matos.filter(vao => {
      if (vao.status === 'concluido') return false;
      
      const dataNecessidade = new Date(vao.dataNecessidade);
      const diasRestantes = Math.ceil((dataNecessidade - hoje) / (1000 * 60 * 60 * 24));
      
      return diasRestantes <= 3 && diasRestantes >= 0; // PrÃ³ximos 3 dias
    });
    
    if (vaosUrgentes.length > 0) {
      const titulo = `âš ï¸ ${vaosUrgentes.length} VÃ£o(s) Urgente(s)`;
      const corpo = vaosUrgentes.length === 1 
        ? `"${vaosUrgentes[0].descricao}" vence em breve!`
        : `${vaosUrgentes.length} vÃ£os precisam de atenÃ§Ã£o urgente.`;
        
      await enviarNotificacaoLocal(titulo, corpo, { 
        tipo: 'urgente',
        vaos: vaosUrgentes.length 
      });
    }
  };

  // Verificar login existente
  const verificarLogin = async () => {
    try {
      const usuarioSalvo = await AsyncStorage.getItem('usuario');
      if (usuarioSalvo) {
        const dadosUsuario = JSON.parse(usuarioSalvo);
        setUsuario(dadosUsuario);
        setLogado(true);
        carregarDados();
      }
      
      // Carregar preferÃªncia de notificaÃ§Ãµes
      const notifSalva = await AsyncStorage.getItem('notificacoesAtivas');
      if (notifSalva !== null) {
        setNotificacoesAtivas(JSON.parse(notifSalva));
      }
      
    } catch (erro) {
      console.log('Erro ao verificar login:', erro);
    } finally {
      setCarregando(false);
    }
  };

  // Carregar dados locais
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
            console.log('âœ… Dados sincronizados da API n8n');
          } else {
            // Adicionar um vÃ£o de exemplo se nÃ£o houver dados
            adicionarVaoExemplo();
          }
        } catch (error) {
          console.log('âš ï¸ Erro ao sincronizar com API, usando dados locais:', error.message);
          // Adicionar um vÃ£o de exemplo se nÃ£o houver dados
          adicionarVaoExemplo();
        }
      }
    } catch (erro) {
      console.log('Erro ao carregar dados:', erro);
      adicionarVaoExemplo();
    }
  };

  // Salvar dados localmente
  const salvarDados = async (dadosVaos) => {
    try {
      await AsyncStorage.setItem('vaos', JSON.stringify(dadosVaos));
    } catch (erro) {
      console.log('Erro ao salvar dados:', erro);
    }
  };

  // Login de usuÃ¡rio
  const fazerLogin = () => {
    setErroLogin('');
    
    if (!username.trim() || !senha.trim()) {
      setErroLogin('Preencha todos os campos');
      return;
    }
    
    const usuarioEncontrado = USUARIOS[username];
    
    if (!usuarioEncontrado || usuarioEncontrado.senha !== senha) {
      setErroLogin('UsuÃ¡rio ou senha incorretos');
      return;
    }
    
    const dadosUsuario = {
      username: username,
      tipo: usuarioEncontrado.tipo
    };
    
    setUsuario(dadosUsuario);
    AsyncStorage.setItem('usuario', JSON.stringify(dadosUsuario));
    setLogado(true);
    carregarDados();
  };

  // Logout
  const fazerLogout = async () => {
    await AsyncStorage.removeItem('usuario');
    setUsuario(null);
    setLogado(false);
    setSenha('');
    setUsername('');
  };

  // FunÃ§Ã£o para importar planilha Excel
  const importExcel = async () => {
    if (!isAdmin()) {
      Alert.alert('Acesso Negado', 'Apenas administradores podem importar planilhas.');
      return;
    }
    
    setImportando(true);
    
    try {
      // Selecionar arquivo CSV
      const result = await DocumentPicker.getDocumentAsync({
        type: ['text/csv', 'text/comma-separated-values', 'application/csv', 'text/plain'],
        copyToCacheDirectory: true
      });
      
      if (result.canceled) {
        setImportando(false);
        return;
      }
      
      // Ler o arquivo como texto
      const fileUri = result.assets[0].uri;
      const fileContent = await FileSystem.readAsStringAsync(fileUri, {
        encoding: FileSystem.EncodingType.UTF8
      });
      
      // Processar CSV
      const lines = fileContent.split(/\r?\n/).filter(line => line.trim());
      
      if (lines.length < 2) {
        Alert.alert('Arquivo InvÃ¡lido', 'O arquivo deve conter pelo menos uma linha de cabeÃ§alho e uma linha de dados.');
        setImportando(false);
        return;
      }
      
      // Detectar separador (vÃ­rgula ou ponto e vÃ­rgula)
      const header = lines[0];
      const separator = header.includes(';') ? ';' : ',';
      
      // Processar dados
      const jsonData = [];
      for (let i = 1; i < lines.length; i++) {
        const valores = lines[i].split(separator).map(v => v.trim().replace(/['"]/g, ''));
        
        if (valores.length >= 3) {
          jsonData.push({
            Descricao: valores[0] || `VÃ£o ${i}`,
            Localizacao: valores[1] || 'NÃ£o informado',
            Area: valores[2] || '0mÂ²',
            DataNecessidade: valores[3] || new Date().toISOString().split('T')[0]
          });
        }
      }
      
      if (jsonData.length === 0) {
        Alert.alert('Nenhum Dado VÃ¡lido', 'NÃ£o foi possÃ­vel processar nenhum item do arquivo.');
        setImportando(false);
        return;
      }
      
      // Mapear dados da planilha para o formato do app
      const novosVaos = jsonData.map((linha, index) => ({
        id: Date.now() + index,
        descricao: linha.Descricao || 'Sem descriÃ§Ã£o',
        localizacao: linha.Localizacao || 'Local nÃ£o especificado',
        area: linha.Area || '0mÂ²',
        dataNecessidade: processarDataBrasileira(linha.DataNecessidade || ''),
        status: 'pendente',
        dataInicio: null,
        dataConclusao: null,
        atualizadoPor: null
      }));

      // âœ¨ NOVA FUNCIONALIDADE: Ordenar vÃ£os por prioridade de data de vencimento
      novosVaos.sort((a, b) => {
        const dataA = new Date(a.dataNecessidade);
        const dataB = new Date(b.dataNecessidade);
        
        // Verificar datas vÃ¡lidas
        if (isNaN(dataA.getTime()) && isNaN(dataB.getTime())) return 0;
        if (isNaN(dataA.getTime())) return 1; // Datas invÃ¡lidas vÃ£o para o final
        if (isNaN(dataB.getTime())) return -1;
        
        // Ordenar por data de vencimento (mais urgente primeiro)
        return dataA.getTime() - dataB.getTime();
      });
      
      // Atualizar a lista
      setMatos(novosVaos);
      salvarDados(novosVaos);
      
      // NotificaÃ§Ã£o sobre importaÃ§Ã£o
      if (notificacoesAtivas) {
        await enviarNotificacaoLocal(
          'ðŸ“Š ImportaÃ§Ã£o ConcluÃ­da',
          `${novosVaos.length} vÃ£os foram importados e organizados por prioridade`,
          {
            tipo: 'importacao',
            quantidade: novosVaos.length
          }
        );
      }
      
      Alert.alert(
        'ImportaÃ§Ã£o ConcluÃ­da', 
        `${novosVaos.length} vÃ£os foram importados com sucesso.`
      );
      
    } catch (erro) {
      console.log('Erro ao importar Excel:', erro);
      Alert.alert(
        'Erro na ImportaÃ§Ã£o', 
        'NÃ£o foi possÃ­vel importar a planilha. Verifique o formato do arquivo.'
      );
    } finally {
      setImportando(false);
    }
  };
  
  // FunÃ§Ã£o para gerar relatÃ³rio PDF
  const gerarRelatorio = async () => {
    try {
      // Dados para o relatÃ³rio
      const stats = contarStatus();
      const hoje = new Date().toLocaleDateString();
      
      // Gerar HTML para o PDF
      const html = `
        <html>
        <head>
          <style>
            body { font-family: 'Helvetica', sans-serif; color: #333; padding: 20px; }
            h1 { color: #2E7D32; text-align: center; }
            .header { text-align: center; margin-bottom: 30px; }
            .stats { display: flex; justify-content: space-around; margin: 20px 0; }
            .stat-box { text-align: center; padding: 10px; }
            .stat-number { font-size: 24px; font-weight: bold; }
            .table { width: 100%; border-collapse: collapse; margin-top: 20px; }
            .table th, .table td { border: 1px solid #ddd; padding: 12px; text-align: left; }
            .table th { background-color: #f5f5f5; }
            .footer { margin-top: 30px; text-align: center; font-size: 12px; color: #666; }
            .pendente { color: #9E9E9E; }
            .iniciado { color: #FF9800; }
            .concluido { color: #4CAF50; }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>ðŸŒ¿ RelatÃ³rio de Corte de Matos</h1>
            <p>Gerado em ${hoje} por ${usuario.username}</p>
          </div>
          
          <div class="stats">
            <div class="stat-box">
              <div class="stat-number">${stats.pendentes}</div>
              <div>Pendentes</div>
            </div>
            <div class="stat-box">
              <div class="stat-number" style="color: #FF9800">${stats.iniciados}</div>
              <div>Iniciados</div>
            </div>
            <div class="stat-box">
              <div class="stat-number" style="color: #4CAF50">${stats.concluidos}</div>
              <div>ConcluÃ­dos</div>
            </div>
          </div>
          
          <h2>Detalhes dos VÃ£os</h2>
          <table class="table">
            <tr>
              <th>DescriÃ§Ã£o</th>
              <th>LocalizaÃ§Ã£o</th>
              <th>Ãrea</th>
              <th>Prazo</th>
              <th>Status</th>
              <th>Iniciado em</th>
              <th>ConcluÃ­do em</th>
            </tr>
            ${matos.map(vao => `
              <tr>
                <td>${vao.descricao}</td>
                <td>${vao.localizacao}</td>
                <td>${vao.area}</td>
                <td>${formatarDataParaExibicao(vao.dataNecessidade)}</td>
                <td class="${vao.status}">${vao.status.toUpperCase()}</td>
                <td>${vao.dataInicio || '-'}</td>
                <td>${vao.dataConclusao || '-'}</td>
              </tr>
            `).join('')}
          </table>
          
          <div class="footer">
            <p>Sistema de GestÃ£o de Corte de Matos v1.1 - Total: ${matos.length} vÃ£os</p>
          </div>
        </body>
        </html>
      `;
      
      // Gerar o PDF
      const { uri } = await Print.printToFileAsync({ html });
      
      // Compartilhar o arquivo
      await Sharing.shareAsync(uri, {
        mimeType: 'application/pdf',
        dialogTitle: 'Compartilhar RelatÃ³rio',
        UTI: 'com.adobe.pdf'
      });
      
    } catch (erro) {
      console.log('Erro ao gerar relatÃ³rio:', erro);
      Alert.alert(
        'Erro', 
        'NÃ£o foi possÃ­vel gerar o relatÃ³rio. Tente novamente.'
      );
    }
  };

  // FunÃ§Ã£o para sincronizaÃ§Ã£o em tempo real
  const iniciarSincronizacaoTempoReal = () => {
    // Simula sincronizaÃ§Ã£o automÃ¡tica a cada 30 segundos
    const intervalo = setInterval(async () => {
      if (conectado && logado) {
        try {
          // Simulando verificaÃ§Ã£o de mudanÃ§as no servidor
          const dadosServidor = await verificarMudancasServidor();
          if (dadosServidor && dadosServidor.length !== matos.length) {
            // Se houver mudanÃ§as, atualiza os dados locais
            setMatos(dadosServidor);
            await salvarDados(dadosServidor);
            
            const agora = new Date().toLocaleString('pt-BR');
            setUltimaSincronizacao(agora);
            await AsyncStorage.setItem('ultimaSincronizacao', agora);
          }
        } catch (erro) {
          console.log('Erro na sincronizaÃ§Ã£o automÃ¡tica:', erro);
        }
      }
    }, 30000); // 30 segundos

    return intervalo;
  };

  // Simula verificaÃ§Ã£o de mudanÃ§as no servidor
  const verificarMudancasServidor = async () => {
    // Em uma aplicaÃ§Ã£o real, aqui seria uma chamada HTTP para sua API
    return new Promise((resolve) => {
      setTimeout(() => {
        // Retorna os dados atuais para simular que nÃ£o hÃ¡ mudanÃ§as
        resolve(matos);
      }, 500);
    });
  };

  // FunÃ§Ã£o para sincronizar dados manualmente
  const sincronizarDados = async () => {
    if (!conectado) {
      Alert.alert('Sem conexÃ£o', 'VocÃª precisa estar conectado Ã  internet para sincronizar.');
      return;
    }
    
    setSincronizando(true);
    
    try {
      // Simulando envio dos dados para o servidor
      await enviarDadosParaServidor(matos);
      
      // Simulando recebimento de dados atualizados do servidor
      const dadosAtualizados = await verificarMudancasServidor();
      
      // Atualiza os dados locais com os dados do servidor
      if (dadosAtualizados) {
        setMatos(dadosAtualizados);
        await salvarDados(dadosAtualizados);
      }
      
      const agora = new Date().toLocaleString('pt-BR');
      setUltimaSincronizacao(agora);
      await AsyncStorage.setItem('ultimaSincronizacao', agora);
      
      Alert.alert('Sucesso', 'Dados sincronizados com sucesso!');
    } catch (erro) {
      Alert.alert('Erro', 'Erro ao sincronizar dados. Tente novamente.');
      console.log('Erro na sincronizaÃ§Ã£o:', erro);
    } finally {
      setSincronizando(false);
    }
  };

  // Simula envio de dados para o servidor
  const enviarDadosParaServidor = async (dados) => {
    return new Promise((resolve) => {
      setTimeout(() => {
        console.log('Dados enviados para o servidor:', dados.length, 'vÃ£os');
        resolve(true);
      }, 1000);
    });
  };

  // FunÃ§Ã£o para limpar todos os dados importados (apenas admin)
  const limparDadosImportados = () => {
    if (!isAdmin()) {
      Alert.alert('Acesso Negado', 'Apenas administradores podem limpar os dados.');
      return;
    }

    Alert.alert(
      'âš ï¸ ConfirmaÃ§Ã£o',
      'Esta aÃ§Ã£o irÃ¡ remover TODOS os vÃ£os importados e nÃ£o pode ser desfeita.\n\nDeseja continuar?',
      [
        {
          text: 'Cancelar',
          style: 'cancel'
        },
        {
          text: 'Sim, Limpar Tudo',
          style: 'destructive',
          onPress: async () => {
            try {
              // Limpa os dados locais
              setMatos([]);
              await AsyncStorage.removeItem('matos');
              
              // Tentar limpar na API n8n
              try {
                await ApiService.clearData(usuario?.username || 'admin');
                console.log('âœ… Dados limpos na API n8n');
              } catch (error) {
                console.log('âš ï¸ Erro ao limpar dados na API:', error.message);
              }
              
              // Atualiza a Ãºltima sincronizaÃ§Ã£o
              const agora = new Date().toLocaleString('pt-BR');
              setUltimaSincronizacao(agora);
              await AsyncStorage.setItem('ultimaSincronizacao', agora);
              
              Alert.alert(
                'âœ… Sucesso',
                'Todos os dados foram removidos com sucesso!',
                [{ text: 'OK' }]
              );
            } catch (erro) {
              console.log('Erro ao limpar dados:', erro);
              Alert.alert('Erro', 'NÃ£o foi possÃ­vel limpar os dados. Tente novamente.');
            }
          }
        }
      ]
    );
  };

  const adicionarVaoExemplo = () => {
    const exemplo = {
      id: Date.now(),
      descricao: 'Corte VÃ£o Principal - Linha A',
      localizacao: 'Setor Norte - KM 15',
      area: '150mÂ²',
      dataNecessidade: '2025-02-15',
      status: 'pendente',
      dataInicio: null,
      dataConclusao: null,
      atualizadoPor: null
    };
    const novosVaos = [exemplo];
    setMatos(novosVaos);
    salvarDados(novosVaos);
    
    // Tentar enviar para API n8n
    try {
      await ApiService.updateStatus(id, novoStatus, usuario?.username || 'unknown');
      console.log('âœ… Status enviado para API n8n');
    } catch (error) {
      console.log('âš ï¸ Erro ao enviar status para API (mantendo offline):', error.message);
    }
  };
  
  const adicionarVao = () => {
    if (!novoVao.descricao.trim()) {
      Alert.alert('Erro', 'DescriÃ§Ã£o Ã© obrigatÃ³ria');
      return;
    }
    
    const vao = {
      id: Date.now(),
      ...novoVao,
      dataNecessidade: processarDataBrasileira(novoVao.dataNecessidade), // Processa a data antes de salvar
      status: 'pendente',
      dataInicio: null,
      dataConclusao: null,
      atualizadoPor: null
    };
    
    const novosVaos = [...matos, vao];
    setMatos(novosVaos);
    salvarDados(novosVaos);
    
    // Tentar enviar para API n8n
    try {
      await ApiService.addVao(vao, usuario?.username || 'unknown');
      console.log('âœ… VÃ£o enviado para API n8n');
    } catch (error) {
      console.log('âš ï¸ Erro ao enviar para API (mantendo offline):', error.message);
    }
    
    setNovoVao({ descricao: '', localizacao: '', area: '', dataNecessidade: '' });
    setModalVisible(false);
    Alert.alert('Sucesso', 'VÃ£o adicionado com sucesso!');
  };
  
  const alterarStatus = (id, novoStatus) => {
    const vaoAlterado = matos.find(vao => vao.id === id);
    const novosVaos = matos.map(vao => {
      if (vao.id === id) {
        const agora = new Date();
        const dataHoraCompleta = agora.toLocaleString('pt-BR', {
          day: '2-digit',
          month: '2-digit',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit'
        });
        
        return {
          ...vao,
          status: novoStatus,
          dataInicio: novoStatus === 'iniciado' ? dataHoraCompleta : vao.dataInicio,
          dataConclusao: novoStatus === 'concluido' ? dataHoraCompleta : vao.dataConclusao,
          atualizadoPor: usuario.username
        };
      }
      return vao;
    });
    
    // Enviar notificaÃ§Ã£o sobre mudanÃ§a de status
    if (vaoAlterado && notificacoesAtivas) {
      let titulo, corpo;
      switch (novoStatus) {
        case 'iniciado':
          titulo = 'ðŸš€ VÃ£o Iniciado';
          corpo = `Trabalho iniciado em "${vaoAlterado.descricao}"`;
          break;
        case 'concluido':
          titulo = 'âœ… VÃ£o ConcluÃ­do';
          corpo = `"${vaoAlterado.descricao}" foi finalizado com sucesso!`;
          break;
        default:
          titulo = 'ðŸ“‹ Status Atualizado';
          corpo = `"${vaoAlterado.descricao}" - Status: ${novoStatus}`;
      }
      
      enviarNotificacaoLocal(titulo, corpo, {
        tipo: 'status_alterado',
        vaoId: id,
        novoStatus: novoStatus
      });
    }
    
    setMatos(novosVaos);
    salvarDados(novosVaos);
    
    // Tentar enviar para API n8n
    try {
      await ApiService.updateStatus(id, novoStatus, usuario?.username || 'unknown');
      console.log('âœ… Status enviado para API n8n');
    } catch (error) {
      console.log('âš ï¸ Erro ao enviar status para API (mantendo offline):', error.message);
    }
  };
  
  const getCorStatus = (status) => {
    switch(status) {
      case 'pendente': return '#9E9E9E';
      case 'iniciado': return '#FF9800';
      case 'concluido': return '#4CAF50';
      default: return '#9E9E9E';
    }
  };
  
  const getStatusIcon = (vao) => {
    const hoje = new Date();
    const dataNecessidade = new Date(vao.dataNecessidade);
    const diasRestantes = Math.ceil((dataNecessidade - hoje) / (1000 * 60 * 60 * 24));
    
    if (vao.status === 'concluido') return 'âœ…';
    if (diasRestantes < 0) return 'âš ï¸'; // Atrasado
    if (diasRestantes <= 7) return 'ðŸ•'; // Urgente
    return 'ðŸ“…'; // Normal
  };
  
  const contarStatus = () => {
    const pendentes = matos.filter(v => v.status === 'pendente').length;
    const iniciados = matos.filter(v => v.status === 'iniciado').length;
    const concluidos = matos.filter(v => v.status === 'concluido').length;
    return { pendentes, iniciados, concluidos };
  };
  
  // FunÃ§Ã£o para processar datas brasileiras de entrada
  const processarDataBrasileira = (dataString) => {
    if (!dataString) return new Date().toISOString().split('T')[0];
    
    // Remove espaÃ§os extras
    const dataLimpa = dataString.trim();
    
    // Se jÃ¡ estÃ¡ no formato ISO (YYYY-MM-DD), retorna como estÃ¡
    if (/^\d{4}-\d{2}-\d{2}$/.test(dataLimpa)) {
      return dataLimpa;
    }
    
    // Se estÃ¡ no formato brasileiro (DD/MM/YYYY ou DD/MM/YY)
    if (/^\d{1,2}\/\d{1,2}\/\d{2,4}$/.test(dataLimpa)) {
      const [dia, mes, ano] = dataLimpa.split('/');
      const anoCompleto = ano.length === 2 ? `20${ano}` : ano;
      return `${anoCompleto}-${mes.padStart(2, '0')}-${dia.padStart(2, '0')}`;
    }
    
    // Se estÃ¡ no formato DD-MM-YYYY
    if (/^\d{1,2}-\d{1,2}-\d{2,4}$/.test(dataLimpa)) {
      const [dia, mes, ano] = dataLimpa.split('-');
      const anoCompleto = ano.length === 2 ? `20${ano}` : ano;
      return `${anoCompleto}-${mes.padStart(2, '0')}-${dia.padStart(2, '0')}`;
    }
    
    // Tenta fazer parsing direto
    try {
      const data = new Date(dataLimpa);
      if (!isNaN(data.getTime())) {
        return data.toISOString().split('T')[0];
      }
    } catch (error) {
      console.log('Erro ao processar data:', dataLimpa, error);
    }
    
    // Se nÃ£o conseguiu processar, retorna data atual
    return new Date().toISOString().split('T')[0];
  };
  
  // FunÃ§Ã£o para formatar data para exibiÃ§Ã£o (formato brasileiro)
  const formatarDataParaExibicao = (dataString) => {
    if (!dataString) return 'Data nÃ£o informada';
    
    try {
      // Se a data estÃ¡ no formato ISO (YYYY-MM-DD)
      if (/^\d{4}-\d{2}-\d{2}$/.test(dataString)) {
        const [ano, mes, dia] = dataString.split('-');
        return `${dia}/${mes}/${ano}`;
      }
      
      // Se a data jÃ¡ estÃ¡ no formato brasileiro
      if (/^\d{1,2}\/\d{1,2}\/\d{2,4}$/.test(dataString)) {
        return dataString;
      }
      
      // Tenta converter usando Date() se for outro formato
      const data = new Date(dataString);
      if (!isNaN(data.getTime())) {
        return data.toLocaleDateString('pt-BR');
      }
      
      return 'Data invÃ¡lida';
    } catch (error) {
      console.log('Erro ao formatar data:', dataString, error);
      return 'Data invÃ¡lida';
    }
  };

  // Alternar estado das notificaÃ§Ãµes
  const toggleNotificacoes = async () => {
    try {
      const novoEstado = !notificacoesAtivas;
      
      // Salvar preferÃªncia
      await AsyncStorage.setItem('notificacoesAtivas', JSON.stringify(novoEstado));
      
      if (novoEstado) {
        // Reconfigurar notificaÃ§Ãµes se ativadas
        await configurarNotificacoesPush();
        await enviarNotificacaoLocal(
          'ðŸ”” NotificaÃ§Ãµes Ativadas',
          'VocÃª receberÃ¡ alertas sobre vÃ£os urgentes e atualizaÃ§Ãµes importantes.'
        );
      }
      
      // Atualizar estado apenas apÃ³s sucesso
      setNotificacoesAtivas(novoEstado);
      
      Alert.alert(
        'ConfiguraÃ§Ã£o Atualizada',
        `NotificaÃ§Ãµes ${novoEstado ? 'ativadas' : 'desativadas'} com sucesso.`
      );
      
    } catch (error) {
      console.error('Erro ao alterar notificaÃ§Ãµes:', error);
      Alert.alert('Erro', 'NÃ£o foi possÃ­vel alterar as configuraÃ§Ãµes de notificaÃ§Ã£o.');
    }
  };

  // Verificar se Ã© admin
  const isAdmin = () => {
    return usuario && usuario.tipo === 'admin';
  };
  
  // Se estiver carregando, mostrar spinner
  if (carregando) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar style="light" backgroundColor="#2E7D32" />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#4CAF50" />
          <Text style={styles.loadingText}>Carregando...</Text>
        </View>
      </SafeAreaView>
    );
  }
  
  // Se nÃ£o estiver logado, mostrar tela de login
  if (!logado) {
    return (
      <SafeAreaView style={styles.loginSafeArea}>
        <StatusBar style="light" backgroundColor="#1B5E20" />
        
        {/* Fundo com gradiente */}
        <LinearGradient
          colors={['#1B5E20', '#2E7D32', '#388E3C']}
          style={styles.loginGradientBackground}
        >
          <KeyboardAvoidingView 
            behavior={Platform.OS === "ios" ? "padding" : "height"}
            style={styles.loginKeyboardContainer}
          >
            <View style={styles.loginContentContainer}>
              
              {/* Header com logo e tÃ­tulo */}
              <View style={styles.loginHeaderSection}>
                <View style={styles.logoContainer}>
                  <LinearGradient
                    colors={['#4CAF50', '#66BB6A']}
                    style={styles.logoCircle}
                  >
                    <Text style={styles.logoIcon}>ðŸŒ¿</Text>
                  </LinearGradient>
                </View>
                
                <Text style={styles.appTitle}>Corte de Matos</Text>
                <Text style={styles.appSubtitle}>Sistema Inteligente de GestÃ£o</Text>
                <View style={styles.titleUnderline} />
              </View>
              
              {/* FormulÃ¡rio de login */}
              <View style={styles.loginFormCard}>
                <View style={styles.loginFormHeader}>
                  <Text style={styles.loginFormTitle}>Acesso ao Sistema</Text>
                  <Text style={styles.loginFormSubtitle}>Entre com suas credenciais</Text>
                </View>
                
                {erroLogin ? (
                  <View style={styles.errorContainer}>
                    <Text style={styles.errorIcon}>âš ï¸</Text>
                    <Text style={styles.errorText}>{erroLogin}</Text>
                  </View>
                ) : null}
                
                {/* Campo UsuÃ¡rio */}
                <View style={styles.inputContainer}>
                  <View style={styles.inputIconContainer}>
                    <Text style={styles.inputIcon}>ðŸ‘¤</Text>
                  </View>
                  <TextInput
                    style={styles.modernInput}
                    placeholder="Nome de usuÃ¡rio"
                    placeholderTextColor="#9E9E9E"
                    value={username}
                    onChangeText={setUsername}
                    autoCapitalize="none"
                  />
                </View>
                
                {/* Campo Senha */}
                <View style={styles.inputContainer}>
                  <View style={styles.inputIconContainer}>
                    <Text style={styles.inputIcon}>ðŸ”’</Text>
                  </View>
                  <TextInput
                    style={styles.modernInput}
                    placeholder="Senha"
                    placeholderTextColor="#9E9E9E"
                    value={senha}
                    onChangeText={setSenha}
                    secureTextEntry={true}
                  />
                </View>
                
                {/* BotÃ£o de Login */}
                <TouchableOpacity 
                  style={styles.modernLoginButton} 
                  onPress={fazerLogin}
                  activeOpacity={0.8}
                >
                  <LinearGradient
                    colors={['#4CAF50', '#66BB6A']}
                    style={styles.loginButtonGradient}
                  >
                    <Text style={styles.modernLoginButtonText}>
                      {carregando ? 'â³ Entrando...' : 'ðŸš€ Entrar'}
                    </Text>
                  </LinearGradient>
                </TouchableOpacity>
                
                {/* InformaÃ§Ãµes de acesso - SEM SENHAS */}
                <View style={styles.loginInfoSection}>
                  <View style={styles.divider}>
                    <View style={styles.dividerLine} />
                    <Text style={styles.dividerText}>Tipos de Acesso</Text>
                    <View style={styles.dividerLine} />
                  </View>
                  
                  <View style={styles.credentialsContainer}>
                    <View style={styles.credentialItem}>
                      <Text style={styles.credentialLabel}>ðŸ‘¨â€ðŸ’¼ UsuÃ¡rio Operacional:</Text>
                      <Text style={styles.credentialDescription}>Gerenciar vÃ£os e atualizar status</Text>
                    </View>
                    
                    <View style={styles.credentialItem}>
                      <Text style={styles.credentialLabel}>ðŸ› ï¸ Administrador:</Text>
                      <Text style={styles.credentialDescription}>Acesso completo e importaÃ§Ã£o de dados</Text>
                    </View>
                  </View>
                </View>
              </View>
              
              {/* Footer */}
              <View style={styles.loginFooter}>
                <Text style={styles.footerText}>
                  Â© 2025 Sistema de Controle de Corte de Matos
                </Text>
                <Text style={styles.footerSubtext}>
                  VersÃ£o 2.0 â€¢ Desenvolvido com â¤ï¸
                </Text>
              </View>
              
            </View>
          </KeyboardAvoidingView>
        </LinearGradient>
      </SafeAreaView>
    );
  }
  
  // UsuÃ¡rio logado - mostrar interface principal
  const stats = contarStatus();
  
  return (
    <>
      {isInitialized ? (
        <SafeAreaView style={styles.mainContainer}>
          <StatusBar style="light" backgroundColor="#1B5E20" />
          
          <ScrollView 
            style={styles.mainScrollView}
            showsVerticalScrollIndicator={false}
            bounces={true}
          >
          
          {/* Header Moderno */}
          <LinearGradient
            colors={['#1B5E20', '#2E7D32']}
            style={styles.modernHeader}
          >
            <View style={styles.headerContent}>
              <View style={styles.headerLeft}>
                <View style={styles.profileContainer}>
                  <LinearGradient
                    colors={['#4CAF50', '#66BB6A']}
                    style={styles.profileAvatar}
                  >
                    <Text style={styles.profileIcon}>
                      {usuario.tipo === 'admin' ? 'ðŸ‘¨â€ðŸ’¼' : 'ðŸ‘¤'}
                    </Text>
                  </LinearGradient>
                  <View style={styles.profileInfo}>
                    <Text style={styles.welcomeText}>OlÃ¡!</Text>
                    <Text style={styles.usernameText}>{usuario.username}</Text>
                    <View style={styles.roleContainer}>
                      <Text style={styles.roleText}>
                        {usuario.tipo === 'admin' ? 'ðŸ› ï¸ Administrador' : 'âš¡ Operador'}
                      </Text>
                    </View>
                  </View>
                </View>
              </View>
              
              <TouchableOpacity style={styles.modernLogoutButton} onPress={fazerLogout}>
                <LinearGradient
                  colors={['#F44336', '#E57373']}
                  style={styles.logoutGradient}
                >
                  <Text style={styles.logoutIcon}>ðŸšª</Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>
            
            {/* Status Bar */}
            <View style={styles.statusBar}>
              <View style={styles.connectionStatus}>
                <View style={[styles.statusDot, { backgroundColor: conectado ? '#4CAF50' : '#F44336' }]} />
                <Text style={styles.statusText}>
                  {conectado ? 'Online' : 'Offline'}
                </Text>
                {sincronizacaoAutomaticaAtiva && (
                  <View style={styles.realTimeBadge}>
                    <Text style={styles.realTimeBadgeText}>Auto Sync</Text>
                  </View>
                )}
                {ultimaSincronizacao && (
                  <Text style={styles.lastSyncText}>
                    â€¢ Sync: {ultimaSincronizacao.split(' ')[1]}
                  </Text>
                )}
                {sincronizacaoAutomaticaAtiva && (
                  <View style={styles.lastAutoSyncContainer}>
                    <Text style={styles.lastAutoSyncIcon}>ðŸ”„</Text>
                    <Text style={styles.lastAutoSyncText}>SincronizaÃ§Ã£o ativa</Text>
                  </View>
                )}
              </View>
              
              <TouchableOpacity 
                style={styles.modernSyncButton} 
                onPress={sincronizarDados}
                disabled={sincronizando}
              >
                {sincronizacaoAutomaticaAtiva && <View style={styles.autoSyncIndicator} />}
                {sincronizando ? (
                  <ActivityIndicator size="small" color="white" />
                ) : (
                  <>
                    <Text style={styles.syncIcon}>ðŸ”„</Text>
                    <Text style={styles.syncText}>Sync</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          </LinearGradient>
          
          {/* Dashboard de EstatÃ­sticas */}
          <View style={styles.dashboardContainer}>
            <Text style={styles.dashboardTitle}>ðŸ“Š Painel de Controle</Text>
            
            {/* Indicador de SincronizaÃ§Ã£o AutomÃ¡tica */}
            {sincronizacaoAutomaticaAtiva && (
              <View style={styles.syncStatusIndicator}>
                <View style={styles.syncStatusDot} />
                <Text style={styles.syncStatusText}>
                  SincronizaÃ§Ã£o automÃ¡tica ativa â€¢ A cada 30s
                </Text>
              </View>
            )}
            
            <View style={styles.statsGrid}>
              <LinearGradient
                colors={['#9E9E9E', '#BDBDBD']}
                style={[styles.statCard, styles.pendentesCard]}
              >
                <View style={styles.statIcon}>
                  <Text style={styles.statIconText}>â³</Text>
                </View>
                <Text style={styles.statNumber}>{stats.pendentes}</Text>
                <Text style={styles.statLabel}>Pendentes</Text>
              </LinearGradient>
              
              <LinearGradient
                colors={['#FF9800', '#FFB74D']}
                style={[styles.statCard, styles.iniciadosCard]}
              >
                <View style={styles.statIcon}>
                  <Text style={styles.statIconText}>âš¡</Text>
                </View>
                <Text style={styles.statNumber}>{stats.iniciados}</Text>
                <Text style={styles.statLabel}>Em Andamento</Text>
              </LinearGradient>
              
              <LinearGradient
                colors={['#4CAF50', '#66BB6A']}
                style={[styles.statCard, styles.concluidosCard]}
              >
                <View style={styles.statIcon}>
                  <Text style={styles.statIconText}>âœ…</Text>
                </View>
                <Text style={styles.statNumber}>{stats.concluidos}</Text>
                <Text style={styles.statLabel}>ConcluÃ­dos</Text>
              </LinearGradient>
            </View>
            
            {/* Barra de Progresso */}
            <View style={styles.progressContainer}>
              <Text style={styles.progressLabel}>Progresso Geral</Text>
              <View style={styles.progressBarBackground}>
                <View 
                  style={[
                    styles.progressBarFill, 
                    { width: `${((stats.concluidos / (stats.pendentes + stats.iniciados + stats.concluidos)) * 100) || 0}%` }
                  ]} 
                />
              </View>
              <Text style={styles.progressText}>
                {Math.round(((stats.concluidos / (stats.pendentes + stats.iniciados + stats.concluidos)) * 100) || 0)}% ConcluÃ­do
              </Text>
            </View>
          </View>
          
          {/* Painel de NotificaÃ§Ãµes para UsuÃ¡rios */}
          {!isAdmin() && (
            <View style={styles.userNotificationPanel}>
              <Text style={styles.userNotificationTitle}>ðŸ”” NotificaÃ§Ãµes</Text>
              <TouchableOpacity 
                style={[styles.userNotificationToggle, {backgroundColor: notificacoesAtivas ? '#4CAF50' : '#9E9E9E'}]}
                onPress={() => toggleNotificacoes()}
                activeOpacity={0.8}
              >
                <Text style={styles.userNotificationToggleText}>
                  {notificacoesAtivas ? 'ðŸ”” Ativadas' : 'ðŸ”• Desativadas'}
                </Text>
                <Text style={styles.userNotificationToggleSubtext}>
                  {notificacoesAtivas ? 'ReceberÃ¡ alertas de vÃ£os urgentes' : 'Toque para ativar alertas'}
                </Text>
              </TouchableOpacity>
              {notificacoesAtivas && expoPushToken && (
                <TouchableOpacity 
                  style={styles.userTestNotificationButton}
                  onPress={() => enviarNotificacaoLocal('ðŸ§ª Teste', 'NotificaÃ§Ãµes funcionando!')}
                >
                  <Text style={styles.userTestNotificationButtonText}>Testar NotificaÃ§Ã£o</Text>
                </TouchableOpacity>
              )}
            </View>
          )}
          
          {/* Menu de Administrador Sofisticado */}
          {isAdmin() && (
            <View style={styles.adminMenuContainer}>
              <View style={styles.adminMenuHeader}>
                <LinearGradient
                  colors={['#FF6F00', '#FF8F00']}
                  style={styles.adminBadge}
                >
                  <Text style={styles.adminBadgeText}>ðŸ› ï¸ ADMIN</Text>
                </LinearGradient>
                <Text style={styles.adminMenuTitle}>Painel Administrativo</Text>
                <Text style={styles.adminMenuSubtitle}>Controle total do sistema</Text>
              </View>
              
              <View style={styles.adminActionsGrid}>
                <TouchableOpacity 
                  style={styles.adminActionCard} 
                  onPress={() => setModalVisible(true)}
                  activeOpacity={0.8}
                >
                  <LinearGradient
                    colors={['#2196F3', '#42A5F5']}
                    style={styles.adminActionGradient}
                  >
                    <View style={styles.adminActionIcon}>
                      <Text style={styles.adminActionIconText}>âž•</Text>
                    </View>
                    <Text style={styles.adminActionTitle}>Adicionar</Text>
                    <Text style={styles.adminActionSubtitle}>Novo VÃ£o</Text>
                  </LinearGradient>
                </TouchableOpacity>
                
                <TouchableOpacity 
                  style={styles.adminActionCard} 
                  onPress={importExcel}
                  disabled={importando}
                  activeOpacity={0.8}
                >
                  <LinearGradient
                    colors={importando ? ['#9E9E9E', '#BDBDBD'] : ['#4CAF50', '#66BB6A']}
                    style={styles.adminActionGradient}
                  >
                    <View style={styles.adminActionIcon}>
                      {importando ? (
                        <ActivityIndicator size="small" color="white" />
                      ) : (
                        <Text style={styles.adminActionIconText}>ðŸ“</Text>
                      )}
                    </View>
                    <Text style={styles.adminActionTitle}>
                      {importando ? 'Importando...' : 'Importar'}
                    </Text>
                    <Text style={styles.adminActionSubtitle}>CSV/Excel</Text>
                  </LinearGradient>
                </TouchableOpacity>
                
                <TouchableOpacity 
                  style={styles.adminActionCard} 
                  onPress={gerarRelatorio}
                  activeOpacity={0.8}
                >
                  <LinearGradient
                    colors={['#9C27B0', '#BA68C8']}
                    style={styles.adminActionGradient}
                  >
                    <View style={styles.adminActionIcon}>
                      <Text style={styles.adminActionIconText}>ðŸ“Š</Text>
                    </View>
                    <Text style={styles.adminActionTitle}>RelatÃ³rio</Text>
                    <Text style={styles.adminActionSubtitle}>Gerar PDF</Text>
                  </LinearGradient>
                </TouchableOpacity>
                
                <TouchableOpacity 
                  style={styles.adminActionCard} 
                  onPress={limparDadosImportados}
                  activeOpacity={0.8}
                >
                  <LinearGradient
                    colors={['#F44336', '#EF5350']}
                    style={styles.adminActionGradient}
                  >
                    <View style={styles.adminActionIcon}>
                      <Text style={styles.adminActionIconText}>ðŸ—‘ï¸</Text>
                    </View>
                    <Text style={styles.adminActionTitle}>Limpar Dados</Text>
                    <Text style={styles.adminActionSubtitle}>Importados</Text>
                  </LinearGradient>
                </TouchableOpacity>
                
                {/* ConfiguraÃ§Ãµes de NotificaÃ§Ã£o */}
                <TouchableOpacity 
                  style={styles.adminActionCard} 
                  onPress={() => toggleNotificacoes()}
                  activeOpacity={0.8}
                >
                  <LinearGradient
                    colors={notificacoesAtivas ? ['#4CAF50', '#66BB6A'] : ['#9E9E9E', '#BDBDBD']}
                    style={styles.adminActionGradient}
                  >
                    <View style={styles.adminActionIcon}>
                      <Text style={styles.adminActionIconText}>ðŸ””</Text>
                    </View>
                    <Text style={styles.adminActionTitle}>NotificaÃ§Ãµes</Text>
                    <Text style={styles.adminActionSubtitle}>
                      {notificacoesAtivas ? 'Ativadas' : 'Desativadas'}
                    </Text>
                  </LinearGradient>
                </TouchableOpacity>
              </View>
              
              {/* Status das NotificaÃ§Ãµes */}
              {expoPushToken && (
                <View style={styles.notificationStatusContainer}>
                  <Text style={styles.notificationStatusTitle}>ðŸ”” Status das NotificaÃ§Ãµes</Text>
                  <Text style={styles.notificationStatusText}>
                    {notificacoesAtivas ? 'âœ… Ativas - VocÃª receberÃ¡ alertas sobre vÃ£os urgentes' : 'âŒ Desativadas'}
                  </Text>
                  {notificacoesAtivas && (
                    <TouchableOpacity 
                      style={styles.testNotificationButton}
                      onPress={() => enviarNotificacaoLocal('ðŸ§ª Teste', 'NotificaÃ§Ãµes funcionando corretamente!')}
                    >
                      <Text style={styles.testNotificationButtonText}>Testar NotificaÃ§Ã£o</Text>
                    </TouchableOpacity>
                  )}
                </View>
              )}
              
              {/* EstatÃ­sticas AvanÃ§adas para Admin */}
              <View style={styles.adminStatsContainer}>
                <Text style={styles.adminStatsTitle}>ðŸ“ˆ MÃ©tricas AvanÃ§adas</Text>
                <View style={styles.adminStatsRow}>
                  <View style={styles.adminStatItem}>
                    <Text style={styles.adminStatNumber}>{matos.length}</Text>
                    <Text style={styles.adminStatLabel}>Total de VÃ£os</Text>
                  </View>
                  <View style={styles.adminStatItem}>
                    <Text style={[styles.adminStatNumber, { color: '#F44336' }]}>
                      {matos.filter(v => {
                        const dias = Math.ceil((new Date(v.dataNecessidade) - new Date()) / (1000 * 60 * 60 * 24));
                        return dias < 0 && v.status !== 'concluido';
                      }).length}
                    </Text>
                    <Text style={styles.adminStatLabel}>Atrasados</Text>
                  </View>
                  <View style={styles.adminStatItem}>
                    <Text style={[styles.adminStatNumber, { color: '#FF9800' }]}>
                      {matos.filter(v => {
                        const dias = Math.ceil((new Date(v.dataNecessidade) - new Date()) / (1000 * 60 * 60 * 24));
                        return dias <= 3 && dias >= 0 && v.status !== 'concluido';
                      }).length}
                    </Text>
                    <Text style={styles.adminStatLabel}>Urgentes</Text>
                  </View>
                </View>
              </View>
            </View>
          )}
          
          {/* Lista de VÃ£os */}
          <ScrollView style={styles.lista}>
            {matos
              .filter(vao => {
                // Admin vÃª todos os vÃ£os, usuÃ¡rio comum nÃ£o vÃª os concluÃ­dos
                return isAdmin() || vao.status !== 'concluido';
              })
              .map((vao) => {
              // Calcular status do prazo
              const hoje = new Date();
              const dataNecessidade = new Date(vao.dataNecessidade);
              const diasRestantes = Math.ceil((dataNecessidade - hoje) / (1000 * 60 * 60 * 24));
              
              // Determinar classe de prazo e indicador
              let classPrazo = 'normal';
              let indicadorPrazo = '';
              let corPrazo = '#4CAF50';
              
              if (vao.status !== 'concluido') {
                if (diasRestantes < 0) {
                  classPrazo = 'atrasado';
                  indicadorPrazo = 'âš ï¸';
                  corPrazo = '#F44336';
                } else if (diasRestantes <= 3) {
                  classPrazo = 'urgente';
                  indicadorPrazo = 'ðŸ•';
                  corPrazo = '#FF9800';
                } else if (diasRestantes <= 7) {
                  classPrazo = 'proximoVencimento';
                  indicadorPrazo = 'â°';
                  corPrazo = '#FFC107';
                }
              }

              // Determinar estilo do card baseado no status e prazo
              const getCardStyle = () => {
                const baseStyle = [styles.vaoCard];
                
                // Estilo baseado no status
                if (vao.status === 'pendente') {
                  baseStyle.push(styles.vaoItemPendente);
                } else if (vao.status === 'iniciado') {
                  baseStyle.push(styles.vaoItemIniciado);
                } else if (vao.status === 'concluido') {
                  baseStyle.push(styles.vaoItemConcluido);
                }
                
                // Estilo baseado no prazo (apenas se nÃ£o estiver concluÃ­do)
                if (vao.status !== 'concluido') {
                  if (classPrazo === 'atrasado') {
                    baseStyle.push(styles.vaoItemAtrasado);
                  } else if (classPrazo === 'urgente') {
                    baseStyle.push(styles.vaoItemUrgente);
                  } else if (classPrazo === 'proximoVencimento') {
                    baseStyle.push(styles.vaoItemProximoVencimento);
                  }
                }
                
                return baseStyle;
              };

              return (
                <View key={vao.id} style={getCardStyle()}>
                  <View style={styles.vaoHeader}>
                    <View style={styles.vaoTitleContainer}>
                      <Text style={styles.vaoIcon}>{getStatusIcon(vao)}</Text>
                      <Text style={styles.vaoDescricao}>
                        {indicadorPrazo} {vao.descricao}
                      </Text>
                      {vao.status !== 'concluido' && classPrazo !== 'normal' && (
                        <View style={[styles.prazoIndicator, { backgroundColor: corPrazo }]}>
                          <Text style={styles.prazoIndicatorText}>
                            {diasRestantes < 0 ? `${Math.abs(diasRestantes)}d atraso` : 
                             diasRestantes === 0 ? 'Hoje!' : 
                             `${diasRestantes}d restantes`}
                          </Text>
                        </View>
                      )}
                    </View>
                  </View>
                  
                  <View style={styles.vaoInfoContainer}>
                    <Text style={styles.vaoInfo}>ðŸ“ {vao.localizacao}</Text>
                    <Text style={styles.vaoInfo}>ðŸ“ Ãrea: {vao.area}</Text>
                    <Text style={[styles.vaoInfo, styles.vaoDataNecessidade]}>
                      ðŸ“… Prazo: {formatarDataParaExibicao(vao.dataNecessidade)}
                      {vao.status !== 'concluido' && classPrazo !== 'normal' && (
                        <Text style={[styles.prazoTexto, 
                          classPrazo === 'atrasado' && styles.prazoAtrasado,
                          classPrazo === 'urgente' && styles.prazoUrgente,
                          classPrazo === 'proximoVencimento' && styles.prazoProximo
                        ]}>
                          {classPrazo === 'atrasado' ? ' (ATRASADO)' :
                           classPrazo === 'urgente' ? ' (URGENTE)' :
                           classPrazo === 'proximoVencimento' ? ' (PRÃ“XIMO)' : ''}
                        </Text>
                      )}
                    </Text>
                    
                    {/* InformaÃ§Ãµes de controle para Admin */}
                    {isAdmin() && (
                      <View style={styles.adminControlInfo}>
                        {vao.dataInicio && (
                          <Text style={styles.adminInfoText}>
                            â–¶ï¸ Iniciado em: {vao.dataInicio}
                          </Text>
                        )}
                        {vao.dataConclusao && (
                          <Text style={styles.adminInfoText}>
                            âœ… ConcluÃ­do em: {vao.dataConclusao}
                          </Text>
                        )}
                        {vao.atualizadoPor && vao.status !== 'pendente' && (
                          <Text style={styles.adminInfoText}>
                            ðŸ‘¤ Por: {vao.atualizadoPor}
                          </Text>
                        )}
                      </View>
                    )}
                  </View>
                  
                  <View style={styles.statusContainer}>
                    <Text style={[styles.status, { color: getCorStatus(vao.status) }]}>
                      â— {vao.status.toUpperCase()}
                    </Text>
                    
                    {/* Mostrar "Atualizado por" apenas para usuÃ¡rios comuns (admin jÃ¡ vÃª nas informaÃ§Ãµes detalhadas) */}
                    {!isAdmin() && vao.atualizadoPor && vao.status !== 'pendente' && (
                      <Text style={styles.updatedByText}>
                        Atualizado por: {vao.atualizadoPor}
                      </Text>
                    )}
                  </View>
                  
                  {/* BotÃµes de AÃ§Ã£o */}
                  <View style={styles.actionButtons}>
                    {vao.status === 'pendente' && (
                      <TouchableOpacity 
                        style={[styles.actionBtn, {backgroundColor: '#FF9800'}]}
                        onPress={() => alterarStatus(vao.id, 'iniciado')}
                      >
                        <Text style={styles.actionBtnText}>â–¶ï¸ Iniciar</Text>
                      </TouchableOpacity>
                    )}
                    
                    {vao.status === 'iniciado' && (
                      <TouchableOpacity 
                        style={[styles.actionBtn, {backgroundColor: '#4CAF50'}]}
                        onPress={() => alterarStatus(vao.id, 'concluido')}
                      >
                        <Text style={styles.actionBtnText}>âœ… Concluir</Text>
                      </TouchableOpacity>
                    )}
                    
                    {vao.status === 'concluido' && (
                      <View style={[styles.actionBtn, {backgroundColor: '#4CAF50'}]}>
                        <Text style={styles.actionBtnText}>âœ… Finalizado</Text>
                      </View>
                    )}
                  </View>
                </View>
              );
            })}
            
            {matos.length === 0 && (
              <View style={styles.emptyContainer}>
                <Text style={styles.emptyText}>
                  ðŸŒ¿ Nenhum vÃ£o cadastrado{'\n'}
                  {isAdmin() ? 'Toque no botÃ£o acima para adicionar' : 'Aguarde o administrador adicionar vÃ£os'}
                </Text>
              </View>
            )}
          </ScrollView>
          
          {/* Modal Adicionar VÃ£o - sÃ³ para admin */}
          <Modal
            animationType="slide"
            transparent={true}
            visible={modalVisible}
            onRequestClose={() => setModalVisible(false)}
          >
            <View style={styles.modalOverlay}>
              <View style={styles.modalContent}>
                <Text style={styles.modalTitle}>Novo VÃ£o de Corte</Text>
                
                <TextInput
                  style={styles.input}
                  placeholder="DescriÃ§Ã£o do vÃ£o"
                  value={novoVao.descricao}
                  onChangeText={(text) => setNovoVao({...novoVao, descricao: text})}
                />
                
                <TextInput
                  style={styles.input}
                  placeholder="LocalizaÃ§Ã£o"
                  value={novoVao.localizacao}
                  onChangeText={(text) => setNovoVao({...novoVao, localizacao: text})}
                />
                
                <TextInput
                  style={styles.input}
                  placeholder="Ãrea (ex: 100mÂ²)"
                  value={novoVao.area}
                  onChangeText={(text) => setNovoVao({...novoVao, area: text})}
                />
                
                <TextInput
                  style={styles.input}
                  placeholder="Data necessidade (DD/MM/AAAA ou AAAA-MM-DD)"
                  value={novoVao.dataNecessidade}
                  onChangeText={(text) => setNovoVao({...novoVao, dataNecessidade: text})}
                />
                
                <View style={styles.modalButtons}>
                  <TouchableOpacity 
                    style={[styles.modalBtn, {backgroundColor: '#f44336'}]}
                    onPress={() => setModalVisible(false)}
                  >
                    <Text style={styles.modalBtnText}>Cancelar</Text>
                  </TouchableOpacity>
                  
                  <TouchableOpacity 
                    style={[styles.modalBtn, {backgroundColor: '#4CAF50'}]}
                    onPress={adicionarVao}
                  >
                    <Text style={styles.modalBtnText}>Adicionar</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          </Modal>
          
          {/* Footer */}
          <View style={styles.footer}>
            <Text style={styles.footerText}>
              Corte de Matos v1.1 - {isAdmin() ? `Total: ${matos.length}` : `VisÃ­veis: ${matos.filter(v => v.status !== 'concluido').length}`} vÃ£os
              {isAdmin() ? ' | Modo Admin' : ''}
            </Text>
          </View>
          
          </ScrollView>
          
          {/* NotificaÃ§Ã£o de SincronizaÃ§Ã£o */}
          {mostrarNotificacaoSync && (
            <View style={styles.syncNotification}>
              <Text style={styles.syncNotificationIcon}>ðŸ”„</Text>
              <Text style={styles.syncNotificationText}>Sincronizando...</Text>
            </View>
          )}
          
        </SafeAreaView>
      ) : (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#2E7D32" />
          <Text style={styles.loadingText}>Inicializando aplicativo...</Text>
        </View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: '#555'
  },
  // ===== ESTILOS DE LOGIN SOFISTICADOS =====
  loginSafeArea: {
    flex: 1,
    backgroundColor: '#1B5E20',
  },
  loginGradientBackground: {
    flex: 1,
  },
  loginKeyboardContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  loginContentContainer: {
    flex: 1,
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 40,
  },
  loginHeaderSection: {
    alignItems: 'center',
    marginTop: 20,
  },
  logoContainer: {
    marginBottom: 20,
  },
  logoCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 15,
  },
  logoIcon: {
    fontSize: 40,
  },
  appTitle: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#ffffff',
    marginBottom: 8,
    textAlign: 'center',
    textShadowColor: 'rgba(0,0,0,0.3)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
  appSubtitle: {
    fontSize: 16,
    color: '#E8F5E8',
    textAlign: 'center',
    marginBottom: 15,
  },
  titleUnderline: {
    width: 60,
    height: 3,
    backgroundColor: '#4CAF50',
    borderRadius: 2,
  },
  loginFormCard: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    padding: 30,
    marginHorizontal: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 25,
  },
  loginFormHeader: {
    alignItems: 'center',
    marginBottom: 30,
  },
  loginFormTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1B5E20',
    marginBottom: 5,
  },
  loginFormSubtitle: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFEBEE',
    borderLeftWidth: 4,
    borderLeftColor: '#F44336',
    borderRadius: 8,
    padding: 12,
    marginBottom: 20,
  },
  errorIcon: {
    fontSize: 16,
    marginRight: 8,
  },
  errorText: {
    color: '#D32F2F',
    fontSize: 14,
    flex: 1,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8F9FA',
    borderRadius: 12,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#E9ECEF',
  },
  inputIconContainer: {
    width: 50,
    justifyContent: 'center',
    alignItems: 'center',
  },
  inputIcon: {
    fontSize: 18,
    color: '#6C757D',
  },
  modernInput: {
    flex: 1,
    paddingVertical: 16,
    paddingRight: 16,
    fontSize: 16,
    color: '#333',
  },
  modernLoginButton: {
    borderRadius: 12,
    marginTop: 10,
    shadowColor: '#4CAF50',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  loginButtonGradient: {
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  modernLoginButtonText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: 'bold',
    textShadowColor: 'rgba(0,0,0,0.2)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
  loginInfoSection: {
    marginTop: 30,
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#E9ECEF',
  },
  dividerText: {
    marginHorizontal: 15,
    fontSize: 12,
    color: '#6C757D',
    fontWeight: '500',
  },
  credentialsContainer: {
    backgroundColor: '#F8F9FA',
    borderRadius: 10,
    padding: 15,
  },
  credentialItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  credentialLabel: {
    fontSize: 14,
    color: '#495057',
    fontWeight: '500',
  },
  credentialValue: {
    fontSize: 14,
    color: '#28A745',
    fontWeight: 'bold',
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  credentialDescription: {
    fontSize: 13,
    color: '#6C757D',
    fontStyle: 'italic',
    lineHeight: 18,
  },
  loginFooter: {
    alignItems: 'center',
    marginBottom: 20,
  },
  footerText: {
    fontSize: 12,
    color: '#E8F5E8',
    textAlign: 'center',
    marginBottom: 4,
  },
  footerSubtext: {
    fontSize: 11,
    color: '#C8E6C9',
    textAlign: 'center',
  },
  // Header
  header: {
    backgroundColor: '#2E7D32',
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    ...Platform.select({
      ios: {
        paddingTop: 50,
      },
      android: {
        paddingTop: 20,
      },
    }),
  },
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    color: 'white',
  },
  subtitle: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
    marginTop: 4,
  },
  logoutButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingVertical: 8,
    paddingHorizontal: 15,
    borderRadius: 20,
  },
  logoutText: {
    color: 'white',
    fontWeight: 'bold',
  },
  // Sync Bar
  syncBar: {
    backgroundColor: '#f0f0f0',
    padding: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#ddd',
  },
  syncStatus: {
    flex: 1,
  },
  syncStatusText: {
    fontSize: 14,
    color: '#555',
  },
  syncTimeText: {
    fontSize: 12,
    color: '#777',
    marginTop: 2,
  },
  syncButton: {
    backgroundColor: '#2E7D32',
    paddingVertical: 8,
    paddingHorizontal: 15,
    borderRadius: 20,
  },
  syncButtonText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 14,
  },
  // Stats
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    padding: 15,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  statBox: {
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#9E9E9E',
  },
  statLabel: {
    fontSize: 14,
    color: '#666',
    marginTop: 5,
  },
  // Action Container (BotÃµes de aÃ§Ã£o)
  actionContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 10,
    backgroundColor: '#f8f8f8',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  actionButton: {
    backgroundColor: '#2E7D32',
    paddingVertical: 10,
    paddingHorizontal: 15,
    borderRadius: 5,
    flex: 1,
    marginHorizontal: 5,
    alignItems: 'center',
  },
  actionButtonText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 14,
    textAlign: 'center',
  },
  // Lista de VÃ£os
  lista: {
    flex: 1,
    padding: 10,
  },
  vaoCard: {
    backgroundColor: 'white',
    borderRadius: 8,
    padding: 15,
    marginBottom: 10,
    borderLeftWidth: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  vaoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  vaoIcon: {
    fontSize: 18,
    marginRight: 10,
  },
  vaoDescricao: {
    fontSize: 16,
    fontWeight: 'bold',
    flex: 1,
  },
  vaoInfo: {
    fontSize: 14,
    color: '#666',
    marginBottom: 5,
  },
  statusContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
    marginBottom: 10,
  },
  status: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  updatedByText: {
    fontSize: 12,
    color: '#888',
    fontStyle: 'italic',
  },
  actionButtons: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  actionBtn: {
    paddingVertical: 8,
    paddingHorizontal: 15,
    borderRadius: 20,
    marginLeft: 10,
  },
  actionBtnText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 13,
  },
  emptyContainer: {
    padding: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    textAlign: 'center',
    fontSize: 16,
    color: '#666',
    lineHeight: 24,
  },
  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: 'white',
    borderRadius: 10,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 5,
    elevation: 5,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#2E7D32',
    marginBottom: 20,
    textAlign: 'center',
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 5,
    padding: 12,
    fontSize: 16,
    marginBottom: 15,
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 15,
  },
  modalBtn: {
    flex: 1,
    padding: 12,
    borderRadius: 5,
    alignItems: 'center',
    marginHorizontal: 5,
  },
  modalBtnText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 16,
  },
  // Footer
  footer: {
    backgroundColor: '#f0f0f0',
    padding: 10,
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#ddd',
  },
  footerText: {
    fontSize: 12,
    color: '#666',
  },
  // ===== ESTILOS PRINCIPAIS MODERNOS =====
  mainContainer: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  mainScrollView: {
    flex: 1,
  },
  
  // Header Moderno do UsuÃ¡rio
  modernUserHeader: {
    paddingTop: 50,
    paddingBottom: 20,
    paddingHorizontal: 20,
  },
  modernHeaderContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  modernUserInfo: {
    flex: 1,
  },
  modernWelcomeText: {
    fontSize: 16,
    color: 'rgba(255,255,255,0.9)',
    marginBottom: 4,
  },
  modernUserName: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#ffffff',
    marginBottom: 2,
  },
  modernLastSync: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.7)',
  },
  modernUserAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.2)',
    marginLeft: 15,
  },
  modernAvatarText: {
    fontSize: 20,
    color: '#ffffff',
  },
  modernSyncButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 20,
    marginLeft: 10,
  },
  syncIcon: {
    fontSize: 16,
    marginRight: 5,
    color: '#ffffff',
  },
  syncText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '600',
  },
  
  // Dashboard de EstatÃ­sticas
  dashboardContainer: {
    backgroundColor: '#ffffff',
    margin: 15,
    borderRadius: 15,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  dashboardTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 15,
    textAlign: 'center',
  },
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  statCard: {
    flex: 1,
    paddingVertical: 15,
    paddingHorizontal: 8,
    borderRadius: 12,
    alignItems: 'center',
    marginHorizontal: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  statIcon: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(255,255,255,0.3)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  statIconText: {
    fontSize: 20,
  },
  statNumber: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#ffffff',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 11,
    color: 'rgba(255,255,255,0.9)',
    textAlign: 'center',
    fontWeight: '500',
  },
  
  // Barra de Progresso
  progressContainer: {
    marginTop: 10,
  },
  progressLabel: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
    textAlign: 'center',
    fontWeight: '500',
  },
  progressBarBackground: {
    height: 8,
    backgroundColor: '#E0E0E0',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: '#4CAF50',
    borderRadius: 4,
  },
  progressText: {
    fontSize: 12,
    color: '#4CAF50',
    textAlign: 'center',
    marginTop: 5,
    fontWeight: 'bold',
  },
  
  // Menu de Administrador
  adminMenuContainer: {
    backgroundColor: '#ffffff',
    margin: 15,
    borderRadius: 15,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 8,
  },
  adminMenuHeader: {
    alignItems: 'center',
    marginBottom: 20,
  },
  adminBadge: {
    paddingVertical: 6,
    paddingHorizontal: 15,
    borderRadius: 20,
    marginBottom: 10,
  },
  adminBadgeText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  adminMenuTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  adminMenuSubtitle: {
    fontSize: 14,
    color: '#666',
  },
  
  // Grid de AÃ§Ãµes do Admin
  adminActionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  adminActionCard: {
    width: '48%',
    marginBottom: 12,
    borderRadius: 12,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.1,
    shadowRadius: 5,
    elevation: 4,
  },
  adminActionGradient: {
    padding: 15,
    alignItems: 'center',
    minHeight: 100,
    justifyContent: 'center',
  },
  adminActionIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  adminActionIconText: {
    fontSize: 16,
  },
  adminActionTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#ffffff',
    textAlign: 'center',
    marginBottom: 2,
  },
  adminActionSubtitle: {
    fontSize: 11,
    color: 'rgba(255,255,255,0.8)',
    textAlign: 'center',
  },
  
  // EstatÃ­sticas AvanÃ§adas do Admin
  adminStatsContainer: {
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    padding: 15,
    marginTop: 10,
  },
  adminStatsTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 15,
    textAlign: 'center',
  },
  adminStatsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  adminStatItem: {
    alignItems: 'center',
  },
  adminStatNumber: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#4CAF50',
    marginBottom: 4,
  },
  adminStatLabel: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
  },

  // ===== ESTILOS PARA INDICADORES DE PRAZO =====
  
  // Estilos dos itens de vÃ£o baseados no prazo
  vaoItemAtrasado: {
    borderLeftColor: '#F44336',
    borderLeftWidth: 5,
    backgroundColor: '#FFEBEE',
  },
  vaoItemUrgente: {
    borderLeftColor: '#FF9800',
    borderLeftWidth: 5,
    backgroundColor: '#FFF3E0',
  },
  vaoItemProximoVencimento: {
    borderLeftColor: '#FFC107',
    borderLeftWidth: 5,
    backgroundColor: '#FFFDE7',
  },
  vaoItemPendente: {
    borderLeftColor: '#9E9E9E',
    borderLeftWidth: 4,
  },
  vaoItemIniciado: {
    borderLeftColor: '#FF9800',
    borderLeftWidth: 4,
  },
  vaoItemConcluido: {
    borderLeftColor: '#4CAF50',
    borderLeftWidth: 4,
  },

  // Container do tÃ­tulo do vÃ£o
  vaoTitleContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  // Indicador de prazo (badge)
  prazoIndicator: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
    marginLeft: 8,
  },
  prazoIndicatorText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: 'bold',
  },

  // Container das informaÃ§Ãµes do vÃ£o
  vaoInfoContainer: {
    marginBottom: 10,
  },

  // InformaÃ§Ãµes de controle para Admin
  adminControlInfo: {
    backgroundColor: '#F8F9FA',
    borderRadius: 8,
    padding: 10,
    marginTop: 8,
    borderLeftWidth: 3,
    borderLeftColor: '#FF6F00',
  },
  adminInfoText: {
    fontSize: 12,
    color: '#495057',
    marginBottom: 3,
    fontWeight: '500',
  },

  // Menu Principal
  mainContainer: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  mainScrollView: {
    flex: 1,
  },
  
  // Header Moderno Styles
  modernHeader: {
    paddingTop: 40,
    paddingBottom: 15,
    paddingHorizontal: 20,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  headerLeft: {
    flex: 1,
  },
  profileContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  profileAvatar: {
    width: 45,
    height: 45,
    borderRadius: 22.5,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  profileIcon: {
    fontSize: 20,
    color: '#ffffff',
  },
  profileInfo: {
    flex: 1,
  },
  welcomeText: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
    marginBottom: 2,
  },
  usernameText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#ffffff',
    marginBottom: 2,
  },
  roleContainer: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    alignSelf: 'flex-start',
  },
  roleText: {
    fontSize: 11,
    color: '#ffffff',
    fontWeight: '600',
  },
  modernLogoutButton: {
    borderRadius: 20,
    overflow: 'hidden',
  },
  logoutGradient: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoutIcon: {
    fontSize: 18,
    color: '#ffffff',
  },
  statusBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.2)',
  },
  connectionStatus: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  statusText: {
    fontSize: 12,
    color: '#ffffff',
    fontWeight: '500',
  },
  lastSyncText: {
    fontSize: 10,
    color: 'rgba(255,255,255,0.7)',
    marginLeft: 4,
  },
  
  // ===== ESTILOS PARA SINCRONIZAÃ‡ÃƒO AUTOMÃTICA =====
  
  // Indicador de sincronizaÃ§Ã£o automÃ¡tica ativa
  autoSyncIndicator: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: '#4CAF50',
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: '#ffffff',
  },
  
  // AnimaÃ§Ã£o pulsante para sincronizaÃ§Ã£o ativa
  syncPulse: {
    backgroundColor: '#4CAF50',
    opacity: 0.7,
  },
  
  // Status de sincronizaÃ§Ã£o no dashboard
  syncStatusIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(76, 175, 80, 0.1)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    marginTop: 5,
  },
  
  syncStatusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#4CAF50',
    marginRight: 5,
  },
  
  syncStatusText: {
    fontSize: 10,
    color: '#4CAF50',
    fontWeight: '600',
  },
  
  // Badge de sincronizaÃ§Ã£o em tempo real
  realTimeBadge: {
    backgroundColor: 'rgba(76, 175, 80, 0.2)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
    marginLeft: 8,
  },
  
  realTimeBadgeText: {
    fontSize: 8,
    color: '#4CAF50',
    fontWeight: 'bold',
    textTransform: 'uppercase',
  },
  
  // Indicador de Ãºltima sincronizaÃ§Ã£o automÃ¡tica
  lastAutoSyncContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 3,
  },
  
  lastAutoSyncIcon: {
    fontSize: 8,
    color: 'rgba(255,255,255,0.6)',
    marginRight: 3,
  },
  
  lastAutoSyncText: {
    fontSize: 8,
    color: 'rgba(255,255,255,0.6)',
    fontStyle: 'italic',
  },
  
  // Notification de sincronizaÃ§Ã£o
  syncNotification: {
    position: 'absolute',
    top: 100,
    right: 15,
    backgroundColor: '#4CAF50',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
    zIndex: 1000,
  },
  
  syncNotificationIcon: {
    fontSize: 12,
    color: '#ffffff',
    marginRight: 5,
  },
  
  syncNotificationText: {
    fontSize: 11,
    color: '#ffffff',
    fontWeight: '600',
  },
  
  // Overlay de sincronizaÃ§Ã£o
  syncOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(76, 175, 80, 0.05)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 999,
  },
  
  syncOverlayContent: {
    backgroundColor: '#ffffff',
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderRadius: 15,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 8,
  },
  
  syncOverlayIcon: {
    marginRight: 10,
  },
  
  syncOverlayText: {
    fontSize: 14,
    color: '#4CAF50',
    fontWeight: '600',
  },
  
  // ===== ESTILOS PARA NOTIFICAÃ‡Ã•ES =====
  
  // Estilos para usuÃ¡rios comuns
  userNotificationPanel: {
    backgroundColor: '#ffffff',
    margin: 15,
    borderRadius: 12,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    borderLeftWidth: 4,
    borderLeftColor: '#2196F3',
  },
  
  userNotificationTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2E7D32',
    marginBottom: 15,
    textAlign: 'center',
  },
  
  userNotificationToggle: {
    paddingVertical: 15,
    paddingHorizontal: 20,
    borderRadius: 10,
    marginBottom: 10,
    alignItems: 'center',
  },
  
  userNotificationToggleText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 5,
  },
  
  userNotificationToggleSubtext: {
    color: '#ffffff',
    fontSize: 12,
    opacity: 0.9,
  },
  
  userTestNotificationButton: {
    backgroundColor: '#2196F3',
    paddingVertical: 10,
    paddingHorizontal: 15,
    borderRadius: 8,
    alignSelf: 'center',
    marginTop: 10,
  },
  
  userTestNotificationButtonText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '600',
  },
  
  // Estilos para admin
  notificationStatusContainer: {
    backgroundColor: '#ffffff',
    margin: 15,
    borderRadius: 12,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    borderLeftWidth: 4,
    borderLeftColor: '#4CAF50',
  },
  
  notificationStatusTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2E7D32',
    marginBottom: 8,
  },
  
  notificationStatusText: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
    marginBottom: 15,
  },
  
  testNotificationButton: {
    backgroundColor: '#4CAF50',
    paddingVertical: 10,
    paddingHorizontal: 15,
    borderRadius: 8,
    alignSelf: 'flex-start',
  },
  
  testNotificationButtonText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '600',
  },
});


