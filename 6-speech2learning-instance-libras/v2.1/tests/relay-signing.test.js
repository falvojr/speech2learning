import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createTranscript } from '../src/core/entities.js';
import { decideAfterSigning, nextRelayStop, relaySegment } from '../src/core/use-cases/relay-signing.js';

// As regras do Libras trecho a trecho: onde o vídeo para e o que fazer com o desfecho do pedido ao avatar.
// O pedido ao avatar em si (requestSigning) tem os próprios testes, então aqui ele é trocado por um de mentira.
const transcript = createTranscript({
  language: 'pt-BR',
  version: 'v0',
  segments: [
    { start: 5, end: 14, text: 'Primeiro trecho.' },
    { start: 14, end: 19, text: 'Segundo trecho.' },
    { start: 24, end: 30, text: 'Terceiro trecho, depois de uma pausa.' },
  ],
});

test('o vídeo para no fim do trecho que está sendo falado', () => {
  assert.deepEqual(nextRelayStop(transcript, 5), { index: 0, pauseAt: 14 });
  assert.deepEqual(nextRelayStop(transcript, 9.5), { index: 0, pauseAt: 14 });
  assert.deepEqual(nextRelayStop(transcript, 14), { index: 1, pauseAt: 19 }, 'o fim do primeiro é o começo do segundo');
  assert.deepEqual(nextRelayStop(transcript, 29.9), { index: 2, pauseAt: 30 });
});

test('entre dois trechos, antes do primeiro e depois do último, o vídeo não para', () => {
  assert.equal(nextRelayStop(transcript, 0), null, 'antes do primeiro');
  assert.equal(nextRelayStop(transcript, 21), null, 'na pausa entre o segundo e o terceiro');
  assert.equal(nextRelayStop(transcript, 30), null, 'no fim do último');
  assert.equal(nextRelayStop(transcript, 120), null, 'depois do último');
});

test('o trecho que o avatar acabou de sinalizar não para o vídeo de novo, senão ele ficaria preso no mesmo fim', () => {
  // O vídeo volta ao fim exato do trecho (um centésimo antes) e segue dali, então ainda está dentro dele por um instante.
  assert.equal(nextRelayStop(transcript, 13.99, 0), null);
  assert.deepEqual(nextRelayStop(transcript, 15, 0), { index: 1, pauseAt: 19 }, 'o trecho seguinte para normalmente');
  assert.deepEqual(nextRelayStop(transcript, 13.99, null), { index: 0, pauseAt: 14 }, 'sem trecho anterior, o mesmo ponto ainda para');
});

test('só o avatar ter terminado faz o vídeo seguir', () => {
  assert.deepEqual(decideAfterSigning('concluido'), { resume: true });
});

test('um pedido cancelado não decide nada: quem o cancelou decide o que vem a seguir', () => {
  assert.deepEqual(decideAfterSigning('cancelado'), { resume: false, cancelled: true });
});

test('"enviado" não faz o vídeo seguir, porque o widget não disse quando o avatar terminou', () => {
  assert.deepEqual(decideAfterSigning('enviado'), { resume: false, reason: 'sem-confirmacao' });
});

test('qualquer outra falha desliga o revezamento com o desfecho como motivo', () => {
  for (const outcome of ['sem-resposta', 'demorou', 'indisponivel', 'interrompido']) {
    assert.deepEqual(decideAfterSigning(outcome), { resume: false, reason: outcome });
  }
});

test('relaySegment manda ao avatar o texto do trecho pedido e devolve se o vídeo pode seguir', async () => {
  const calls = [];
  const sign = async (options) => {
    calls.push(options);
    options.onStatus?.('sinalizando', { count: 1, max: 4 });
    return { outcome: 'concluido', attempts: 1 };
  };
  const statuses = [];
  const element = { id: 'parágrafo' };
  const result = await relaySegment({ transcript, index: 1, avatar: { isReady: () => true }, element, onStatus: (status) => statuses.push(status), sign });
  assert.deepEqual(result, { outcome: 'concluido', resume: true });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].text, 'Segundo trecho.');
  assert.equal(calls[0].element, element, 'o parágrafo vai junto, para o plano B do avatar');
  assert.deepEqual(statuses, ['sinalizando'], 'o aviso do avatar chega até quem pediu');
});

test('relaySegment repassa o cancelamento ao pedido, e um pedido cancelado não manda o vídeo seguir', async () => {
  let cancelled = false;
  const sign = async ({ isCancelled }) => {
    cancelled = true;
    return { outcome: isCancelled() ? 'cancelado' : 'concluido', attempts: 0 };
  };
  const result = await relaySegment({ transcript, index: 0, avatar: {}, element: null, isCancelled: () => true, sign });
  assert.ok(cancelled);
  assert.deepEqual(result, { outcome: 'cancelado', resume: false, cancelled: true });
});

test('relaySegment diz o motivo quando o avatar não terminou', async () => {
  const sign = async () => ({ outcome: 'sem-resposta', attempts: 2 });
  const result = await relaySegment({ transcript, index: 2, avatar: {}, element: null, sign });
  assert.deepEqual(result, { outcome: 'sem-resposta', resume: false, reason: 'sem-resposta' });
});

test('relaySegment recusa um trecho que não existe, em vez de mandar texto vazio ao avatar', async () => {
  let called = false;
  const sign = async () => { called = true; return { outcome: 'concluido', attempts: 1 }; };
  await assert.rejects(relaySegment({ transcript, index: 9, avatar: {}, element: null, sign }), { code: 'TRECHO_INEXISTENTE' });
  assert.equal(called, false);
});
