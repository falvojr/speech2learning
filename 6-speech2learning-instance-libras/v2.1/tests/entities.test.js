import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createGlossary, createLearningObject, createSegment, createTranscript, DomainError, localizationFor, normalizeText } from '../src/core/entities.js';

test('createSegment limpa o texto e congela o objeto', () => {
  const segment = createSegment({ start: 1, end: 2.5, text: '  Olá,\n  mundo  ' }, 3);
  assert.deepEqual({ ...segment }, { index: 3, start: 1, end: 2.5, text: 'Olá, mundo' });
  assert.ok(Object.isFrozen(segment));
});

test('createSegment recusa tempos inválidos e texto vazio', () => {
  assert.throws(() => createSegment({ start: 2, end: 2, text: 'a' }), { code: 'TRECHO_INVALIDO' });
  assert.throws(() => createSegment({ start: -1, end: 2, text: 'a' }), { code: 'TRECHO_INVALIDO' });
  assert.throws(() => createSegment({ start: 0, end: NaN, text: 'a' }), { code: 'TRECHO_INVALIDO' });
  assert.throws(() => createSegment({ start: 0, end: 1, text: '   ' }), { code: 'TRECHO_VAZIO' });
});

test('createTranscript ordena por início, renumera e usa v0 por padrão', () => {
  const transcript = createTranscript({ language: 'pt-BR', segments: [{ start: 5, end: 6, text: 'segundo' }, { start: 1, end: 2, text: 'primeiro' }] });
  assert.equal(transcript.version, 'v0');
  assert.deepEqual(transcript.segments.map((s) => [s.index, s.text]), [[0, 'primeiro'], [1, 'segundo']]);
  assert.ok(Object.isFrozen(transcript.segments));
});

test('createTranscript valida idioma, versão e trechos', () => {
  const ok = [{ start: 0, end: 1, text: 'a' }];
  assert.throws(() => createTranscript({ language: '', segments: ok }), { code: 'IDIOMA_AUSENTE' });
  assert.throws(() => createTranscript({ language: 'pt-BR', version: '1', segments: ok }), { code: 'VERSAO_INVALIDA' });
  assert.throws(() => createTranscript({ language: 'pt-BR', segments: [] }), { code: 'SEM_TRECHOS' });
});

test('createLearningObject exige id, endereço e idiomas', () => {
  const loc = { 'pt-BR': { name: 'A', description: 'B', subtitleUrl: 'x.vtt' } };
  assert.throws(() => createLearningObject({ videoUrl: 'v', localizations: loc }), DomainError);
  assert.throws(() => createLearningObject({ id: '1', localizations: loc }), { code: 'VIDEO_AUSENTE' });
  assert.throws(() => createLearningObject({ id: '1', videoUrl: 'v', localizations: {} }), { code: 'SEM_LOCALIZACAO' });
  const object = createLearningObject({ id: '1', videoUrl: 'v', localizations: loc });
  assert.equal(object.originalLanguage, 'pt-BR');
  assert.equal(object.transcript, null);
  assert.equal(object.glossary, null, 'um vídeo sem glossário fica com glossary null');
});

test('normalizeText tira acentos e maiúsculas, para comparar termos sem se importar com a grafia', () => {
  assert.equal(normalizeText('Reconhecimento de Fala'), 'reconhecimento de fala');
  assert.equal(normalizeText('Transcrição'), 'transcricao');
  assert.equal(normalizeText(undefined), '');
});

test('createGlossary limpa os textos, ordena os termos e congela o resultado', () => {
  const glossary = createGlossary({
    validated: true,
    terms: [
      { term: '  VLibras ', definition: 'Ferramenta   do governo.', source: 'gov.br' },
      { term: 'Avatar', definition: 'Personagem animado.' },
      { term: 'Ênfase', definition: 'Destaque.' },
    ],
  });
  assert.equal(glossary.validated, true);
  assert.deepEqual(glossary.terms.map((item) => item.term), ['Avatar', 'Ênfase', 'VLibras'], 'ordem alfabética do português, e o acento não atrapalha');
  assert.equal(glossary.terms[2].definition, 'Ferramenta do governo.');
  assert.equal(glossary.terms[1].source, '', 'sem fonte, a fonte é um texto vazio');
  assert.ok(Object.isFrozen(glossary) && Object.isFrozen(glossary.terms) && Object.isFrozen(glossary.terms[0]));
  assert.equal(createGlossary({ terms: [{ term: 'A', definition: 'B' }] }).validated, false, 'sem validação explícita, é rascunho');
  assert.equal(createGlossary({ terms: [{ term: 'A', definition: 'B' }], validated: 'sim' }).validated, false, 'só true vale como validado');
});

test('createGlossary recusa lista vazia, termo sem nome ou sem definição, e termo repetido', () => {
  assert.throws(() => createGlossary({ terms: [] }), { code: 'SEM_TERMOS' });
  assert.throws(() => createGlossary({ terms: undefined }), { code: 'SEM_TERMOS' });
  assert.throws(() => createGlossary({ terms: [{ term: ' ', definition: 'x' }] }), { code: 'TERMO_VAZIO' });
  assert.throws(() => createGlossary({ terms: [{ term: 'Avatar', definition: ' ' }] }), { code: 'DEFINICAO_VAZIA', message: /"Avatar" está sem definição/ });
  assert.throws(() => createGlossary({ terms: [{ term: 'Transcrição', definition: 'a' }, { term: 'transcricao', definition: 'b' }] }), { code: 'TERMO_REPETIDO' });
});

test('localizationFor escolhe o idioma pedido, o idioma-base, o original ou o primeiro', () => {
  const object = createLearningObject({
    id: '1',
    videoUrl: 'v',
    originalLanguage: 'es-ES',
    localizations: {
      'en-US': { name: 'Inglês', description: '', subtitleUrl: 'en.vtt' },
      'es-ES': { name: 'Espanhol', description: '', subtitleUrl: 'es.vtt' },
    },
  });
  assert.equal(localizationFor(object, 'en-US').name, 'Inglês');
  assert.equal(localizationFor(object, 'en-GB').name, 'Inglês');
  assert.equal(localizationFor(object, 'pt-BR').name, 'Espanhol');
  assert.equal(localizationFor(object, 'pt-BR').language, 'es-ES');
});
