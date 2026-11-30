import { test } from 'node:test';
import assert from 'node:assert/strict';
import { requestSigning, SIGNING_LIMITS } from '../src/core/use-cases/request-signing.js';

// Um avatar e um relógio de mentira. O relógio só anda quando o código espera, então o teste de 60 s roda na hora.
// A linha do tempo da partida a frio é a medida em 30/11/2026: o painel aparece 3 s depois do clique, mostra "iniciando" de 9 s a 19 s, e só aceita o texto depois disso.
// Com `api` ligada, o widget publica a API (window.vlibras) no momento em que termina de iniciar, e o avatar sinaliza um sinal a cada `glossMs`.
// Na partida a frio, o widget começa a animação de boas-vindas (15 sinais, sem glosa) `welcomeStart` ms depois de carregar. Um texto enviado antes disso é atropelado por ela, e a glosa dele continua gravada (visto no widget real em 30/11/2026).
const URL = 'https://traducao2.vlibras.gov.br/translate';
const START_LAG_MS = 300;
const WELCOME_GLOSSES = 15;

function createWorld({
  alreadyOpen = false,
  loadedFromStart = false,
  opensAfter = 3000,
  startingFrom = 9000,
  readyAt = 19000,
  ready = true,
  api = true,
  glosses = 5,
  glossMs = 1000,
  answerStatus = 200,
  accepts = true,
  neverStarts = false,
  silent = false,
  closeAfterPlayMs = null,
  blip = null,
  playFails = false,
  welcomeStart = 800,
  welcomeMs = 33000,
  counterLagMs = 0,
  maxOffset = 0,
} = {}) {
  let time = 0;
  let clickedAt = null;
  let play = null;
  const listeners = [];
  const queue = [];
  const world = { signs: [], plays: [], clicks: 0 };

  const openAt = () => (alreadyOpen ? -100000 : clickedAt === null ? Infinity : clickedAt + opensAfter);
  const loadedAt = () => (alreadyOpen || loadedFromStart ? -100000 : clickedAt === null ? Infinity : clickedAt + readyAt);
  const closedByUser = () => play !== null && closeAfterPlayMs !== null && time >= play.at + closeAfterPlayMs;
  // O widget grava a glosa ao receber o texto, e a flag de boas-vindas dele fica ligada o tempo todo (como no widget real), então o código não pode depender dela.
  // O total de sinais que o widget informa é o número de palavras da glosa (visto em quatro trechos reais), e `maxOffset` simula uma contagem que não bata.
  const cold = !alreadyOpen && !loadedFromStart;
  const welcomeAt = () => loadedAt() + welcomeStart;
  const welcomeOn = () => cold && time >= welcomeAt() && time < welcomeAt() + welcomeMs;
  const gloss = Array.from({ length: glosses }, (_, i) => `SINAL${i + 1}`).join(' ');
  const idle = (count = 0, max = 0) => ({ status: 'idle', translating: false, count, max, gloss: play ? gloss : '' });
  const welcomeState = () => ({ status: 'playing', translating: false, count: Math.min(WELCOME_GLOSSES, Math.floor((time - welcomeAt()) / 2000) + 1), max: WELCOME_GLOSSES, gloss: play ? gloss : '' });

  const answer = (at) => queue.push({ at, entry: { url: URL, status: answerStatus } });

  const avatar = {
    isReady: () => ready,
    panelState() {
      if (time < openAt() || closedByUser()) return { open: false, starting: false, ageMs: null };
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
      if (accepts && time >= loadedAt()) answer(time + 600);
      return true;
    },
    apiState() {
      if (!api || time < loadedAt()) return null;
      // Antes do primeiro texto, o que toca é a animação de boas-vindas: status 'playing', 15 sinais e sem glosa.
      if (play === null) return welcomeOn() ? welcomeState() : idle();
      if (play.overridden && welcomeOn()) return welcomeState();
      if (neverStarts) return idle();
      const into = time - play.at - START_LAG_MS;
      if (into < 0) return idle();
      if (blip && into >= blip.from && into < blip.to) return idle();
      if (into >= glosses * glossMs) return idle(glosses, glosses + maxOffset);
      // O contador do widget fica em 0 de 0 por alguns segundos depois do envio, enquanto o avatar carrega os sinais.
      const lagging = into < counterLagMs;
      return { status: 'playing', translating: false, count: lagging ? 0 : Math.floor(into / glossMs) + 1, max: lagging ? 0 : glosses + maxOffset, gloss };
    },
    async playViaApi(text) {
      if (!api || time < loadedAt() || playFails) return false;
      play = { at: time, overridden: cold && time < welcomeAt() };
      world.plays.push({ at: time, text });
      if (!silent) answer(time + 160);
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
        listeners.slice().forEach((callback) => callback(entry));
      }
    }
  };
  return { avatar, wait, now: () => time, world, clock: () => time };
}

