import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createTranscript } from '../src/core/entities.js';
import { applyGlossary, createGlossary } from '../src/core/use-cases/apply-glossary.js';

const transcriptOf = (texts, version = 'v0') =>
  createTranscript({ language: 'pt-BR', version, segments: texts.map((text, i) => ({ start: i * 2, end: i * 2 + 2, text })) });

const textsOf = (transcript) => transcript.segments.map((segment) => segment.text);

test('createGlossary monta uma regra por erro e ignora comentários e seções ausentes', () => {
  const rules = createGlossary({ _sobre: ['um comentário'], corrigir: { Venilton: ['V. Newton', 'Benilton'] } });
  assert.deepEqual(rules.map((rule) => [rule.wrong, rule.correct, rule.midSentenceOnly]), [['V. Newton', 'Venilton', false], ['Benilton', 'Venilton', false]]);
  assert.deepEqual(createGlossary({}), []);
});

test('createGlossary põe as formas mais longas primeiro e ignora erro igual à forma certa', () => {
  const rules = createGlossary({ corrigir: { VLibras: ['Libras', 'Vê Libras', 'VLibras'] } });
  assert.deepEqual(rules.map((rule) => rule.wrong), ['Vê Libras', 'Libras']);
});

test('createGlossary recusa glossário fora do formato', () => {
  for (const data of [null, [], 'texto', { corrigir: [] }, { corrigir: 'x' }, { corrigir: { A: 'B' } }, { corrigir: { A: [''] } }, { corrigir: { A: [1] } }, { corrigir: { ' ': ['B'] } }]) {
    assert.throws(() => createGlossary(data), { code: 'GLOSSARIO_INVALIDO' }, JSON.stringify(data));
  }
});

test('applyGlossary troca o erro pela forma certa, mantém os tempos e a versão, e lista as trocas', () => {
  const glossary = createGlossary({ corrigir: { Venilton: ['V. Newton'] } });
  const original = transcriptOf(['Oi, eu sou o V. Newton.', 'Sem nada para trocar.', 'O V. Newton voltou, e o V. Newton riu.'], 'v1');
  const { transcript, changes } = applyGlossary(original, glossary);

  assert.deepEqual(textsOf(transcript), ['Oi, eu sou o Venilton.', 'Sem nada para trocar.', 'O Venilton voltou, e o Venilton riu.']);
  assert.equal(transcript.version, 'v1');
  assert.deepEqual(transcript.segments.map((s) => [s.start, s.end]), [[0, 2], [2, 4], [4, 6]]);
  assert.deepEqual(changes, [
    { index: 0, wrong: 'V. Newton', correct: 'Venilton' },
    { index: 2, wrong: 'V. Newton', correct: 'Venilton' },
    { index: 2, wrong: 'V. Newton', correct: 'Venilton' },
  ]);
  assert.deepEqual(textsOf(original), ['Oi, eu sou o V. Newton.', 'Sem nada para trocar.', 'O V. Newton voltou, e o V. Newton riu.'], 'o original não muda');
});

test('applyGlossary devolve a mesma transcrição quando não há nada para trocar', () => {
  const original = transcriptOf(['Tudo certo aqui.']);
  const result = applyGlossary(original, createGlossary({ corrigir: { Venilton: ['Benilton'] } }));
  assert.equal(result.transcript, original);
  assert.deepEqual(result.changes, []);
  assert.equal(applyGlossary(original, []).transcript, original);
});

test('applyGlossary troca só palavra inteira e com maiúsculas e minúsculas exatas', () => {
  const glossary = createGlossary({ corrigir: { Venilton: ['Benilton'] } });
  const { transcript } = applyGlossary(transcriptOf(['O Benilton, o xBenilton, o Benilton2, o Benilton_, o éBenilton e o benilton.']), glossary);
  assert.deepEqual(textsOf(transcript), ['O Venilton, o xBenilton, o Benilton2, o Benilton_, o éBenilton e o benilton.']);
});

test('applyGlossary trata caracteres especiais do erro e da forma certa como texto', () => {
  const glossary = createGlossary({ corrigir: { 'Dolar $& e $1': ['D.I.O.', 'a+b'] } });
  const { transcript } = applyGlossary(transcriptOf(['Na D.I.O. vale a+b, mas DXIXOX não.']), glossary);
  assert.deepEqual(textsOf(transcript), ['Na Dolar $& e $1 vale Dolar $& e $1, mas DXIXOX não.']);
});

test('applyGlossary não troca, no começo de uma frase, o erro que pode ser palavra comum', () => {
  const glossary = createGlossary({ corrigir_no_meio_da_frase: { Jira: ['Gira'] } });
  const { transcript, changes } = applyGlossary(transcriptOf(['Gira o painel para a esquerda.', 'Depois abra o Gira.', 'Gira de novo.', 'Veja o painel do', 'Gira também.']), glossary);
  assert.deepEqual(textsOf(transcript), ['Gira o painel para a esquerda.', 'Depois abra o Jira.', 'Gira de novo.', 'Veja o painel do', 'Jira também.']);
  assert.deepEqual(changes.map((change) => change.index), [1, 4], 'o trecho 4 continua a frase do trecho 3');
});

test('applyGlossary troca a forma mais longa antes da mais curta', () => {
  const glossary = createGlossary({ corrigir: { VLibras: ['Vê Libras'], Libras: ['Libra'] } });
  const { transcript } = applyGlossary(transcriptOf(['O Vê Libras ajuda em Libra.']), glossary);
  assert.deepEqual(textsOf(transcript), ['O VLibras ajuda em Libras.']);
});

test('o glossário do projeto é válido e corrige o erro visto no teste real do gateway', () => {
  const data = JSON.parse(readFileSync(new URL('../content/glossario-transcricao.json', import.meta.url), 'utf8'));
  const glossary = createGlossary(data);
  assert.ok(glossary.length >= 3);

  const real = ['No vídeo anterior, vocês assistiram ao V. Newton, expert da DIO, autor deste curso.', 'A voz foi emprestada pelo próprio V. Newton por meio de uma técnica avançada.', 'Eu não sou uma representação do V. Newton,'];
  const { transcript, changes } = applyGlossary(transcriptOf(real), glossary);
  assert.deepEqual(textsOf(transcript), [
    'No vídeo anterior, vocês assistiram ao Venilton, expert da DIO, autor deste curso.',
    'A voz foi emprestada pelo próprio Venilton por meio de uma técnica avançada.',
    'Eu não sou uma representação do Venilton,',
  ]);
  assert.equal(changes.length, 3);
});
