import { test } from 'node:test';
import assert from 'node:assert/strict';
import { VLIBRAS_IGNORE_CLASS, VLibrasGateway, visiblePanelWidth } from '../src/adapters/vlibras-gateway.js';

// Um DOM de mentira, só com o que o gateway usa.
function createEnvironment() {
  const scripts = [];
  const widgets = [];
  const selection = { ranges: [], removeAllRanges() { this.ranges = []; }, addRange(range) { this.ranges.push(range); } };
  const makeElement = () => ({ children: [], className: '', attributes: {}, setAttribute(name, value) { this.attributes[name] = value; }, append(...nodes) { this.children.push(...nodes); } });

  const document = {
    body: makeElement(),
    createElement(tag) {
      const element = makeElement();
      element.tag = tag;
      if (tag === 'script') scripts.push(element);
      return element;
    },
    createRange: () => ({ selectNodeContents(node) { this.selected = node; } }),
    getElementById: () => null,
  };
  const window = { getSelection: () => selection, VLibras: { Widget: class { constructor(url) { widgets.push(url); } } } };
  return { document, window, scripts, widgets, selection };
}

const clickable = () => ({ clicks: 0, click() { this.clicks += 1; } });

test('load monta a marcação, carrega o script e deixa o avatar pronto', async () => {
  const { document, window, scripts, widgets } = createEnvironment();
  const gateway = new VLibrasGateway({ document, window });
  assert.equal(gateway.isReady(), false);

  const loading = gateway.load();
  assert.equal(scripts[0].src, 'https://vlibras.gov.br/app/vlibras-plugin.js');
  scripts[0].onload();

  assert.deepEqual(await loading, { ready: true });
  assert.equal(gateway.isReady(), true);
  assert.deepEqual(widgets, ['https://vlibras.gov.br/app']);
  assert.equal(gateway.load(), loading, 'chamar load de novo devolve a mesma promessa');
});

test('load informa o motivo quando o widget não carrega', async () => {
  const rede = createEnvironment();
  const comErroDeRede = new VLibrasGateway({ document: rede.document, window: rede.window });
  const loadingRede = comErroDeRede.load();
  rede.scripts[0].onerror();
  assert.deepEqual(await loadingRede, { ready: false, reason: 'rede' });

  const tempo = createEnvironment();
  const semResposta = new VLibrasGateway({ document: tempo.document, window: tempo.window, timeoutMs: 5 });
  assert.deepEqual(await semResposta.load(), { ready: false, reason: 'tempo' });

  const erro = createEnvironment();
  erro.window.VLibras = { Widget: class { constructor() { throw new Error('quebrou'); } } };
  const quebrado = new VLibrasGateway({ document: erro.document, window: erro.window });
  const loadingErro = quebrado.load();
  erro.scripts[0].onload();
  assert.deepEqual(await loadingErro, { ready: false, reason: 'erro' });
});

test('sign seleciona o texto do elemento e só clica nele quando o widget está pronto', async () => {
  const { document, window, scripts, selection } = createEnvironment();
  const gateway = new VLibrasGateway({ document, window });
  const paragraph = clickable();

  assert.equal(gateway.sign(paragraph), false);
  assert.equal(selection.ranges.length, 1);
  assert.equal(selection.ranges[0].selected, paragraph);
  assert.equal(paragraph.clicks, 0, 'sem o widget, o texto só fica selecionado');

  const loading = gateway.load();
  scripts[0].onload();
  await loading;

  assert.equal(gateway.sign(paragraph), true);
  assert.equal(selection.ranges.length, 1, 'a seleção anterior é trocada, não acumulada');
  assert.equal(paragraph.clicks, 1);
});

test('a classe de exclusão é a que o widget do VLibras reconhece', () => {
  assert.equal(VLIBRAS_IGNORE_CLASS, 'vlibras-links');
});