const run = async (options = {}, extra = {}) => {
  const { avatar, wait, now, world, clock } = createWorld(options);
  const statuses = [];
  const details = [];
  const result = await requestSigning({
    avatar,
    element: {},
    text: 'O texto do trecho.',
    wait,
    now,
    onStatus: (status, detail) => {
      statuses.push(status);
      if (detail) details.push(detail);
    },
    ...extra,
  });
  return { ...result, statuses, details, world, elapsed: clock() };
};

test('sem o widget carregado, o pedido avisa que o VLibras não está disponível e não tenta nada', async () => {
  const result = await run({ ready: false });
  assert.equal(result.outcome, 'indisponivel');
  assert.deepEqual(result.statuses, ['indisponivel']);
  assert.equal(result.attempts, 0);
  assert.deepEqual(result.world.signs, []);
  assert.deepEqual(result.world.plays, []);
});

// ---------- Caminho principal: a API do widget ----------

test('com o avatar pronto, o texto vai pela API de uma vez e o aviso acompanha o avatar até ele terminar', async () => {
  const result = await run({ alreadyOpen: true, glosses: 5 });
  assert.equal(result.outcome, 'concluido');
  assert.equal(result.attempts, 1);
  assert.deepEqual(result.world.plays.map((play) => play.text), ['O texto do trecho.']);
  assert.deepEqual(result.world.signs, [], 'o texto não é selecionado nem clicado quando a API funciona');
  assert.equal(result.statuses[0], 'sinalizando');
  assert.equal(result.statuses.at(-1), 'concluido');
  assert.ok(!result.statuses.includes('enviado'), 'quem usa a API não passa por "enviado"');
  assert.deepEqual(result.details.map((detail) => detail.count), [1, 2, 3, 4, 5], 'o avanço é avisado a cada sinal');
  assert.ok(result.details.every((detail) => detail.max === 5));
});

test('na partida a frio abre o painel, espera a API aparecer e a boas-vindas começar, e só então manda o texto, interrompendo-a', async () => {
  const result = await run();
  assert.equal(result.outcome, 'concluido');
  assert.deepEqual(result.statuses.slice(0, 3), ['abrindo', 'preparando', 'sinalizando']);
  assert.equal(result.world.clicks, 1, 'o botão do widget é clicado uma vez só');
  assert.deepEqual(result.world.signs, [], 'nada é selecionado nem clicado enquanto o painel inicia');
  assert.equal(result.world.plays.length, 1, 'enviado depois de a boas-vindas começar, o texto não precisa ser repetido');
  const [{ at }] = result.world.plays;
  assert.ok(at >= 19800 && at < 21000, `o texto saiu logo que a boas-vindas começou (${at} ms)`);
  assert.ok(result.details.every((detail) => detail.max === 5), 'o avanço mostrado é o do trecho, nunca o da boas-vindas');
});

test('se a boas-vindas começa só depois do envio e toma o lugar do trecho, o texto é enviado de novo e a interrompe', async () => {
  // A espera pela boas-vindas tem limite (apiSettleMs). Com ela atrasada, o primeiro envio sai antes e é atropelado, e a glosa dele continua gravada no widget.
  const result = await run({ welcomeStart: 6000 });
  assert.equal(result.outcome, 'concluido');
  assert.equal(result.world.plays.length, 2, 'o segundo envio, já durante a boas-vindas, é o que vale');
  assert.ok(result.world.plays[1].at >= 19000 + 6000);
  assert.ok(result.details.every((detail) => detail.max === 5 || detail.max === 0), 'o aviso nunca mostra o avanço da boas-vindas (15 sinais)');
  assert.equal(result.details.at(-1).count, 5);
});

test('se a contagem de sinais do widget nunca bate com a glosa, a última tentativa dispensa a conferência e o trecho segue', async () => {
  const result = await run({ alreadyOpen: true, maxOffset: 3 });
  assert.equal(result.world.plays.length, SIGNING_LIMITS.apiAttempts, 'a conferência falha nas duas primeiras tentativas');
  assert.equal(result.outcome, 'concluido', 'na última o avatar não é mais interrompido à toa');
});

