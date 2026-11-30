import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createGlossary, createLearningObject, createTranscript } from '../src/core/entities.js';
import { assertPort, LEARNING_OBJECT_REPOSITORY } from '../src/core/ports.js';
import { findActiveSegment } from '../src/core/use-cases/find-active-segment.js';
import { goToSegment } from '../src/core/use-cases/go-to-segment.js';
import { prepareSegmentForSigning } from '../src/core/use-cases/prepare-segment-for-signing.js';
import { listLearningObjects } from '../src/core/use-cases/list-learning-objects.js';
import { openLearningObject } from '../src/core/use-cases/open-learning-object.js';
import { createTranscriptFromAudio } from '../src/core/use-cases/create-transcript-from-audio.js';
import { reviewTranscript } from '../src/core/use-cases/review-transcript.js';

const transcript = createTranscript({
  language: 'pt-BR',
  segments: [
    { start: 0, end: 4, text: 'Primeiro trecho.' },
    { start: 4, end: 9, text: 'Segundo trecho.' },
    { start: 12, end: 15, text: 'Terceiro trecho.' },
  ],
});

const localizations = { 'pt-BR': { name: 'Vídeo A', description: 'Descrição A', subtitleUrl: 'a.vtt' } };
const withoutTranscript = createLearningObject({ id: 'a', videoUrl: 'a.mp4', localizations });

test('findActiveSegment acha o trecho, trata o fim como exclusivo e devolve -1 nas lacunas', () => {
  assert.equal(findActiveSegment(transcript, 0), 0);
  assert.equal(findActiveSegment(transcript, 3.99), 0);
  assert.equal(findActiveSegment(transcript, 4), 1);
  assert.equal(findActiveSegment(transcript, 10), -1);
  assert.equal(findActiveSegment(transcript, 14), 2);
  assert.equal(findActiveSegment(transcript, 99), -1);
});

test('findActiveSegment com keepInGaps mantém o trecho que acabou de terminar durante a pausa entre dois trechos', () => {
  const keep = { keepInGaps: true };
  assert.equal(findActiveSegment(transcript, 10, keep), 1, 'entre 9 s e 12 s o destaque fica no segundo trecho');
  assert.equal(findActiveSegment(transcript, 9, keep), 1);
  assert.equal(findActiveSegment(transcript, 11.99, keep), 1);
  assert.equal(findActiveSegment(transcript, 12, keep), 2);
  assert.equal(findActiveSegment(transcript, 99, keep), 2, 'depois do último trecho fica o último');
  assert.equal(findActiveSegment(transcript, 3.5, keep), 0, 'dentro de um trecho não muda nada');

  const late = createTranscript({ language: 'pt-BR', segments: [{ start: 2, end: 4, text: 'Começa depois.' }] });
  assert.equal(findActiveSegment(late, 1, keep), -1, 'antes do primeiro trecho não há nenhum');
  assert.equal(findActiveSegment(late, 1), -1);
});

test('goToSegment devolve o início e, se pedido, o fim do trecho', () => {
  assert.deepEqual(goToSegment(transcript, 1), { seekTo: 4, pauseAt: 9 });
  assert.deepEqual(goToSegment(transcript, 1, { pauseAtEnd: false }), { seekTo: 4, pauseAt: null });
  assert.throws(() => goToSegment(transcript, 7), { code: 'TRECHO_INEXISTENTE' });
});

test('prepareSegmentForSigning entrega o texto do trecho', () => {
  assert.deepEqual(prepareSegmentForSigning(transcript, 2), { index: 2, text: 'Terceiro trecho.' });
  assert.throws(() => prepareSegmentForSigning(transcript, -1), { code: 'TRECHO_INEXISTENTE' });
});

test('assertPort recusa implementações incompletas', () => {
  assert.throws(() => assertPort('Repo', { list() {} }, LEARNING_OBJECT_REPOSITORY), /getById/);
  assert.doesNotThrow(() => assertPort('Repo', { list() {}, getById() {} }, LEARNING_OBJECT_REPOSITORY));
});