test('focusButton leva o foco ao botão do widget e diz false enquanto ele não existe', () => {
  const { document, window } = createEnvironment();
  const gateway = new VLibrasGateway({ document, window });
  assert.equal(gateway.focusButton(), false, 'sem o wrapper do widget na página');

  const button = { focused: 0, focus() { this.focused += 1; } };
  const wrapper = { shadowRoot: null };
  document.getElementById = (id) => (id === 'vlibras-access-wrapper' ? wrapper : null);
  assert.equal(gateway.focusButton(), false, 'o wrapper existe, mas o shadow DOM ainda não');

  wrapper.shadowRoot = { getElementById: (id) => (id === 'vlibras-button' ? button : null) };
  assert.equal(gateway.focusButton(), true);
  assert.equal(button.focused, 1);
});

test('visiblePanelWidth conta só o que aparece na janela e trata painel inert ou transparente como fechado', () => {
  const rect = (left, right) => ({ left, right });
  assert.equal(visiblePanelWidth({ rect: rect(700, 1000), viewportWidth: 1000 }), 300, 'painel inteiro na janela');
  assert.equal(visiblePanelWidth({ rect: rect(850, 1150), viewportWidth: 1000 }), 150, 'só a parte que cabe na janela');
  assert.equal(visiblePanelWidth({ rect: rect(1700, 2000), viewportWidth: 1000 }), 0, 'fora da tela, como o widget deixa o painel ao fechar');
  assert.equal(visiblePanelWidth({ rect: rect(950, 1250), viewportWidth: 1000 }), 0, 'sobrando só uma ponta, que é o tamanho de um botão');
  assert.equal(visiblePanelWidth({ rect: rect(700, 1000), viewportWidth: 1000, inert: true }), 0);
  assert.equal(visiblePanelWidth({ rect: rect(700, 1000), viewportWidth: 1000, opacity: 0 }), 0);
  assert.equal(visiblePanelWidth({ rect: rect(700, 1000), viewportWidth: 1000, opacity: 0.4 }), 300, 'meio transparente ainda é visível');
});

// Observadores e painel de mentira, para disparar as notificações na mão.
function createPanelEnvironment() {
  const observers = [];
  const listeners = {};
  const fakeObserver = (kind) => class {
    constructor(callback) { this.kind = kind; this.callback = callback; this.disconnected = false; observers.push(this); }
    observe(target, options = {}) { this.target = target; this.options = options; }
    disconnect() { this.disconnected = true; }
  };
  const env = createEnvironment();
  const state = { rootExists: false, panel: null };
  const root = { shadowRoot: { getElementById: (id) => (id === 'vlibras-app' ? state.panel : null) } };
  env.document.getElementById = (id) => (id === 'vlibras-app-root' && state.rootExists ? root : null);
  Object.assign(env.window, {
    innerWidth: 1000,
    MutationObserver: fakeObserver('mutation'),
    ResizeObserver: fakeObserver('resize'),
    getComputedStyle: (element) => ({ opacity: String(element.opacity) }),
    addEventListener: (name, listener) => { listeners[name] = listener; },
    removeEventListener: (name) => { delete listeners[name]; },
  });

  // O painel aberto fica encostado na borda direita da janela. Fechado, o widget o deixa inert, transparente e fora da tela.
  const panel = (overrides = {}) => ({
    isConnected: true,
    inert: false,
    opacity: 1,
    left: 700,
    right: 1000,
    animations: [],
    getBoundingClientRect() { return { left: this.left, right: this.right }; },
    getAnimations() { return this.animations; },
    ...overrides,
  });
  const closePanel = (target) => Object.assign(target, { inert: true, opacity: 0, left: 1700, right: 2000 });

  // Dispara o observador mais recente que ainda está ativo e é do tipo pedido (e, nos de mutação, que olha os atributos do painel ou não).
  const fire = (kind, { attributes = false } = {}) => {
    const active = observers.filter((o) => o.kind === kind && !o.disconnected && Boolean(o.options?.attributes) === attributes);
    active.at(-1).callback();
  };
  return { ...env, observers, listeners, state, panel, closePanel, fire };
}

test('observePanel não avisa nada enquanto o widget não criou o painel', () => {
  const { document, window } = createPanelEnvironment();
  const widths = [];
  new VLibrasGateway({ document, window }).observePanel((width) => widths.push(width));
  assert.deepEqual(widths, []);
});