test('enquanto o contador do widget ainda marca 0 de 0, o aviso já diz que está sinalizando e o texto não é reenviado', async () => {
  const result = await run({ alreadyOpen: true, counterLagMs: 2000 });
  assert.equal(result.world.plays.length, 1);
  assert.deepEqual(result.details[0], { count: 0, max: 0 });
  assert.equal(result.outcome, 'concluido');
});

test('com o painel fechado e o avatar já carregado, abre o painel antes de mandar o texto', async () => {
  const { avatar, wait, now, world } = createWorld({ loadedFromStart: true, opensAfter: 600 });
  const statuses = [];
  const result = await requestSigning({ avatar, element: {}, text: 'Oi.', wait, now, onStatus: (status) => statuses.push(status) });
  assert.equal(result.outcome, 'concluido');
  assert.equal(statuses[0], 'abrindo');
  assert.equal(world.clicks, 1);
  assert.ok(world.plays[0].at >= 600, 'a animação do avatar só anda com o painel aberto, então o texto espera o painel');
});

test('uma pausa curta do avatar entre dois sinais não encerra o trecho', async () => {
  const result = await run({ alreadyOpen: true, glosses: 6, blip: { from: 2000, to: 2250 } });
  assert.equal(result.outcome, 'concluido');
  assert.equal(result.details.at(-1).count, 6, 'o aviso só diz que terminou depois do último sinal');
  assert.equal(result.statuses.filter((status) => status === 'concluido').length, 1);
});

test('um erro do serviço de tradução na API também vira sem-resposta', async () => {
  for (const answerStatus of [0, 403, 500]) {
    const result = await run({ alreadyOpen: true, answerStatus });
    assert.equal(result.outcome, 'sem-resposta', `status ${answerStatus}`);
    assert.equal(result.attempts, 1);
    assert.ok(!result.statuses.includes('concluido'));
  }
});

test('se a API recusa a chamada, tenta de novo e depois culpa a rede', async () => {
  const result = await run({ alreadyOpen: true, playFails: true });
  assert.equal(result.outcome, 'sem-resposta');
  assert.equal(result.attempts, SIGNING_LIMITS.apiAttempts);
});

test('se o serviço de tradução respondeu mas o avatar não confirma que começou, o aviso é o de enviado', async () => {
  const result = await run({ alreadyOpen: true, neverStarts: true });
  assert.equal(result.outcome, 'enviado');
  assert.equal(result.attempts, 1, 'uma resposta boa do serviço vale, e o texto não é mandado de novo');
  assert.ok(!result.statuses.includes('sinalizando') && !result.statuses.includes('concluido'));
});

test('se o avatar não responde nada e nunca começa a sinalizar, tenta de novo e depois desiste', async () => {
  const result = await run({ alreadyOpen: true, neverStarts: true, silent: true });
  assert.equal(result.outcome, 'sem-resposta');
  assert.equal(result.attempts, SIGNING_LIMITS.apiAttempts);
  assert.ok(result.elapsed >= SIGNING_LIMITS.apiAttempts * SIGNING_LIMITS.retryMs);
  assert.ok(result.elapsed <= SIGNING_LIMITS.apiAttempts * SIGNING_LIMITS.retryMs + 1000);
});

test('a animação de boas-vindas que já estava tocando antes do envio não conta como o trecho pedido', async () => {
  // Antes do envio o widget mostra status "playing" sem glosa (e 15 sinais). Se isso contasse, o aviso diria que o trecho já está sendo sinalizado antes de o avatar recebê-lo.
  const result = await run({ welcomeStart: 0, glosses: 3 });
  assert.equal(result.world.plays.length, 1);
  assert.equal(result.details[0].count, 1);
  assert.equal(result.details.at(-1).max, 3, 'o avanço mostrado é o do trecho (3 sinais), e não o da boas-vindas (15)');
});

test('se a pessoa fecha o painel no meio do trecho, o aviso diz que foi interrompido', async () => {
  const result = await run({ alreadyOpen: true, glosses: 10, closeAfterPlayMs: 3000 });
  assert.equal(result.outcome, 'interrompido');
  assert.equal(result.statuses.at(-1), 'interrompido');
  assert.ok(!result.statuses.includes('concluido'));
});