test('listLearningObjects entrega título e descrição no idioma pedido', async () => {
  const repository = { list: async () => [withoutTranscript], getById: async () => withoutTranscript };
  assert.deepEqual(await listLearningObjects({ repository }, { language: 'pt-BR' }), [{ id: 'a', title: 'Vídeo A', description: 'Descrição A', language: 'pt-BR' }]);
});

test('openLearningObject entrega a transcrição e recusa vídeo sem transcrição', async () => {
  const withTranscript = createLearningObject({ id: 'a', videoUrl: 'a.mp4', localizations, transcript });
  const good = { list: async () => [], getById: async () => withTranscript };
  const opened = await openLearningObject({ repository: good }, { id: 'a' });
  assert.equal(opened.title, 'Vídeo A');
  assert.equal(opened.transcript.segments.length, 3);
  assert.equal(opened.subtitleUrl, 'a.vtt');
  assert.deepEqual(opened.glossary, [], 'sem glossário, a lista é vazia (e não null), para a página não precisar conferir');

  const glossary = createGlossary({ terms: [{ term: 'Avatar', definition: 'Personagem animado.' }] });
  const withGlossary = { list: async () => [], getById: async () => createLearningObject({ id: 'a', videoUrl: 'a.mp4', localizations, transcript, glossary }) };
  assert.deepEqual((await openLearningObject({ repository: withGlossary }, { id: 'a' })).glossary.map((item) => item.term), ['Avatar']);

  const bad ={ list: async () => [], getById: async () => withoutTranscript };
  await assert.rejects(openLearningObject({ repository: bad }, { id: 'a' }), { code: 'SEM_TRANSCRICAO' });
});

test('createTranscriptFromAudio cria a v0 a partir do gateway de reconhecimento de fala', async () => {
  const speechToText = {
    transcribe: async ({ language }) => {
      assert.equal(language, 'pt-BR');
      return { segments: [{ start: 0, end: 2, text: 'Olá' }] };
    },
  };
  const created = await createTranscriptFromAudio({ speechToText }, { audio: new Uint8Array(1), language: 'pt-BR' });
  assert.equal(created.version, 'v0');
  assert.equal(created.segments[0].text, 'Olá');
  await assert.rejects(createTranscriptFromAudio({ speechToText: {} }, { audio: 1, language: 'pt-BR' }), TypeError);
});

test('reviewTranscript gera a versão seguinte, mantém os tempos e conta as mudanças', () => {
  const { transcript: v1, changed } = reviewTranscript(transcript, [{ index: 1, text: '  Segundo   trecho revisado. ' }, { index: 0, text: 'Primeiro trecho.' }]);
  assert.equal(changed, 1);
  assert.equal(v1.version, 'v1');
  assert.equal(v1.segments[1].text, 'Segundo trecho revisado.');
  assert.equal(v1.segments[1].start, 4);
  assert.equal(v1.segments[1].end, 9);
  assert.equal(transcript.version, 'v0');

  const { transcript: v2 } = reviewTranscript(v1, [{ index: 2, text: 'Terceiro revisado.' }]);
  assert.equal(v2.version, 'v2');
});

test('reviewTranscript sem mudanças devolve a mesma transcrição e recusa edições inválidas', () => {
  const same = reviewTranscript(transcript, [{ index: 0, text: 'Primeiro trecho.' }]);
  assert.equal(same.changed, 0);
  assert.equal(same.transcript, transcript);
  assert.throws(() => reviewTranscript(transcript, [{ index: 9, text: 'x' }]), { code: 'TRECHO_INEXISTENTE' });
  assert.throws(() => reviewTranscript(transcript, [{ index: 0, text: '  ' }]), { code: 'TRECHO_VAZIO' });
});
