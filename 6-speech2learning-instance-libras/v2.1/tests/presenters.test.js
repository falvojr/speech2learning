import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatClock, formatDate, gotoLabel, isoDuration, isTitleCasePtBr, SIGN_BUTTON_LABEL, signingFeedback, signLabel, spokenTime, titleCasePtBr } from '../src/adapters/presenters.js';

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

test('signLabel começa pelo texto do botão e traz o horário por extenso', () => {
  assert.equal(signLabel(14), 'Ver em Libras, trecho de 14 segundos');
  assert.equal(signLabel(65), 'Ver em Libras, trecho de 1 minuto e 5 segundos');
  // O nome acessível precisa conter o texto visível (WCAG 2.5.3), senão quem controla a tela por voz não acerta o botão.
  assert.ok(signLabel(0).startsWith(SIGN_BUTTON_LABEL));
});

test('signingFeedback só pede uma mensagem na tela quando a pessoa precisa abrir o VLibras', () => {
  const open = signingFeedback({ requested: true, panelWidth: 300 });
  assert.deepEqual(open, { message: 'Trecho enviado ao VLibras.', visible: false });

  const closed = signingFeedback({ requested: true, panelWidth: 0 });
  assert.equal(closed.visible, true);
  assert.match(closed.message, /Abra o VLibras/);
  assert.doesNotMatch(closed.message, /enviado/, 'com o painel fechado, nada foi enviado ao avatar');

  const unknown = signingFeedback({ requested: true, panelWidth: null });
  assert.equal(unknown.visible, true);
  assert.match(unknown.message, /Se o avatar não aparecer/);
  assert.doesNotMatch(unknown.message, /enviado/, 'sem saber se o painel está aberto, não se afirma que algo foi enviado');

  const unavailable = signingFeedback({ requested: false, panelWidth: 300 });
  assert.equal(unavailable.visible, true);
  assert.match(unavailable.message, /não está disponível/);
});
