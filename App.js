import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, TextInput, Keyboard, ScrollView, Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function App() {
  const [historico, setHistorico] = useState([]);
  const [planilhaAberta, setPlanilhaAberta] = useState(null);
  const[perguntando, setPerguntando] = useState(false);
  const [inputValor, setInputValor] = useState('');
  const [abaAtual, setAbaAtual] = useState(0);

  const letras = ['A', 'B', 'C', 'D', 'E'];

  useEffect(() => {
    const carregarDados = async () => {
      try {
        const dadosSalvos = await AsyncStorage.getItem('@meus_treinos');
        if (dadosSalvos !== null) {
          setHistorico(JSON.parse(dadosSalvos));
        }
      } catch (e) {
        alert('Erro ao carregar seus treinos!');
      }
    };
    carregarDados();
  },[]);

  const salvarDados = async (novaLista) => {
    try {
      await AsyncStorage.setItem('@meus_treinos', JSON.stringify(novaLista));
    } catch (e) {
      alert('Erro ao salvar os dados!');
    }
  };

  const criarTreino = () => {
    const numero = parseInt(inputValor);
    if (numero >= 1 && numero <= 5) {
      
      // LÓGICA INTELIGENTE PARA NOMEAR: Acha o maior número atual e soma 1
      let proximoNumero = 1;
      if (historico.length > 0) {
        // Pega todos os números dos nomes (ex: "Treino 2" vira o número 2)
        const numeros = historico.map(t => parseInt(t.nome.replace('Treino ', '')) || 0);
        // Acha o maior número da lista e soma 1
        proximoNumero = Math.max(...numeros) + 1;
      }

      const novoTreino = {
        id: Date.now().toString(),
        nome: `Treino ${proximoNumero}`, // Agora sim: Treino 1, Treino 2, etc.
        divisao: numero,
        treinos: Array.from({ length: numero }, () => [])
      };
      const novoHistorico = [...historico, novoTreino];
      
      setHistorico(novoHistorico);
      salvarDados(novoHistorico);
      
      setPlanilhaAberta(novoTreino);
      setAbaAtual(0);
      setPerguntando(false);
      setInputValor('');
      Keyboard.dismiss();
    } else {
      alert('Por favor, digite um número de 1 a 5.');
    }
  };

  const confirmarDelecao = (id, nome) => {
    Alert.alert(
      "Apagar Treino",
      `Tem certeza que deseja apagar o ${nome}? Isso não pode ser desfeito.`,[
        { text: "Cancelar", style: "cancel" },
        { 
          text: "Apagar", 
          style: "destructive", 
          onPress: () => {
            const novoHistorico = historico.filter(treino => treino.id !== id);
            setHistorico(novoHistorico);
            salvarDados(novoHistorico);
          } 
        }
      ]
    );
  };

  const adicionarExercicio = () => {
    const novoHistorico =[...historico];
    const indexTreino = novoHistorico.findIndex(t => t.id === planilhaAberta.id);
    
    novoHistorico[indexTreino].treinos[abaAtual].push({
      id: Date.now().toString(),
      nome: '', reps: '', carga: ''
    });

    setHistorico(novoHistorico);
    salvarDados(novoHistorico);
    setPlanilhaAberta(novoHistorico[indexTreino]);
  };

  const atualizarExercicio = (idExercicio, campo, valor) => {
    const novoHistorico = [...historico];
    const indexTreino = novoHistorico.findIndex(t => t.id === planilhaAberta.id);
    const indexExercicio = novoHistorico[indexTreino].treinos[abaAtual].findIndex(e => e.id === idExercicio);
    
    novoHistorico[indexTreino].treinos[abaAtual][indexExercicio][campo] = valor;
    
    setHistorico(novoHistorico);
    salvarDados(novoHistorico);
    setPlanilhaAberta(novoHistorico[indexTreino]);
  };

  // --- TELA DE PERGUNTA ---
  if (perguntando) {
    return (
      <View style={styles.containerCentro}>
        <Text style={styles.titulo}>Nova Planilha</Text>
        <Text style={styles.subtitulo}>Quantos dias de treino diferentes? (1 a 5)</Text>
        <TextInput
          style={styles.inputGrande}
          keyboardType="numeric"
          maxLength={1}
          value={inputValor}
          onChangeText={setInputValor}
        />
        <TouchableOpacity style={styles.botaoAcao} onPress={criarTreino}>
          <Text style={styles.textoBotaoAcao}>Criar Planilha</Text>
        </TouchableOpacity>
        
        <TouchableOpacity style={{marginTop: 20}} onPress={() => setPerguntando(false)}>
          <Text style={{color: '#aaa', fontSize: 16}}>Cancelar</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // --- TELA DA PLANILHA ABERTA ---
  if (planilhaAberta) {
    return (
      <View style={styles.containerApp}>
        <View style={styles.headerPlanilha}>
          <TouchableOpacity onPress={() => setPlanilhaAberta(null)}>
            <Text style={styles.botaoVoltar}>{"< Voltar"}</Text>
          </TouchableOpacity>
          <Text style={styles.tituloPlanilha}>{planilhaAberta.nome}</Text>
          <View style={{width: 50}} />
        </View>

        <View style={styles.containerAbas}>
          {planilhaAberta.treinos.map((_, index) => (
            <TouchableOpacity 
              key={index} 
              style={[styles.aba, abaAtual === index && styles.abaAtiva]} 
              onPress={() => setAbaAtual(index)}
            >
              <Text style={[styles.textoAba, abaAtual === index && styles.textoAbaAtiva]}>
                Treino {letras[index]}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.cabecalhoTabela}>
          <Text style={[styles.textoCabecalho, { flex: 2 }]}>Exercício</Text>
          <Text style={[styles.textoCabecalho, { flex: 1, textAlign: 'center' }]}>Reps</Text>
          <Text style={[styles.textoCabecalho, { flex: 1, textAlign: 'center' }]}>Carga</Text>
        </View>

        <ScrollView style={styles.lista}>
          {planilhaAberta.treinos[abaAtual] && planilhaAberta.treinos[abaAtual].map((exercicio) => (
            <View key={exercicio.id} style={styles.linhaTabela}>
              <TextInput
                style={[styles.inputTabela, { flex: 2, marginRight: 5 }]}
                placeholder="Ex: Supino..."
                placeholderTextColor="#555"
                value={exercicio.nome}
                onChangeText={(texto) => atualizarExercicio(exercicio.id, 'nome', texto)}
              />
              <TextInput
                style={[styles.inputTabela, { flex: 1, marginRight: 5, textAlign: 'center' }]}
                placeholder="3x10"
                placeholderTextColor="#555"
                value={exercicio.reps}
                onChangeText={(texto) => atualizarExercicio(exercicio.id, 'reps', texto)}
              />
              <TextInput
                style={[styles.inputTabela, { flex: 1, textAlign: 'center' }]}
                placeholder="kg"
                placeholderTextColor="#555"
                keyboardType="numeric"
                value={exercicio.carga}
                onChangeText={(texto) => atualizarExercicio(exercicio.id, 'carga', texto)}
              />
            </View>
          ))}

          <TouchableOpacity style={styles.botaoAdicionarLinha} onPress={adicionarExercicio}>
            <Text style={styles.textoBotaoAdicionar}>+ Adicionar Exercício</Text>
          </TouchableOpacity>
        </ScrollView>
      </View>
    );
  }

  // --- TELA INICIAL (HISTÓRICO) ---
  return (
    <View style={styles.containerCentro}>
      <Text style={styles.titulo}>Meus Treinos</Text>
      
      {historico.length === 0 ? (
        <Text style={styles.subtitulo}>Nenhum treino cadastrado</Text>
      ) : (
        <Text style={styles.subtitulo}>Escolha um treino ou crie um novo</Text>
      )}

      <ScrollView style={{width: '100%', paddingHorizontal: 20}}>
        {historico.map((treino) => (
          <View key={treino.id} style={styles.cardTreinoContainer}>
            <TouchableOpacity 
              style={{ flex: 1 }} 
              onPress={() => {
                setPlanilhaAberta(treino);
                setAbaAtual(0);
              }}
            >
              <Text style={styles.textoCardTreino}>{treino.nome}</Text>
              <Text style={styles.textoCardSub}>Divisão de {treino.divisao} dias</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={{ padding: 10 }} 
              onPress={() => confirmarDelecao(treino.id, treino.nome)}
            >
              <Text style={{ fontSize: 24 }}>🗑️</Text>
            </TouchableOpacity>
          </View>
        ))}
      </ScrollView>

      <TouchableOpacity style={styles.botaoMaisLista} onPress={() => {
        setInputValor('');
        setPerguntando(true);
      }}>
        <Text style={styles.textoBotaoMais}>+</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  containerCentro: { flex: 1, backgroundColor: '#121212', alignItems: 'center', paddingTop: 60, paddingBottom: 20 },
  containerApp: { flex: 1, backgroundColor: '#121212', paddingTop: 50 },
  titulo: { fontSize: 28, fontWeight: 'bold', color: '#fff', marginBottom: 5 },
  subtitulo: { fontSize: 16, color: '#aaa', marginBottom: 20, textAlign: 'center' },
  inputGrande: { backgroundColor: '#333', color: '#fff', fontSize: 35, textAlign: 'center', width: 80, height: 80, borderRadius: 15, marginBottom: 30 },
  botaoAcao: { backgroundColor: '#007BFF', paddingVertical: 15, paddingHorizontal: 30, borderRadius: 10 },
  textoBotaoAcao: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
  botaoMaisLista: { backgroundColor: '#007BFF', width: 70, height: 70, borderRadius: 35, justifyContent: 'center', alignItems: 'center', marginTop: 20, marginBottom: 10 },
  textoBotaoMais: { fontSize: 35, color: '#fff', marginTop: -5 },
  cardTreinoContainer: { backgroundColor: '#1e1e1e', padding: 20, borderRadius: 12, marginBottom: 15, borderLeftWidth: 5, borderLeftColor: '#007BFF', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'},
  textoCardTreino: { color: '#fff', fontSize: 20, fontWeight: 'bold' },
  textoCardSub: { color: '#888', fontSize: 14, marginTop: 5 },
  headerPlanilha: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, marginBottom: 20 },
  botaoVoltar: { color: '#007BFF', fontSize: 16, fontWeight: 'bold', width: 70 },
  tituloPlanilha: { color: '#fff', fontSize: 20, fontWeight: 'bold' },
  containerAbas: { flexDirection: 'row', justifyContent: 'center', marginBottom: 20, paddingHorizontal: 10 },
  aba: { paddingVertical: 10, paddingHorizontal: 15, borderBottomWidth: 2, borderBottomColor: 'transparent', marginHorizontal: 5 },
  abaAtiva: { borderBottomColor: '#007BFF' },
  textoAba: { color: '#888', fontSize: 16, fontWeight: 'bold' },
  textoAbaAtiva: { color: '#007BFF' },
  cabecalhoTabela: { flexDirection: 'row', paddingHorizontal: 15, paddingBottom: 10, borderBottomWidth: 1, borderBottomColor: '#333', marginBottom: 10 },
  textoCabecalho: { color: '#aaa', fontSize: 14, fontWeight: 'bold' },
  lista: { flex: 1, paddingHorizontal: 15 },
  linhaTabela: { flexDirection: 'row', marginBottom: 10 },
  inputTabela: { backgroundColor: '#1e1e1e', color: '#fff', padding: 12, borderRadius: 8, fontSize: 16 },
  botaoAdicionarLinha: { backgroundColor: '#1e1e1e', padding: 15, borderRadius: 8, alignItems: 'center', marginTop: 10, marginBottom: 40, borderWidth: 1, borderColor: '#333', borderStyle: 'dashed' },
  textoBotaoAdicionar: { color: '#aaa', fontSize: 16, fontWeight: 'bold' }
});