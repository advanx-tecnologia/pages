// Textos e regras do diagnóstico (CONTEUDO-v2.md). Mudou texto, peso ou regra: só aqui.
// Resposta = índice da opção: a = {P1: 0, P2: 3, ..., nome: 'Ana'}.
const CFG = (() => {
  const o = (t, v, eco) => ({t, eco, ...v});

  const etapas = [
    {nome:'Raio-X do negócio', medalha:'Raio-X feito', previa:'Já sei o tamanho do jogo. Agora vamos ver como você atende quem chega.'},
    {nome:'Atendimento', medalha:'Atendimento mapeado', previa:'Já dá para ver quantos contatos podem estar esfriando. Falta olhar a rotina do time.'},
    {nome:'Rotina do time', medalha:'Rotina medida', previa:'Sua conta de horas repetitivas está pronta. Última etapa: como a IA entra hoje.'},
    {nome:'IA e metas', medalha:'Rota traçada', previa:'Pronto. Seu nível, seu gargalo e o dinheiro na mesa já estão calculados.'},
  ];

  const perguntas = [
    {id:'P1', e:0, q:'{nome}, qual é o seu papel na empresa?', o:[
      o('Sou dono ou sócio', {peso:15}, 'Então a decisão passa por você. Isso encurta muito o caminho.'),
      o('Sou diretor ou gerente', {peso:11}, 'Você vê o negócio de cima. Vai ser fácil responder o resto.'),
      o('Coordeno uma área', {peso:7}, 'Quem coordena sente primeiro onde o time trava.'),
      o('Faço parte do time', {peso:4}, 'Ótimo. Quem está na operação sabe onde o tempo vai embora.')]},
    {id:'P2', e:0, q:'Quantas pessoas trabalham com você, contando você?', o:[
      o('Só eu', {peso:3, calc:1}, 'Tudo passa por você. A IA pode ser o primeiro "funcionário" que não cansa.'),
      o('2 a 5', {peso:8, calc:2}, 'Time enxuto: cada hora que sobra faz diferença.'),
      o('6 a 20', {peso:13, calc:6}, 'Nesse tamanho, o que não está escrito começa a se perder entre as pessoas.'),
      o('21 a 100', {peso:17, calc:21}, 'Com esse time, um ganho pequeno por pessoa vira muito no fim do mês.'),
      o('Mais de 100', {peso:20, calc:101}, 'Nessa escala, qualquer tarefa repetida se multiplica por cem.')]},
    {id:'P3', e:0, q:'Quanto você fatura em média por mês?', o:[
      o('Até R$ 20 mil', {peso:3}, 'Fase de crescer. Aqui, cada contato que vira venda pesa.'),
      o('R$ 20 mil a R$ 100 mil', {peso:10}, 'Negócio rodando. Agora é fazer render mais sem aumentar o custo.'),
      o('R$ 100 mil a R$ 500 mil', {peso:18}, a => a.P2 === 1 ? 'Faturamento alto para um time desse tamanho. Tem gente fazendo muito.' : 'Operação séria. Aqui, minutos perdidos viram dinheiro perdido.'),
      o('R$ 500 mil a R$ 2 milhões', {peso:25}, 'Nesse patamar, organizar o que já existe costuma render mais que vender mais.'),
      o('Acima de R$ 2 milhões', {peso:30}, 'Empresa grande. A pergunta é onde a IA tira peso do time.'),
      o('Prefiro não dizer', {peso:8}, 'Tudo bem. O diagnóstico funciona do mesmo jeito.')]},
    {id:'P4', e:1, q:'Quantos contatos novos chegam por semana (WhatsApp, Instagram, site, telefone)?', o:[
      o('Menos de 10', {peso:2, calc:5}, 'Poucos contatos. Então cada um precisa de resposta boa e rápida.'),
      o('10 a 35', {peso:5, calc:20}, 'Dá umas 2 a 5 pessoas por dia querendo falar com você.'),
      o('35 a 100', {peso:8, calc:65}, 'Mais de 5 por dia. Aqui já fica difícil responder todo mundo na hora.'),
      o('Mais de 100', {peso:10, calc:120}, 'Volume alto. Sem ajuda, alguém sempre fica esperando.')]},
    {id:'P5', e:1, q:'Em horário comercial, quanto tempo leva para alguém responder um contato novo?', o:[
      o('Poucos minutos', {nota:90, perda:0}, 'Rápido. Isso já te coloca na frente de muita gente.'),
      o('Até 1 hora', {nota:65, perda:.05}, 'Razoável. Mas quem pesquisa costuma chamar mais de um lugar ao mesmo tempo.'),
      o('No mesmo dia', {nota:40, perda:.10}, 'Até lá, a pessoa pode já ter fechado com quem respondeu primeiro.'),
      o('No dia seguinte ou depois', {nota:15, perda:.15}, a => a.P4 >= 2 ? 'Com esse volume, muita gente desiste antes da resposta.' : 'Cada contato que esfria é uma venda que nem chegou a começar.')]},
    {id:'P6', e:1, q:'Chega uma mensagem às 21h de um sábado. O que acontece?', o:[
      o('Uma IA ou sistema responde na hora', {nota:95, perda:0}, 'Seu atendimento não dorme. Ponto para você.'),
      o('Alguém responde do celular, quando vê', {nota:50, perda:.10}, 'Funciona, mas cobra o fim de semana de alguém.'),
      o('Fica para o próximo dia útil', {nota:20, perda:.20}, 'A mensagem espera até segunda. O cliente, nem sempre.'),
      o('Às vezes se perde no meio das outras', {nota:5, perda:.30}, 'Essa é das mais comuns. E das mais caras.')]},
    {id:'P7', e:1, q:'Quanto vale, em média, uma venda ou um cliente novo para você?', o:[
      o('Até R$ 500', {calc:300}, 'Ticket menor pede volume. Responder rápido vira tudo.'),
      o('R$ 500 a R$ 2 mil', {calc:1200}, 'Cada contato perdido já faz falta no caixa.'),
      o('R$ 2 mil a R$ 10 mil', {calc:5000}, 'Com esse ticket, um contato esquecido pesa no mês.'),
      o('Mais de R$ 10 mil', {calc:12000}, 'Aqui, um único cliente que esfriou pode pagar muita coisa.')]},
    {id:'P8', e:2, q:'Uma pessoa do seu time gasta quantas horas por semana em tarefa repetitiva? (copiar dado, responder a mesma pergunta, montar relatório)', o:[
      o('Até 2 horas', {nota:85, calc:1}, 'Pouco. Seu time já se livrou de boa parte do trabalho braçal.'),
      o('2 a 5 horas', {nota:60, calc:3.5}, 'É quase meio dia por semana, por pessoa.'),
      o('5 a 10 horas', {nota:35, calc:7.5}, 'Isso é um dia inteiro por semana fazendo o que uma máquina faria.'),
      o('Mais de 10 horas', {nota:15, calc:12}, a => a.P2 === 0 ? 'Mais de um dia por semana seu, só nisso.' : 'Multiplica isso pelo time. Dá um susto.')]},
    {id:'P9', e:2, q:a => a.P2 === 0 ? 'Quanto vale uma hora do seu trabalho?' : 'Quanto custa, em média, uma hora de trabalho de alguém do time? (salário e encargos divididos pelas horas)', o:[
      o('Até R$ 25', {calc:20}, 'Anotado. Vamos usar isso na conta.'),
      o('R$ 25 a R$ 50', {calc:37}, 'Anotado. Vamos usar isso na conta.'),
      o('R$ 50 a R$ 100', {calc:75}, 'Hora cara. Cada hora repetitiva pesa mais.'),
      o('Mais de R$ 100', {calc:120}, 'Hora bem cara. Essa gente devia estar só no que exige cabeça.'),
      o('Não sei', {calc:30}, 'Sem problema. Uso uma estimativa e mostro isso no resultado.')]},
    {id:'P10', e:2, q:'Os processos da empresa estão escritos em algum lugar?', o:[
      o('Está tudo escrito e o time segue', {nota:90}, 'Isso é raro. E é o que deixa a IA trabalhar direito.'),
      o('Parte escrita, parte na cabeça das pessoas', {nota:55}, 'O mais comum. A parte que está na cabeça é a que trava quando alguém falta.'),
      o('Cada um faz do seu jeito', {nota:25}, 'Então o resultado depende de quem atende. A IA precisa de um jeito só.'),
      o('Está tudo na minha cabeça', {nota:10}, a => a.P1 === 0 ? 'Então a empresa depende de você estar lá. Dá para mudar isso.' : 'Quando a pessoa sai, o processo sai junto.')]},
    {id:'P11', e:2, q:'Quando um contato não responde ou não fecha, o que acontece?', o:[
      o('Recebe mensagens automáticas, com prazo', {nota:90}, 'Seu acompanhamento já roda sozinho.'),
      o('Alguém lembra e manda à mão', {nota:50}, 'Funciona até o dia em que a pessoa esquece.'),
      o('Só quando dá tempo', {nota:25}, 'E quase nunca dá. Muita venda mora nesse segundo contato.'),
      o('Quase nunca', {nota:5}, 'Aqui costuma estar um dos maiores vazamentos.')]},
    {id:'P12', e:3, q:'Como a IA entra no seu negócio hoje?', o:[
      o('A IA já faz tarefas sozinha no negócio', {nota:95}, 'Você está à frente. Agora é ampliar.'),
      o('O time usa ChatGPT, Claude ou parecido todo dia', {nota:60}, 'Bom começo. Mas cada um usando do seu jeito ainda não vira processo.'),
      o('Uso de vez em quando, sozinho', {nota:30}, 'Você já viu do que ela é capaz. Falta colocar para trabalhar.'),
      o('Ainda não uso', {nota:5}, 'Tudo bem. Muita empresa está nesse ponto, e é o ponto de partida mais simples.')]},
    {id:'P13', e:3, q:'Onde ficam as informações de clientes e vendas?', o:[
      o('Num CRM ou sistema que todos usam', {nota:85}, 'Ótimo. A IA precisa de dado organizado, e você já tem.'),
      o('Em planilhas', {nota:50}, 'Dá para trabalhar. Só não conversa sozinho com o resto.'),
      o('Espalhadas entre WhatsApp, e-mail e papel', {nota:20}, 'Então ninguém tem a foto inteira do cliente.'),
      o('Não guardo de forma organizada', {nota:5}, 'Começar por aqui muda muita coisa depois.')]},
    {id:'P14', e:3, q:'Se pudéssemos resolver uma coisa, o que seria?', o:[
      o('Vender mais', {meta:'lista'}, 'Então vamos olhar para quem chega e para quem some.'),
      o('Gastar menos tempo e dinheiro', {meta:'financeiro'}, 'Então vamos olhar para o que o time repete toda semana.'),
      o('Os dois', {meta:'sdr'}, 'Mais lucro e menos custo. Dá para atacar os dois.'),
      o('Organizar a casa antes de crescer', {meta:'crm'}, 'Faz sentido. Crescer bagunçado custa caro.'),
      o('Outro', {outro:true}, 'Anotado. Vamos olhar isso com você.')]},
    {id:'P15', e:3, q:'Quando você quer ver isso funcionando?', o:[
      o('O quanto antes', {peso:15, urg:'Já'}, 'Então vale ver seu resultado com calma agora.'),
      o('Este mês', {peso:15, urg:'Este mês'}, 'Então vale ver seu resultado com calma agora.'),
      o('Nos próximos 3 meses', {peso:9, urg:'Próximos 90 dias'}, 'Dá tempo de planejar direito.'),
      o('Só estou pesquisando', {peso:2, urg:'Só pesquisando'}, 'Tudo bem. O diagnóstico já te mostra o mapa.')]},
  ];

  const agentes = {
    atendente:['Atendente 24 horas','Responde seus clientes na hora, de dia, de noite e no fim de semana, e registra tudo no CRM.'],
    followup:['Follow-up automático','Volta a falar com quem não respondeu, no prazo certo, sem ninguém lembrar.'],
    sdr:['SDR com IA','Conversa com os contatos novos, entende o que cada um precisa e passa para o time quem está pronto.'],
    suporte:['Suporte ao cliente com IA','Responde as dúvidas de sempre dos seus clientes, sempre do mesmo jeito.'],
    painel:['Painel e relatórios','Junta os números da operação num painel, sem alguém montar planilha toda semana.'],
    conteudo:['IA que pesquisa, escreve e publica conteúdo','Cuida do conteúdo da empresa do começo ao fim, com a sua revisão.'],
    crm:['CRM','Coloca cliente, conversa e venda num lugar só, que todo o time enxerga.'],
    financeiro:['IA no financeiro','Cuida das tarefas repetidas do financeiro.'],
    lista:['Criação de lista e abordagem em massa','Monta listas de possíveis clientes e faz o primeiro contato com cada um.'],
  };

  // ordem das dimensões = desempate
  const dims = [
    {nome:'Atendimento', de:['P5','P6'], ag:['atendente','followup'], texto:'Seu gargalo está em quem chega. Contato que espera esfria, e quem pesquisa costuma chamar mais de um lugar ao mesmo tempo. Uma IA ligada ao seu WhatsApp responde na hora, inclusive à noite, no fim de semana e no feriado, e passa para o time quem está pronto para comprar.'},
    {nome:'Automação', de:['P11'], ag:['followup','sdr'], texto:'Seu gargalo está no segundo contato. Muita venda acontece depois do "vou pensar", e hoje esse acompanhamento depende de alguém lembrar. A IA manda a mensagem certa no prazo certo, sem ninguém precisar cobrar.'},
    {nome:'Processos', de:['P10'], ag:['suporte','painel'], texto:'Seu gargalo é o jeito de fazer que está na cabeça das pessoas. Enquanto isso não está escrito, cada atendimento sai de um jeito e a empresa depende de quem está presente. Colocar o processo no papel é o primeiro passo para a IA trabalhar como o seu time trabalha.'},
    {nome:'Adoção', de:['P12'], ag:['conteudo','atendente'], texto:'Seu gargalo é começar. Você sabe que a IA pode ajudar, mas não sabe por onde entrar, e é aqui que muita empresa se perde testando ferramenta. O caminho mais curto é escolher uma tarefa que dói e colocar a IA para fazer só ela, bem feita.'},
    {nome:'Dados', de:['P13'], ag:['crm','painel'], texto:'Seu gargalo é a informação espalhada. Cliente no WhatsApp, venda na planilha, histórico na cabeça de alguém. Sem um lugar só, ninguém enxerga o todo, e a IA também não. Juntar isso num CRM é o que destrava o resto.'},
    {nome:'Tempo do time', de:['P8'], ag:['financeiro','painel'], texto:'Seu gargalo são as horas que o time gasta repetindo tarefa. Copiar dado, responder a mesma pergunta, montar o mesmo relatório. Isso é exatamente o tipo de trabalho que a IA faz bem, e devolve gente para o que exige gente.'},
  ];

  const niveis = [
    ['Tudo na mão','O negócio roda no braço. As respostas, os lembretes e os relatórios dependem de alguém fazer. Funciona, mas cada cliente a mais pede mais horas de alguém.'],
    ['Primeiros testes','A IA já apareceu por aqui, mas de vez em quando e sem ligação com o dia a dia. O ganho existe, só que fica com quem lembrou de usar.'],
    ['IA no dia a dia','O time usa IA com frequência, cada um do seu jeito. O próximo salto é transformar esse uso solto em tarefas que rodam sozinhas, sempre do mesmo jeito.'],
    ['IA no processo','Parte do trabalho já roda com IA e dado organizado. O que falta é ligar as pontas: atendimento, acompanhamento e números conversando entre si.'],
    ['Negócio que roda com IA','A IA trabalha junto com o time em várias áreas, e as pessoas ficam com o que exige gente. É assim que a Advanx funciona hoje. Daqui, o jogo é ampliar.'],
  ];

  return {etapas, perguntas, agentes, dims, niveis, semanas:4.33, fechamento:.10, tetoPerda:.40, medalhaMs:2000};
})();