test('observePanel avisa a largura visível do painel quando ele abre, fecha e abre de novo, sem repetir avisos', () => {
  const { document, window, state, panel, closePanel, fire } = createPanelEnvironment();
  const widths = [];
  new VLibrasGateway({ document, window }).observePanel((width) => widths.push(width));

  // O widget cria o painel na primeira abertura: o observador do body percebe e passa a observar o painel.
  state.rootExists = true;
  state.panel = panel();
  fire('mutation');
  assert.deepEqual(widths, [300]);

  fire('resize');
  assert.deepEqual(widths, [300], 'a mesma largura não é avisada de novo');

  // Ao fechar, o widget mantém o painel no DOM, com a mesma largura, mas inert e fora da tela.
  closePanel(state.panel);
  fire('mutation', { attributes: true });
  assert.deepEqual(widths, [300, 0], 'o painel fechado continua com 300 px de largura e não pode contar como aberto');

  fire('resize');
  assert.deepEqual(widths, [300, 0], 'fechado continua em 0');

  state.panel.inert = false;
  state.panel.opacity = 1;
  state.panel.left = 700;
  state.panel.right = 1000;
  fire('mutation', { attributes: true });
  assert.deepEqual(widths, [300, 0, 300]);

  state.panel = null;
  fire('mutation');
  assert.deepEqual(widths, [300, 0, 300, 0], 'sem painel volta a 0');
});

test('observePanel trata o painel fora da tela como fechado mesmo sem o atributo inert', () => {
  const { document, window, state, panel } = createPanelEnvironment();
  const widths = [];
  state.rootExists = true;
  state.panel = panel({ left: 1700, right: 2000 });
  new VLibrasGateway({ document, window }).observePanel((width) => widths.push(width));
  assert.deepEqual(widths, [0]);
});

test('observePanel espera a animação terminar para medir a posição final, e mede de novo quando a janela muda de tamanho', async () => {
  const { document, window, listeners, state, panel, fire } = createPanelEnvironment();
  const widths = [];
  state.rootExists = true;
  // Abrindo, o painel começa transparente e fora de lugar, e só depois da animação chega à posição final.
  const opening = panel({ opacity: 0, left: 1000, right: 1300 });
  let finish;
  opening.animations = [{ finished: new Promise((resolve) => { finish = resolve; }) }];
  state.panel = opening;
  new VLibrasGateway({ document, window }).observePanel((width) => widths.push(width));
  assert.deepEqual(widths, [0]);

  Object.assign(opening, { opacity: 1, left: 700, right: 1000 });
  fire('mutation', { attributes: true });
  assert.deepEqual(widths, [0, 300]);

  // Uma animação que termina depois também refaz a medida.
  const closing = panel();
  let finishClosing;
  closing.animations = [{ finished: new Promise((resolve) => { finishClosing = resolve; }) }];
  state.panel = closing;
  fire('mutation');
  assert.deepEqual(widths, [0, 300], 'a mesma largura não é avisada de novo');
  Object.assign(closing, { opacity: 0, left: 1700, right: 2000 });
  finishClosing();
  finish();
  await new Promise((resolve) => setImmediate(resolve));
  assert.deepEqual(widths, [0, 300, 0]);

  // Numa janela estreita, o painel cobre a janela inteira e a largura visível é a da janela.
  state.panel = panel();
  fire('mutation');
  assert.deepEqual(widths, [0, 300, 0, 300]);
  window.innerWidth = 400;
  state.panel.left = 100;
  state.panel.right = 400;
  listeners.resize();
  assert.deepEqual(widths, [0, 300, 0, 300], 'o painel continua inteiro dentro da janela');
  window.innerWidth = 250;
  listeners.resize();
  assert.deepEqual(widths, [0, 300, 0, 300, 150], 'a parte cortada pela janela não conta');
});

