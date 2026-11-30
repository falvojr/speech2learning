import { test } from 'node:test';
import assert from 'node:assert/strict';
import { requestSigning, SIGNING_LIMITS } from '../src/core/use-cases/request-signing.js';

// Um avatar e um relógio de mentira. O relógio só anda quando o código espera, então o teste de 60 s roda na hora.
// A linha do tempo da partida a frio é a medida em 30/11/2026: o painel aparece 3 s depois do clique, mostra "iniciando" de 9 s a 19 s, e só aceita o texto depois disso.
function createWorld({ alreadyOpen = false, opensAfter = 3000, startingFrom = 9000, readyAt = 19000, accepts = true, status = 200, ready = true } = {}) {
  let time = 0;
  let clickedAt = null;
  const listeners = [];
  const queue = [];
  const world = { signs: [], clicks: 0, translations: 0 };

  const openAt = () => (alreadyOpen ? -100000 : clickedAt === null ? Infinity : clickedAt + opensAfter);

  const avatar = {
    isReady: () => ready,
    panelState() {
      if (time < openAt()) return { open: false, starting: false, ageMs: null };
      const starting = !alreadyOpen && clickedAt !== null && time >= clickedAt + startingFrom && time < clickedAt + readyAt;
      return { open: true, starting, ageMs: time - openAt() };
    },
    openPanel() {
      world.clicks += 1;
      clickedAt ??= time;
      return true;
    },
    sign() {
      world.signs.push(time);
      const acceptsNow = alreadyOpen ? accepts : accepts && clickedAt !== null && time >= clickedAt + readyAt;
      if (acceptsNow) queue.push({ at: time + 600, entry: { url: 'https://traducao2.vlibras.gov.br/translate', status } });
      return true;
    },
    onTranslation(callback) {
      listeners.push(callback);
      return () => listeners.splice(listeners.indexOf(callback), 1);
    },
  };

  const wait = async (ms) => {
    time += ms;
    for (let i = queue.length - 1; i >= 0; i--) {
      if (queue[i].at <= time) {
        const [{ entry }] = queue.splice(i, 1);
        world.translations += 1;
        listeners.slice().forEach((callback) => callback(entry));
      }
    }
  };
  return { avatar, wait, now: () => time, world, clock: () => time };
}

const run = async (options = {}, extra = {}) => {
  const { avatar, wait, now, world, clock } = createWorld(options);
  const statuses = [];
  const result = await requestSigning({ avatar, element: {}, wait, now, onStatus: (status) => statuses.push(status), ...extra });
  return { ...result, statuses, world, elapsed: clock() };
};

test('sem o widget carregado, o pedido avisa que o VLibras não está disponível e não tenta nada', async () => {
  const result = await run({ ready: false });
  assert.equal(result.outcome, 'indisponivel');
  assert.deepEqual(result.statuses, ['indisponivel']);
  assert.equal(result.attempts, 0);
  assert.deepEqual(result.world.signs, []);
});

test('com o avatar já aberto há tempo, o trecho vai de uma vez e o aviso é só o de enviado', async () => {
  const result = await run({ alreadyOpen: true });
  assert.equal(result.outcome, 'enviado');
  assert.equal(result.attempts, 1);
  assert.deepEqual(result.statuses, ['enviado']);
  assert.ok(result.elapsed < 2000);
});

test('na partida a frio abre o painel, espera o "iniciando" acabar e só então acerta o envio', async () => {
  const result = await run();
  assert.equal(result.outcome, 'enviado');
  assert.deepEqual(result.statuses, ['abrindo', 'preparando', 'enviado']);
  assert.equal(result.world.clicks, 1, 'o botão do widget é clicado uma vez só');

  const duringStarting = result.world.signs.filter((time) => time >= 9000 && time < 19000);
  assert.deepEqual(duringStarting, [], 'nada é enviado enquanto o painel mostra "iniciando"');
  const last = result.world.signs.at(-1);
  assert.ok(last >= 19000 && last < 19500, `o envio que valeu saiu logo que o "iniciando" acabou (${last} ms)`);
  assert.ok(result.elapsed < 21000, `o pedido inteiro leva uns 20 s, e levou ${result.elapsed} ms`);
});

test('com o avatar pronto e sem nenhuma resposta, desiste depois de duas tentativas e culpa a rede', async () => {
  const result = await run({ alreadyOpen: true, accepts: false });
  assert.equal(result.outcome, 'sem-resposta');
  assert.equal(result.attempts, SIGNING_LIMITS.readyAttempts);
  assert.deepEqual(result.statuses, ['sem-resposta']);
  assert.ok(result.elapsed <= 2 * SIGNING_LIMITS.retryMs + 1000);
});

test('uma resposta com erro do serviço (por exemplo, status 0) também vira sem-resposta', async () => {
  for (const status of [0, 403, 500]) {
    const result = await run({ alreadyOpen: true, status });
    assert.equal(result.outcome, 'sem-resposta', `status ${status}`);
    assert.equal(result.attempts, 1);
  }
  assert.equal((await run({ alreadyOpen: true, status: undefined })).outcome, 'enviado', 'sem status disponível, a resposta vale como boa');
});

test('se o painel nunca aparece, para em 60 s e não fica clicando no botão do widget', async () => {
  const result = await run({ opensAfter: Infinity });
  assert.equal(result.outcome, 'demorou');
  assert.deepEqual(result.statuses, ['abrindo', 'demorou']);
  assert.ok(result.world.clicks > 1, 'tenta de novo, caso o primeiro clique tenha se perdido');
  assert.ok(result.world.clicks <= Math.ceil(SIGNING_LIMITS.totalMs / SIGNING_LIMITS.reopenAfterMs), `cliques demais: ${result.world.clicks}`);
  assert.ok(result.elapsed >= SIGNING_LIMITS.totalMs);
});

test('um pedido cancelado para de enviar e não avisa mais nada', async () => {
  let cancelled = false;
  const { avatar, wait, now, world } = createWorld();
  const statuses = [];
  const result = await requestSigning({
    avatar,
    element: {},
    wait: async (ms) => {
      await wait(ms);
      if (now() >= 5000) cancelled = true;
    },
    now,
    isCancelled: () => cancelled,
    onStatus: (status) => statuses.push(status),
  });
  assert.equal(result.outcome, 'cancelado');
  assert.ok(world.signs.every((time) => time < 5500));
  assert.ok(!statuses.includes('enviado') && !statuses.includes('demorou'));
});
