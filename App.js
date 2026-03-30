import React, { useState, useEffect, useRef } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, TextInput, Keyboard, ScrollView, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function App() {
  const [telaAtual, setTelaAtual] = useState('TREINOS');
  const [historico, setHistorico] = useState([]);
  const[sessoesFinalizadas, setSessoesFinalizadas] = useState([]);
  const[bancoExercicios, setBancoExercicios] = useState([]);

  const [planilhaAberta, setPlanilhaAberta] = useState(null);
  const[perguntando, setPerguntando] = useState(false);
  const[inputValor, setInputValor] = useState('');
  const[abaAtual, setAbaAtual] = useState(0);
  const [exercicioFocado, setExercicioFocado] = useState(null);

  const scrollViewRef = useRef(null);

  const letras = ['A', 'B', 'C', 'D', 'E'];

  useEffect(() => {
    const carregarTudo = async () => {
      try {
        const treinos = await AsyncStorage.getItem('@meus_treinos');
        const sessoes = await AsyncStorage.getItem('@sessoes_finalizadas');
        const banco = await AsyncStorage.getItem('@banco_exercicios');

        if (treinos) setHistorico(JSON.parse(treinos));
        if (sessoes) setSessoesFinalizadas(JSON.parse(sessoes));
        if (banco) setBancoExercicios(JSON.parse(banco));
      } catch (e) {
        alert('Erro ao carregar dados!');
      }
    };
    carregarTudo();
  },[]);

  const salvarTreinos = async (novaLista) => {
    setHistorico(novaLista);
    await AsyncStorage.setItem('@meus_treinos', JSON.stringify(novaLista));
  };

  const salvarSessoes = async (novaLista) => {
    setSessoesFinalizadas(novaLista);
    await AsyncStorage.setItem('@sessoes_finalizadas', JSON.stringify(novaLista));
  };

  const salvarNoBancoExercicios = async (nome) => {
    if (!nome || !nome.trim()) return;
    const nomeFormatado = nome.trim().toUpperCase();
    if (!bancoExercicios.includes(nomeFormatado)) {
      const novoBanco =[...bancoExercicios, nomeFormatado].sort();
      setBancoExercicios(novoBanco);
      await AsyncStorage.setItem('@banco_exercicios', JSON.stringify(novoBanco));
    }
  };

  const deletarDoBancoExercicios = async (nome) => {
    const novoBanco = bancoExercicios.filter(ex => ex !== nome);
    setBancoExercicios(novoBanco);
    await AsyncStorage.setItem('@banco_exercicios', JSON.stringify(novoBanco));
  };

  const criarTreino = () => {
    const numero = parseInt(inputValor);
    if (numero >= 1 && numero <= 5) {
      let proximoNumero = 1;
      if (historico.length > 0) {
        const numeros = historico.map(t => parseInt(t.nome.replace('Treino ', '')) || 0);
        proximoNumero = Math.max(...numeros) + 1;
      }

      const novoTreino = {
        id: Date.now().toString(),
        nome: `Treino ${proximoNumero}`,
        divisao: numero,
        treinos: Array.from({ length: numero }, () =>[])
      };
      
      salvarTreinos([...historico, novoTreino]);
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
    Alert.alert("Apagar", `Deseja apagar o ${nome}?`,[
      { text: "Cancelar", style: "cancel" },
      { text: "Apagar", style: "destructive", onPress: () => salvarTreinos(historico.filter(t => t.id !== id)) }
    ]);
  };

  const adicionarExercicio = () => {
    const novoHistorico = [...historico];
    const indexTreino = novoHistorico.findIndex(t => t.id === planilhaAberta.id);
    
    novoHistorico[indexTreino].treinos[abaAtual].push({
      id: Date.now().toString(),
      nome: '', series: '', reps: '', carga: '', feito: false
    });

    salvarTreinos(novoHistorico);
    setPlanilhaAberta(novoHistorico[indexTreino]);

    setTimeout(() => {
      if(scrollViewRef.current) {
        scrollViewRef.current.scrollToEnd({ animated: true });
      }
    }, 100);
  };

  const removerExercicio = (idExercicio) => {
    const novoHistorico = [...historico];
    const indexTreino = novoHistorico.findIndex(t => t.id === planilhaAberta.id);
    novoHistorico[indexTreino].treinos[abaAtual] = novoHistorico[indexTreino].treinos[abaAtual].filter(e => e.id !== idExercicio);
    
    salvarTreinos(novoHistorico);
    setPlanilhaAberta(novoHistorico[indexTreino]);
  };

  const atualizarExercicio = (idExercicio, campo, valor) => {
    const novoHistorico =[...historico];
    const indexTreino = novoHistorico.findIndex(t => t.id === planilhaAberta.id);
    const indexExercicio = novoHistorico[indexTreino].treinos[abaAtual].findIndex(e => e.id === idExercicio);
    
    novoHistorico[indexTreino].treinos[abaAtual][indexExercicio][campo] = valor;
    
    salvarTreinos(novoHistorico);
    setPlanilhaAberta(novoHistorico[indexTreino]);
  };

  const aplicarRepsParaTodos = () => {
    const novoHistorico = [...historico];
    const indexTreino = novoHistorico.findIndex(t => t.id === planilhaAberta.id);
    const listaAtual = novoHistorico[indexTreino].treinos[abaAtual];
    
    if (listaAtual.length > 0 && (listaAtual[0].series !== '' || listaAtual[0].reps !== '')) {
      const seriesCopia = listaAtual[0].series;
      const repsCopia = listaAtual[0].reps;
      
      listaAtual.forEach(ex => {
        ex.series = seriesCopia;
        ex.reps = repsCopia;
      });
      
      salvarTreinos(novoHistorico);
      setPlanilhaAberta(novoHistorico[indexTreino]);
      Alert.alert("Sucesso", "Séries e Repetições copiadas para todos os exercícios!");
    } else {
      Alert.alert("Aviso", "Preencha o campo do PRIMEIRO exercício para copiar.");
    }
  };

  const finalizarTreinoDoDia = () => {
    Alert.alert("Finalizar Treino", "Deseja finalizar o treino e salvar no histórico?",[
      { text: "Ainda não", style: "cancel" },
      { text: "Sim, finalizei!", onPress: () => {
        const dataAgora = new Date();
        const dataFormatada = dataAgora.toLocaleDateString('pt-BR');
        const horaFormatada = dataAgora.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

        const registro = {
          id: Date.now().toString(),
          treinoNome: planilhaAberta.nome,
          aba: letras[abaAtual],
          data: dataFormatada,
          hora: horaFormatada
        };

        salvarSessoes([registro, ...sessoesFinalizadas]);

        const novoHistorico =[...historico];
        const indexTreino = novoHistorico.findIndex(t => t.id === planilhaAberta.id);
        novoHistorico[indexTreino].treinos[abaAtual].forEach(ex => ex.feito = false);
        salvarTreinos(novoHistorico);
        setPlanilhaAberta(novoHistorico[indexTreino]);

        Alert.alert("Show!", "Treino registrado no seu Histórico.");
        setPlanilhaAberta(null);
        setTelaAtual('HISTORICO');
      }}
    ]);
  };

  const MenuInferior = () => (
    <View style={styles.navBar}>
      <TouchableOpacity style={styles.navBtn} onPress={() => { setPlanilhaAberta(null); setTelaAtual('TREINOS'); }}>
        <Text style={[styles.navTxt, telaAtual === 'TREINOS' && styles.navTxtAtivo]}>📝 Treinos</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.navBtn} onPress={() => { setPlanilhaAberta(null); setTelaAtual('HISTORICO'); }}>
        <Text style={[styles.navTxt, telaAtual === 'HISTORICO' && styles.navTxtAtivo]}>✅ Histórico</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.navBtn} onPress={() => { setPlanilhaAberta(null); setTelaAtual('EXERCICIOS'); }}>
        <Text style={[styles.navTxt, telaAtual === 'EXERCICIOS' && styles.navTxtAtivo]}>📚 Exercícios</Text>
      </TouchableOpacity>
    </View>
  );

  if (perguntando) {
    return (
      <View style={styles.containerCentro}>
        <Text style={styles.titulo}>Nova Planilha</Text>
        <Text style={styles.subtitulo}>Quantos dias de treino diferentes?</Text>
        <TextInput style={styles.inputGrande} keyboardType="numeric" maxLength={1} value={inputValor} onChangeText={setInputValor} />
        <TouchableOpacity style={styles.botaoAcao} onPress={criarTreino}>
          <Text style={styles.textoBotaoAcao}>Criar Planilha</Text>
        </TouchableOpacity>
        <TouchableOpacity style={{ marginTop: 20 }} onPress={() => setPerguntando(false)}>
          <Text style={{ color: '#aaa', fontSize: 16 }}>Cancelar</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // --- TELA DA PLANILHA ---
  if (planilhaAberta) {
    return (
      <KeyboardAvoidingView 
        style={styles.containerApp} 
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.headerPlanilha}>
          <TouchableOpacity onPress={() => setPlanilhaAberta(null)}>
            <Text style={styles.botaoVoltar}>{"< Voltar"}</Text>
          </TouchableOpacity>
          <Text style={styles.tituloPlanilha}>{planilhaAberta.nome}</Text>
          <View style={{ width: 50 }} />
        </View>

        <View style={styles.containerAbas}>
          {planilhaAberta.treinos.map((_, index) => (
            <TouchableOpacity key={index} style={[styles.aba, abaAtual === index && styles.abaAtiva]} onPress={() => setAbaAtual(index)}>
              <Text style={[styles.textoAba, abaAtual === index && styles.textoAbaAtiva]}>Treino {letras[index]}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.cabecalhoTabela}>
          <Text style={[styles.textoCabecalho, { width: 30 }]}></Text> 
          <Text style={[styles.textoCabecalho, { flex: 2 }]}>Exercício</Text>
          <TouchableOpacity style={{ flex: 1.2, alignItems: 'center' }} onPress={aplicarRepsParaTodos}>
            <Text style={styles.textoCabecalho}>S x R 🔄</Text>
          </TouchableOpacity>
          <Text style={[styles.textoCabecalho, { flex: 1, textAlign: 'center' }]}>Carga</Text>
          <Text style={[styles.textoCabecalho, { width: 30 }]}></Text> 
        </View>

        {/* LISTA DE ROLAGEM (Agora sem os botões no final) */}
        <ScrollView 
          ref={scrollViewRef} 
          style={styles.lista} 
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingBottom: 40 }} // Diminuímos o espaço fantasma pois os botões saíram daqui
        >
          {planilhaAberta.treinos[abaAtual] && planilhaAberta.treinos[abaAtual].map((exercicio) => (
            <View key={exercicio.id}>
              <View style={styles.linhaTabela}>
                
                <TouchableOpacity 
                  style={[styles.checkbox, exercicio.feito && styles.checkboxAtivo]} 
                  onPress={() => atualizarExercicio(exercicio.id, 'feito', !exercicio.feito)}
                >
                  {exercicio.feito && <Text style={{ color: '#fff', fontWeight: 'bold' }}>✓</Text>}
                </TouchableOpacity>

                <TextInput
                  style={[styles.inputTabela, { flex: 2, marginRight: 5, minHeight: 45 }]}
                  placeholder="Nome..."
                  placeholderTextColor="#555"
                  multiline={true}
                  value={exercicio.nome}
                  onFocus={() => {
                    setExercicioFocado(exercicio.id);
                  }}
                  onBlur={() => {
                    setExercicioFocado(null); 
                    salvarNoBancoExercicios(exercicio.nome);
                  }}
                  onChangeText={(texto) => atualizarExercicio(exercicio.id, 'nome', texto)}
                />

                <View style={styles.containerRepsSeparadas}>
                  <TextInput
                    style={styles.inputRepNumber}
                    placeholder="3"
                    placeholderTextColor="#555"
                    keyboardType="numeric"
                    value={exercicio.series}
                    onChangeText={(texto) => atualizarExercicio(exercicio.id, 'series', texto)}
                  />
                  <Text style={{ color: '#aaa', marginHorizontal: 2, fontWeight: 'bold' }}>X</Text>
                  <TextInput
                    style={styles.inputRepNumber}
                    placeholder="15"
                    placeholderTextColor="#555"
                    keyboardType="numeric"
                    value={exercicio.reps}
                    onChangeText={(texto) => atualizarExercicio(exercicio.id, 'reps', texto)}
                  />
                </View>

                <View style={[styles.inputContainerCarga, { flex: 1 }]}>
                  <TextInput
                    style={styles.inputCarga}
                    placeholder="20"
                    placeholderTextColor="#555"
                    keyboardType="numeric"
                    value={exercicio.carga}
                    onChangeText={(texto) => atualizarExercicio(exercicio.id, 'carga', texto)}
                  />
                  <Text style={{ color: '#888', paddingRight: 5 }}>kg</Text>
                </View>

                <TouchableOpacity style={styles.botaoApagarEx} onPress={() => removerExercicio(exercicio.id)}>
                  <Text style={{ color: '#ff4444', fontSize: 18 }}>✖</Text>
                </TouchableOpacity>

              </View>

              {exercicioFocado === exercicio.id && exercicio.nome?.length > 0 && (
                <ScrollView 
                  horizontal 
                  showsHorizontalScrollIndicator={false} 
                  keyboardShouldPersistTaps="always" 
                  style={styles.sugestoesContainer}
                >
                  {bancoExercicios.filter(ex => ex.includes(exercicio.nome.toUpperCase())).map((sugestao, idx) => (
                    <TouchableOpacity 
                      key={idx} 
                      style={styles.sugestaoBotao} 
                      onPressIn={() => {
                        atualizarExercicio(exercicio.id, 'nome', sugestao);
                        setExercicioFocado(null);
                        Keyboard.dismiss();
                      }}
                    >
                      <Text style={styles.sugestaoTexto}>{sugestao}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              )}
            </View>
          ))}
        </ScrollView>

        {/* --- RODAPÉ FIXO AQUI --- */}
        <View style={styles.rodapePlanilha}>
          <TouchableOpacity style={styles.botaoAdicionarLinha} onPress={adicionarExercicio}>
            <Text style={styles.textoBotaoAdicionar}>+ Adicionar Exercício</Text>
          </TouchableOpacity>

          {planilhaAberta.treinos[abaAtual] && planilhaAberta.treinos[abaAtual].length > 0 && (
            <TouchableOpacity style={styles.botaoFinalizarTreino} onPress={finalizarTreinoDoDia}>
              <Text style={styles.textoFinalizarTreino}>🏁 FINALIZAR TREINO 🏁</Text>
            </TouchableOpacity>
          )}
        </View>
        
      </KeyboardAvoidingView>
    );
  }

  // Telas Iniciais continuam idênticas
  if (telaAtual === 'TREINOS') {
    return (
      <View style={styles.containerApp}>
        <View style={styles.containerCentroTop}>
          <Text style={styles.titulo}>Meus Treinos</Text>
          <Text style={styles.subtitulo}>Escolha um treino para hoje</Text>
        </View>

        <ScrollView style={{ width: '100%', paddingHorizontal: 20 }}>
          {historico.map((treino) => (
            <View key={treino.id} style={styles.cardTreinoContainer}>
              <TouchableOpacity style={{ flex: 1 }} onPress={() => { setPlanilhaAberta(treino); setAbaAtual(0); }}>
                <Text style={styles.textoCardTreino}>{treino.nome}</Text>
                <Text style={styles.textoCardSub}>Divisão de {treino.divisao} dias</Text>
              </TouchableOpacity>
              <TouchableOpacity style={{ padding: 10 }} onPress={() => confirmarDelecao(treino.id, treino.nome)}>
                <Text style={{ fontSize: 24 }}>🗑️</Text>
              </TouchableOpacity>
            </View>
          ))}
          <TouchableOpacity style={styles.botaoMaisLista} onPress={() => { setInputValor(''); setPerguntando(true); }}>
            <Text style={styles.textoBotaoMais}>+</Text>
          </TouchableOpacity>
        </ScrollView>
        <MenuInferior />
      </View>
    );
  }

  if (telaAtual === 'HISTORICO') {
    return (
      <View style={styles.containerApp}>
        <View style={styles.containerCentroTop}>
          <Text style={styles.titulo}>Histórico</Text>
          <Text style={styles.subtitulo}>Seus treinos finalizados</Text>
        </View>
        <ScrollView style={{ width: '100%', paddingHorizontal: 20 }}>
          {sessoesFinalizadas.length === 0 ? <Text style={styles.textoVazio}>Nenhum treino finalizado ainda.</Text> : null}
          {sessoesFinalizadas.map((sessao) => (
            <View key={sessao.id} style={styles.cardHistorico}>
              <Text style={styles.historicoNome}>{sessao.treinoNome} - Treino {sessao.aba}</Text>
              <Text style={styles.historicoData}>📅 {sessao.data} às {sessao.hora}</Text>
            </View>
          ))}
        </ScrollView>
        <MenuInferior />
      </View>
    );
  }

  if (telaAtual === 'EXERCICIOS') {
    return (
      <View style={styles.containerApp}>
        <View style={styles.containerCentroTop}>
          <Text style={styles.titulo}>Exercícios</Text>
          <Text style={styles.subtitulo}>Sua biblioteca salva</Text>
        </View>
        <ScrollView style={{ width: '100%', paddingHorizontal: 20 }}>
          {bancoExercicios.length === 0 ? <Text style={styles.textoVazio}>Digite exercícios na planilha para salvá-los automaticamente.</Text> : null}
          {bancoExercicios.map((ex, idx) => (
            <View key={idx} style={styles.cardExercicioBanco}>
              <Text style={{ color: '#fff', fontSize: 16, flex: 1 }}>{ex}</Text>
              <TouchableOpacity onPress={() => deletarDoBancoExercicios(ex)}>
                <Text style={{ color: '#ff4444', fontSize: 18 }}>🗑️</Text>
              </TouchableOpacity>
            </View>
          ))}
        </ScrollView>
        <MenuInferior />
      </View>
    );
  }
}

const styles = StyleSheet.create({
  containerApp: { flex: 1, backgroundColor: '#121212', paddingTop: 50 },
  containerCentro: { flex: 1, backgroundColor: '#121212', alignItems: 'center', justifyContent: 'center' },
  containerCentroTop: { alignItems: 'center', marginBottom: 20 },
  titulo: { fontSize: 28, fontWeight: 'bold', color: '#fff', marginBottom: 5 },
  subtitulo: { fontSize: 16, color: '#aaa', textAlign: 'center' },
  textoVazio: { color: '#666', textAlign: 'center', marginTop: 30, fontSize: 16 },
  navBar: { flexDirection: 'row', backgroundColor: '#1e1e1e', borderTopWidth: 1, borderColor: '#333', paddingBottom: 25, paddingTop: 10 },
  navBtn: { flex: 1, alignItems: 'center' },
  navTxt: { color: '#888', fontSize: 14, fontWeight: 'bold' },
  navTxtAtivo: { color: '#007BFF' },
  inputGrande: { backgroundColor: '#333', color: '#fff', fontSize: 35, textAlign: 'center', width: 80, height: 80, borderRadius: 15, marginBottom: 30 },
  botaoAcao: { backgroundColor: '#007BFF', paddingVertical: 15, paddingHorizontal: 30, borderRadius: 10 },
  textoBotaoAcao: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
  botaoMaisLista: { backgroundColor: '#007BFF', width: 70, height: 70, borderRadius: 35, justifyContent: 'center', alignItems: 'center', alignSelf: 'center', marginTop: 20, marginBottom: 40 },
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
  cabecalhoTabela: { flexDirection: 'row', paddingHorizontal: 15, paddingBottom: 10, borderBottomWidth: 1, borderBottomColor: '#333', marginBottom: 10, alignItems: 'center' },
  textoCabecalho: { color: '#aaa', fontSize: 14, fontWeight: 'bold' },
  lista: { flex: 1, paddingHorizontal: 10 },
  linhaTabela: { flexDirection: 'row', marginBottom: 10, alignItems: 'center' },
  inputTabela: { backgroundColor: '#1e1e1e', color: '#fff', padding: 10, borderRadius: 8, fontSize: 14 },
  containerRepsSeparadas: { flex: 1.2, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginRight: 5 },
  inputRepNumber: { backgroundColor: '#1e1e1e', color: '#fff', flex: 1, paddingVertical: 10, borderRadius: 8, fontSize: 14, textAlign: 'center' },
  checkbox: { width: 30, height: 30, borderWidth: 2, borderColor: '#555', borderRadius: 6, marginRight: 8, justifyContent: 'center', alignItems: 'center' },
  checkboxAtivo: { backgroundColor: '#28A745', borderColor: '#28A745' },
  inputContainerCarga: { flexDirection: 'row', backgroundColor: '#1e1e1e', borderRadius: 8, alignItems: 'center', paddingRight: 5 },
  inputCarga: { flex: 1, color: '#fff', padding: 10, fontSize: 14, textAlign: 'center' },
  botaoApagarEx: { width: 30, alignItems: 'center', justifyContent: 'center', marginLeft: 5 },
  
  // --- NOVOS ESTILOS DO RODAPÉ FIXO ---
  rodapePlanilha: { paddingHorizontal: 15, paddingTop: 10, paddingBottom: 20, backgroundColor: '#121212', borderTopWidth: 1, borderColor: '#333' },
  botaoAdicionarLinha: { backgroundColor: '#1e1e1e', padding: 15, borderRadius: 8, alignItems: 'center', marginBottom: 10, borderWidth: 1, borderColor: '#333', borderStyle: 'dashed' },
  textoBotaoAdicionar: { color: '#aaa', fontSize: 16, fontWeight: 'bold' },
  botaoFinalizarTreino: { backgroundColor: '#28A745', padding: 15, borderRadius: 8, alignItems: 'center' },
  textoFinalizarTreino: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
  
  sugestoesContainer: { flexDirection: 'row', marginBottom: 10, marginLeft: 40 },
  sugestaoBotao: { backgroundColor: '#333', paddingVertical: 5, paddingHorizontal: 10, borderRadius: 15, marginRight: 10 },
  sugestaoTexto: { color: '#fff', fontSize: 12 },
  cardHistorico: { backgroundColor: '#1e1e1e', padding: 15, borderRadius: 10, marginBottom: 10, borderLeftWidth: 5, borderLeftColor: '#28A745' },
  historicoNome: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
  historicoData: { color: '#888', fontSize: 14, marginTop: 5 },
  cardExercicioBanco: { backgroundColor: '#1e1e1e', padding: 15, borderRadius: 10, marginBottom: 10, flexDirection: 'row' }
});