test('observePanel devolve uma função que encerra todas as observações', () => {
  const { document, window, observers, listeners, state, panel, fire } = createPanelEnvironment();
  const widths = [];
  state.rootExists = true;
  state.panel = panel();
  const stop = new VLibrasGateway({ document, window }).observePanel((width) => widths.push(width));
  assert.deepEqual(widths, [300]);
  assert.ok(observers.some((o) => o.kind === 'mutation' && o.options.attributes), 'o painel é observado por mudança de atributos');
  assert.equal(typeof listeners.resize, 'function');

  state.panel.isConnected = false;
  fire('resize');
  assert.deepEqual(widths, [300, 0], 'painel fora do DOM é painel fechado');

  stop();
  assert.ok(observers.every((observer) => observer.disconnected));
  assert.equal(listeners.resize, undefined, 'o ouvinte de resize também sai');
});

test('panelState diz se o painel está aberto, se ainda mostra "iniciando" e há quanto tempo está aberto', () => {
  const { document, window, state, panel, closePanel } = createPanelEnvironment();
  let clock = 1000;
  const gateway = new VLibrasGateway({ document, window, now: () => clock });
  assert.deepEqual(gateway.panelState(), { open: false, starting: false, ageMs: null }, 'sem painel criado');

  state.rootExists = true;
  state.panel = panel({ textContent: 'Iniciando…' });
  assert.deepEqual(gateway.panelState(), { open: true, starting: true, ageMs: 0 });

  clock += 12000;
  state.panel.textContent = 'Tradutor Dicionário Guia Rápido';
  assert.deepEqual(gateway.panelState(), { open: true, starting: false, ageMs: 12000 }, 'o tempo conta desde a primeira vez que o painel apareceu');

  closePanel(state.panel);
  assert.deepEqual(gateway.panelState(), { open: false, starting: false, ageMs: null }, 'fechado, o painel inert e fora da tela não conta como aberto');

  clock += 5000;
  Object.assign(state.panel, { inert: false, opacity: 1, left: 700, right: 1000 });
  assert.equal(gateway.panelState().ageMs, 0, 'ao reabrir, a contagem recomeça');
});

test('openPanel clica no botão flutuante do widget só quando o painel está fechado', () => {
  const { document, window, state, panel } = createPanelEnvironment();
  const gateway = new VLibrasGateway({ document, window });
  const baseGetElementById = document.getElementById;
  const button = clickable();
  const wrapper = { shadowRoot: null };
  document.getElementById = (id) => (id === 'vlibras-access-wrapper' ? wrapper : baseGetElementById(id));

  assert.equal(gateway.openPanel(), false, 'sem o botão do widget na página');
  wrapper.shadowRoot = { getElementById: (id) => (id === 'vlibras-button' ? button : null) };

  assert.equal(gateway.openPanel(), true);
  assert.equal(button.clicks, 1);

  state.rootExists = true;
  state.panel = panel();
  assert.equal(gateway.openPanel(), false, 'com o painel aberto, o clique fecharia o painel, então não é feito');
  assert.equal(button.clicks, 1);
});

test('onTranslation avisa só os pedidos de tradução do widget e para de avisar quando a escuta termina', () => {
  const { document, window } = createEnvironment();
  const observers = [];
  window.PerformanceObserver = class {
    constructor(callback) { this.callback = callback; this.disconnected = false; observers.push(this); }
    observe(options) { this.options = options; }
    disconnect() { this.disconnected = true; }
  };
  const gateway = new VLibrasGateway({ document, window });
  const heard = [];
  const stop = gateway.onTranslation((entry) => heard.push(entry));

  assert.deepEqual(observers[0].options, { type: 'resource' });
  const entry = (name, responseStatus) => ({ name, responseStatus });
  observers[0].callback({
    getEntries: () => [
      entry('https://vlibras.gov.br/app/assets/avatar.data', 200),
      entry('https://traducao2.vlibras.gov.br/translate', 200),
      entry('https://traducao2.vlibras.gov.br/translate?x=1', 0),
      entry('https://traducao2.vlibras.gov.br/translated-file.js', 200),
    ],
  });
  assert.deepEqual(heard, [
    { url: 'https://traducao2.vlibras.gov.br/translate', status: 200 },
    { url: 'https://traducao2.vlibras.gov.br/translate?x=1', status: 0 },
  ]);

  stop();
  assert.equal(observers[0].disconnected, true);
});