const num = v => Math.round(v).toLocaleString('pt-BR');

function calcular(a){
  const r = id => CFG.perguntas.find(p => p.id === id).o[a[id]];
  const score = Math.round(['P1','P2','P3','P4','P15'].reduce((s, id) => s + r(id).peso, 0) / 90 * 100);
  const faixa = score >= 70 ? 'A' : score >= 55 ? 'B' : score >= 40 ? 'C' : 'D';

  const dims = CFG.dims.map(d => ({...d, nota: d.de.reduce((s, id) => s + r(id).nota, 0) / d.de.length}));
  const media = Math.round(dims.reduce((s, d) => s + d.nota, 0) / dims.length);
  const nivel = Math.max(1, Math.ceil(media / 20));
  const [gargalo, segundo, terceiro] = [...dims].sort((x, y) => x.nota - y.nota);

  const horas = r('P8').calc * r('P2').calc * CFG.semanas;
  const valorA = horas * r('P9').calc;
  const contatos = r('P4').calc * Math.min(r('P5').perda + r('P6').perda, CFG.tetoPerda) * CFG.semanas;
  const valorB = contatos * CFG.fechamento * r('P7').calc;
  const total = Math.round((valorA + valorB) / 100) * 100;
  const alto = total > 100000;
  const piso = Math.floor(total / 50000) * 50;
  const totalTela = alto ? `R$ ${num(piso)} a ${num(piso + 50)} mil` : `cerca de R$ ${num(total)}`;
  const linha = v => alto ? `R$ ${num(v / 1000)} mil` : `R$ ${num(v)}`;

  const agentes = [];
  const pega = (lista, n) => { for (const k of lista) if (n && !agentes.includes(k)) { agentes.push(k); n--; } return n; };
  pega(gargalo.ag, 2);
  if (pega(segundo.ag, 1)) pega(terceiro.ag, 1);
  if (pega([r('P14').meta].filter(Boolean), 1)) pega(terceiro.ag, 1); // "Outro" não tem agente próprio

  return {
    score, faixa, dims, media, nivel, gargalo, agentes,
    horas: Math.round(horas), contatos: Math.round(contatos), valorA, valorB, total, totalTela,
    linhaA: linha(valorA), linhaB: linha(valorB),
    secretaria: r('P4').calc >= 35 && dims[0].nota < 60,
  };
}

if (typeof module !== 'undefined') module.exports = {CFG, calcular};