test('um pedido cancelado no meio do trecho para de acompanhar e não avisa mais nada', async () => {
  let cancelled = false;
  const { avatar, wait, now } = createWorld({ alreadyOpen: true, glosses: 10 });
  const statuses = [];
  const result = await requestSigning({
    avatar,
    element: {},
    text: 'Oi.',
    wait: async (ms) => {
      await wait(ms);
      if (now() >= 2000) cancelled = true;
    },
    now,
    isCancelled: () => cancelled,
    onStatus: (status) => statuses.push(status),
  });
  assert.equal(result.outcome, 'cancelado');
  assert.ok(!statuses.includes('concluido'));
});

// ---------- Plano B: sem a API, o texto é selecionado e clicado ----------

test('sem a API, com o avatar já aberto há tempo, o trecho vai por seleção depois de uma folga curta e o aviso é o de enviado', async () => {
  const result = await run({ alreadyOpen: true, api: false });
  assert.equal(result.outcome, 'enviado');
  assert.equal(result.attempts, 1);
  assert.deepEqual(result.statuses, ['preparando', 'enviado']);
  assert.deepEqual(result.world.plays, []);
  assert.ok(result.world.signs[0] >= SIGNING_LIMITS.apiGraceMs, 'espera um pouco pela API antes de cair no plano B');
  assert.ok(result.elapsed < 4000);
});

test('sem a API, na partida a frio, espera o "iniciando" acabar e só então acerta o envio', async () => {
  const result = await run({ api: false });
  assert.equal(result.outcome, 'enviado');
  assert.deepEqual(result.statuses, ['abrindo', 'preparando', 'enviado']);
  assert.equal(result.world.clicks, 1, 'o botão do widget é clicado uma vez só');
  const early = result.world.signs.filter((time) => time < 19000);
  assert.deepEqual(early, [], 'nada é enviado enquanto o painel inicia');
  const last = result.world.signs.at(-1);
  assert.ok(last >= 19000 + SIGNING_LIMITS.apiGraceMs && last < 21000, `o envio que valeu saiu logo depois da folga (${last} ms)`);
  assert.ok(result.elapsed < 23000, `o pedido inteiro leva uns 21 s, e levou ${result.elapsed} ms`);
});

test('sem a API e sem nenhuma resposta, desiste depois de duas tentativas e culpa a rede', async () => {
  const result = await run({ alreadyOpen: true, api: false, accepts: false });
  assert.equal(result.outcome, 'sem-resposta');
  assert.equal(result.attempts, SIGNING_LIMITS.readyAttempts);
  assert.deepEqual(result.statuses, ['preparando', 'sem-resposta']);
  assert.ok(result.elapsed <= SIGNING_LIMITS.apiGraceMs + 2 * SIGNING_LIMITS.retryMs + 1000);
});

test('sem a API, uma resposta com erro do serviço (por exemplo, status 0) também vira sem-resposta', async () => {
  for (const answerStatus of [0, 403, 500]) {
    const result = await run({ alreadyOpen: true, api: false, answerStatus });
    assert.equal(result.outcome, 'sem-resposta', `status ${answerStatus}`);
    assert.equal(result.attempts, 1);
  }
  assert.equal((await run({ alreadyOpen: true, api: false, answerStatus: undefined })).outcome, 'enviado', 'sem status disponível, a resposta vale como boa');
});

// ---------- Painel ----------

test('se o painel nunca aparece, para em 60 s e não fica clicando no botão do widget', async () => {
  const result = await run({ opensAfter: Infinity });
  assert.equal(result.outcome, 'demorou');
  assert.deepEqual(result.statuses, ['abrindo', 'demorou']);
  assert.ok(result.world.clicks > 1, 'tenta de novo, caso o primeiro clique tenha se perdido');
  assert.ok(result.world.clicks <= Math.ceil(SIGNING_LIMITS.totalMs / SIGNING_LIMITS.reopenAfterMs), `cliques demais: ${result.world.clicks}`);
  assert.ok(result.elapsed >= SIGNING_LIMITS.totalMs);
});

test('um pedido cancelado durante a partida a frio não manda nada e não avisa mais nada', async () => {
  let cancelled = false;
  const { avatar, wait, now, world } = createWorld();
  const statuses = [];
  const result = await requestSigning({
    avatar,
    element: {},
    text: 'Oi.',
    wait: async (ms) => {
      await wait(ms);
      if (now() >= 5000) cancelled = true;
    },
    now,
    isCancelled: () => cancelled,
    onStatus: (status) => statuses.push(status),
  });
  assert.equal(result.outcome, 'cancelado');
  assert.deepEqual(world.signs, []);
  assert.deepEqual(world.plays, []);
  assert.ok(!statuses.includes('sinalizando') && !statuses.includes('demorou'));
});
