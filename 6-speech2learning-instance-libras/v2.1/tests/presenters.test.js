import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatClock, formatDate, glossaryLabel, gotoLabel, isoDuration, isTitleCasePtBr, librasStatusMessage, relayStoppedMessage, SIGN_BUTTON_LABEL, signingFraction, spokenTime, titleCasePtBr } from '../src/adapters/presenters.js';

test('formatClock escreve minutos e segundos, e horas quando houver', () => {
  assert.equal(formatClock(0), '0:00');
  assert.equal(formatClock(20), '0:20');
  assert.equal(formatClock(20.9), '0:20');
  assert.equal(formatClock(65), '1:05');
  assert.equal(formatClock(3723), '1:02:03');
  assert.equal(formatClock(-5), '0:00');
  assert.equal(formatClock(NaN), '0:00');
});

test('spokenTime lê o horário por extenso, com singular e plural', () => {
  assert.equal(spokenTime(0), '0 segundos');
  assert.equal(spokenTime(1), '1 segundo');
  assert.equal(spokenTime(20), '20 segundos');
  assert.equal(spokenTime(60), '1 minuto');
  assert.equal(spokenTime(65), '1 minuto e 5 segundos');
  assert.equal(spokenTime(120), '2 minutos');
  assert.equal(spokenTime(3600), '1 hora');
  assert.equal(spokenTime(3723), '1 hora, 2 minutos e 3 segundos');
});

test('isoDuration segue o formato ISO 8601', () => {
  assert.equal(isoDuration(0), 'PT0S');
  assert.equal(isoDuration(20), 'PT20S');
  assert.equal(isoDuration(60), 'PT1M');
  assert.equal(isoDuration(65), 'PT1M5S');
  assert.equal(isoDuration(3600), 'PT1H');
  assert.equal(isoDuration(3723), 'PT1H2M3S');
});

test('formatDate escreve a data no formato do Brasil e ignora o que não for data ISO', () => {
  assert.equal(formatDate('2026-11-28'), '28/11/2026');
  assert.equal(formatDate('2026-1-5'), '');
  assert.equal(formatDate('hoje'), '');
  assert.equal(formatDate(undefined), '');
});

test('gotoLabel traz o horário escrito e por extenso', () => {
  assert.equal(gotoLabel(20), '0:20, ir para 20 segundos');
  assert.equal(gotoLabel(65), '1:05, ir para 1 minuto e 5 segundos');
});

test('titleCasePtBr põe artigos, preposições e conjunções do meio em minúscula e o resto em maiúscula', () => {
  assert.equal(titleCasePtBr('player acessível'), 'Player Acessível');
  assert.equal(titleCasePtBr('ajustes de leitura'), 'Ajustes de Leitura');
  assert.equal(titleCasePtBr('como usar'), 'Como Usar');
  assert.equal(titleCasePtBr('apresentação da pesquisa Speech2Learning'), 'Apresentação da Pesquisa Speech2Learning');
  assert.equal(titleCasePtBr('a pesquisa e o avatar de libras'), 'A Pesquisa e o Avatar de Libras');
  assert.equal(titleCasePtBr('notas sobre acessibilidade'), 'Notas sobre Acessibilidade');
  assert.equal(titleCasePtBr('o que é a libras'), 'O Que É a Libras', '"que" não fica em minúscula, porque pode ser pronome');
  assert.equal(titleCasePtBr('  vídeos   do   curso  '), 'Vídeos do Curso', 'espaços repetidos viram um só');
});

test('titleCasePtBr abre com maiúscula a primeira palavra, a última e a que vem depois de dois-pontos', () => {
  assert.equal(titleCasePtBr('de volta ao início'), 'De Volta ao Início');
  assert.equal(titleCasePtBr('aula 1: o começo de tudo para'), 'Aula 1: O Começo de Tudo Para');
  assert.equal(titleCasePtBr('mais ajustes: acompanhar, pausar e legendas'), 'Mais Ajustes: Acompanhar, Pausar e Legendas');
  assert.equal(titleCasePtBr('(novo) guia de uso'), '(Novo) Guia de Uso', 'pontuação no começo da palavra não atrapalha');
});

test('titleCasePtBr não mexe em siglas, em nomes com maiúscula no meio nem em palavras com número', () => {
  assert.equal(titleCasePtBr('Revolução das IAs Generativas'), 'Revolução das IAs Generativas');
  assert.equal(titleCasePtBr('uso do VLibras na USP'), 'Uso do VLibras na USP');
  assert.equal(titleCasePtBr('pesquisa speech2learning'), 'Pesquisa speech2learning', 'palavra com número fica como veio');
  assert.equal(titleCasePtBr('guia do iPhone'), 'Guia do iPhone');
  assert.equal(titleCasePtBr(''), '');
  assert.equal(titleCasePtBr(undefined), '');
});

test('isTitleCasePtBr aceita só o título já em Title Case', () => {
  for (const title of ['Player Acessível', 'Ajustes de Leitura', 'Vídeos', 'Como Usar', 'Transcrição', 'Revolução das IAs Generativas', 'Apresentação da Pesquisa Speech2Learning']) {
    assert.equal(isTitleCasePtBr(title), true, title);
  }
  for (const title of ['Player acessível', 'Ajustes De Leitura', 'Como usar', 'Apresentação da pesquisa Speech2Learning', 'A Pesquisa E O Avatar']) {
    assert.equal(isTitleCasePtBr(title), false, title);
  }
});

