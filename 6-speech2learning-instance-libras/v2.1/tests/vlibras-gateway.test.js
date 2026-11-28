import { test } from 'node:test';
import assert from 'node:assert/strict';
import { VLIBRAS_IGNORE_CLASS, VLibrasGateway } from '../src/adapters/vlibras-gateway.js';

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

// Observadores de mentira, para disparar as notificações na mão.
function createPanelEnvironment() {
  const observers = [];
  class FakeObserver {
    constructor(callback) { this.callback = callback; this.disconnected = false; observers.push(this); }
    observe() {}
    disconnect() { this.disconnected = true; }
  }
  const env = createEnvironment();
  const state = { rootExists: false, panel: null };
  const root = { shadowRoot: { getElementById: (id) => (id === 'vlibras-app' ? state.panel : null) } };
  env.document.getElementById = (id) => (id === 'vlibras-app-root' && state.rootExists ? root : null);
  env.window.MutationObserver = FakeObserver;
  env.window.ResizeObserver = FakeObserver;
  const panel = (width) => ({ isConnected: true, getBoundingClientRect: () => ({ width }) });
  return { ...env, observers, state, panel };
}

test('observePanel não avisa nada enquanto o widget não criou o painel', () => {
  const { document, window } = createPanelEnvironment();
  const widths = [];
  new VLibrasGateway({ document, window }).observePanel((width) => widths.push(width));
  assert.deepEqual(widths, []);
});

test('observePanel avisa a largura do painel quando ele abre, muda e fecha, sem repetir avisos', () => {
  const { document, window, observers, state, panel } = createPanelEnvironment();
  const widths = [];
  new VLibrasGateway({ document, window }).observePanel((width) => widths.push(width));

  // O widget cria o painel na primeira abertura: o observador do body percebe e passa a observar o painel.
  state.rootExists = true;
  state.panel = panel(300);
  observers[0].callback();
  assert.deepEqual(widths, [300]);

  observers.at(-1).callback();
  assert.deepEqual(widths, [300], 'a mesma largura não é avisada de novo');

  // Fechado, o painel some ou encolhe para o tamanho de um botão.
  state.panel = panel(40);
  observers[1].callback();
  assert.deepEqual(widths, [300, 0]);

  state.panel = null;
  observers[1].callback();
  assert.deepEqual(widths, [300, 0], 'sem painel continua em 0');
});

test('observePanel trata painel fora do DOM como fechado e devolve uma função que encerra a observação', () => {
  const { document, window, observers, state } = createPanelEnvironment();
  const widths = [];
  state.rootExists = true;
  state.panel = { isConnected: true, getBoundingClientRect: () => ({ width: 300 }) };
  const stop = new VLibrasGateway({ document, window }).observePanel((width) => widths.push(width));
  assert.deepEqual(widths, [300]);

  state.panel.isConnected = false;
  observers.at(-1).callback();
  assert.deepEqual(widths, [300, 0]);

  stop();
  assert.ok(observers.every((observer) => observer.disconnected));
});