// A API que o widget 7.12 publica em window.vlibras depois que o player carrega (lida no código dele e testada ao vivo em 30/11/2026).
const publishedApi = (overrides = {}) => ({
  isLoaded: true,
  status: 'idle',
  isPlayingWelcome: false,
  isTranslating: false,
  countGloss: { count: 0, max: 0 },
  translateAndPlay: async () => {},
  ...overrides,
});

test('apiState devolve null enquanto o player não carregou, e também numa versão do widget sem a API', () => {
  const { document, window } = createEnvironment();
  const gateway = new VLibrasGateway({ document, window });
  assert.equal(gateway.apiState(), null, 'sem window.vlibras');

  window.vlibras = { status: 'idle' };
  assert.equal(gateway.apiState(), null, 'sem translateAndPlay não é a API que o gateway conhece');

  window.vlibras = publishedApi({ isLoaded: false });
  assert.equal(gateway.apiState(), null, 'com o player ainda carregando');
});

test('apiState traduz o estado publicado pelo widget e tolera campos que faltem', () => {
  const { document, window } = createEnvironment();
  const gateway = new VLibrasGateway({ document, window });

  window.vlibras = publishedApi({ status: 'playing', isTranslating: true, countGloss: { count: 3, max: 10 }, gloss: 'VOZ OUVIR' });
  assert.deepEqual(gateway.apiState(), { status: 'playing', translating: true, count: 3, max: 10, gloss: 'VOZ OUVIR' });

  // Antes do primeiro texto o widget não tem glosa (undefined), e a animação de boas-vindas toca com status "playing".
  window.vlibras = publishedApi({ status: 'playing', isPlayingWelcome: true, countGloss: { count: 9, max: 15 }, gloss: undefined });
  assert.equal(gateway.apiState().gloss, '', 'sem glosa, o que toca não é um texto pedido');
  assert.ok(!('welcome' in gateway.apiState()), 'a flag de boas-vindas do widget não é confiável e não é repassada');

  window.vlibras = { translateAndPlay: async () => {} };
  assert.deepEqual(gateway.apiState(), { status: 'idle', translating: false, count: 0, max: 0, gloss: '' });
});

test('o widget troca o objeto window.vlibras a cada mudança de estado, então apiState lê o objeto atual', () => {
  const { document, window } = createEnvironment();
  const gateway = new VLibrasGateway({ document, window });
  window.vlibras = publishedApi({ status: 'playing', countGloss: { count: 1, max: 2 } });
  assert.equal(gateway.apiState().count, 1);
  window.vlibras = publishedApi({ status: 'idle', countGloss: { count: 2, max: 2 } });
  assert.deepEqual([gateway.apiState().status, gateway.apiState().count], ['idle', 2]);
});

test('playViaApi manda o texto a translateAndPlay e diz false se a API não existe ou a chamada falha', async () => {
  const { document, window } = createEnvironment();
  const gateway = new VLibrasGateway({ document, window });
  assert.equal(await gateway.playViaApi('Oi.'), false, 'sem a API');

  const sent = [];
  window.vlibras = publishedApi({ translateAndPlay: async (text) => { sent.push(text); } });
  assert.equal(await gateway.playViaApi('O texto do trecho.'), true);
  assert.deepEqual(sent, ['O texto do trecho.']);

  window.vlibras = publishedApi({ translateAndPlay: async () => { throw new Error('rede'); } });
  assert.equal(await gateway.playViaApi('Oi.'), false, 'a falha da chamada não estoura para quem pediu');
});

test('onTranslation devolve uma função vazia quando o navegador não tem PerformanceObserver', () => {
  const { document, window } = createEnvironment();
  const stop = new VLibrasGateway({ document, window }).onTranslation(() => {});
  assert.equal(typeof stop, 'function');
  assert.doesNotThrow(stop);
});