test('o botão de ver o trecho em Libras tem um nome só, que diz a ação e o alvo', () => {
  assert.equal(SIGN_BUTTON_LABEL, 'Ver trecho atual em Libras');
});

test('librasStatusMessage tem um texto para cada estado do pedido, e só diz "enviado" quando o avatar respondeu', () => {
  const states = ['sem-trecho', 'indisponivel', 'abrindo', 'preparando', 'sinalizando', 'concluido', 'interrompido', 'enviado', 'sem-resposta', 'demorou'];
  const messages = states.map((status) => librasStatusMessage(status, { time: '0:14' }));
  assert.ok(messages.every((message) => message.length > 10), 'todos os estados têm texto');
  assert.equal(new Set(messages).size, states.length, 'cada estado tem o seu texto');

  assert.equal(librasStatusMessage('enviado', { time: '0:14' }), 'Trecho de 0:14 enviado ao avatar.');
  assert.equal(librasStatusMessage('enviado'), 'Trecho enviado ao avatar.');
  for (const status of states.filter((state) => state !== 'enviado')) {
    assert.doesNotMatch(librasStatusMessage(status, { time: '0:14' }), /enviado/, `${status}: nada foi enviado ao avatar`);
  }
  assert.equal(librasStatusMessage('sinalizando', { time: '0:14' }), 'O avatar está sinalizando o trecho de 0:14.');
  assert.equal(librasStatusMessage('concluido', { time: '0:14' }), 'O avatar terminou o trecho de 0:14.');
  assert.equal(librasStatusMessage('concluido'), 'O avatar terminou o trecho.');
  assert.match(librasStatusMessage('interrompido'), /fechado/, 'diz que o painel foi fechado');
  assert.match(librasStatusMessage('preparando'), /meio minuto/, 'avisa que a primeira vez demora');
  assert.match(librasStatusMessage('sem-resposta'), /VPN/, 'aponta a rede como causa provável');
  assert.equal(librasStatusMessage('qualquer-outro'), '');
});

test('com o Libras trecho a trecho ligado, o aviso diz também o que o vídeo faz, e sem ele os avisos continuam os mesmos', () => {
  assert.equal(librasStatusMessage('sinalizando', { time: '0:14', relay: true }), 'O avatar está sinalizando o trecho de 0:14. O vídeo segue quando ele terminar.');
  assert.equal(librasStatusMessage('concluido', { time: '0:14', relay: true }), 'O avatar terminou o trecho de 0:14. O vídeo segue.');
  assert.equal(librasStatusMessage('sinalizando', { time: '0:14', relay: false }), 'O avatar está sinalizando o trecho de 0:14.');
  assert.match(librasStatusMessage('revezamento-ligado'), /para no fim de cada trecho.*espera o avatar.*segue sozinho/);
  assert.equal(librasStatusMessage('revezamento-desligado'), 'Libras trecho a trecho desligado.');
  assert.equal(librasStatusMessage('revezamento-seguiu'), 'O vídeo seguiu sem esperar o avatar.');
});

test('relayStoppedMessage explica por que o revezamento desligou e diz que o vídeo ficou parado', () => {
  for (const reason of ['sem-resposta', 'demorou', 'indisponivel', 'interrompido', 'sem-confirmacao']) {
    const message = relayStoppedMessage(reason, { time: '0:14' });
    assert.match(message, /Libras trecho a trecho foi desligado/, `${reason}: diz que desligou`);
    assert.match(message, /vídeo ficou parado: toque nele para seguir/, `${reason}: diz como seguir`);
  }
  assert.match(relayStoppedMessage('sem-confirmacao', { time: '0:14' }), /não informou quando o avatar terminou o trecho de 0:14/);
  assert.match(relayStoppedMessage('sem-resposta'), /VPN/, 'repete a causa provável de a rede bloquear a tradução');
  assert.match(relayStoppedMessage('interrompido'), /fechado/);
  assert.match(relayStoppedMessage('qualquer-outro'), /não terminou o trecho/, 'um motivo desconhecido ainda diz que o avatar não terminou');
});

test('glossaryLabel diz quantos termos o glossário tem, no singular e no plural', () => {
  assert.equal(glossaryLabel(7), 'Glossário (7 termos)');
  assert.equal(glossaryLabel(1), 'Glossário (1 termo)');
});

test('signingFraction diz quanto do trecho o avatar já sinalizou, sempre entre 0 e 1', () => {
  assert.equal(signingFraction({ count: 4, max: 10 }), 0.4);
  assert.equal(signingFraction({ count: 10, max: 10 }), 1);
  assert.equal(signingFraction({ count: 12, max: 10 }), 1, 'nunca passa de 1');
  assert.equal(signingFraction({ count: 0, max: 10 }), 0);
  assert.equal(signingFraction({ count: 3, max: 0 }), 0, 'sem o total, a barra fica vazia');
  assert.equal(signingFraction(), 0);
});
