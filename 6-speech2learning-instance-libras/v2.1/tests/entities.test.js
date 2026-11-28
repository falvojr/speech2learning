import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  createLearningObject,
  createSegment,
  createTranscript,
  DomainError,
  localizationFor,
} from '../src/core/entities.js';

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
  const transcript = createTranscript({
    language: 'pt-BR',
    segments: [
      { start: 5, end: 6, text: 'segundo' },
      { start: 1, end: 2, text: 'primeiro' },
    ],
  });
  assert.equal(transcript.version, 'v0');
  assert.deepEqual(
    transcript.segments.map((s) => [s.index, s.text]),
    [[0, 'primeiro'], [1, 'segundo']],
  );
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
