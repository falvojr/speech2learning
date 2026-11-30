/**
 * Classe que o widget do VLibras reconhece como "não interceptar o clique neste elemento".
 * Com o painel do avatar aberto, o widget captura os cliques da página e traduz o texto do elemento clicado, o que impede os nossos botões de funcionar.
 * Os elementos com esta classe recebem o clique normalmente.
 * Esta classe não está no manual do widget e foi encontrada no código dele (versão 7.12), então precisa ser conferida quando o widget for atualizado.
 */
export const VLIBRAS_IGNORE_CLASS = 'vlibras-links';

const PANEL_ROOT_ID = 'vlibras-app-root';
const PANEL_ID = 'vlibras-app';
const ACCESS_BUTTON_ID = 'vlibras-button';

/**
 * Id do elemento em que o widget guarda o botão que abre o avatar (o botão fica no shadow DOM dele).
 * O atalho "Pular para o VLibras" aponta para este id, e o axe só dispensa da regra de regiões os atalhos que apontam para um elemento que existe.
 */
export const VLIBRAS_ACCESS_WRAPPER_ID = 'vlibras-access-wrapper';

/** Abaixo desta largura, em pixels, o que o widget mostra é só o botão, e não o painel do avatar. */
const MIN_PANEL_WIDTH = 120;

/** Endereço do pedido de tradução do widget (POST traducao2.vlibras.gov.br/translate). É a única prova de que um pedido de sinalização foi aceito. */
const TRANSLATION_REQUEST = /\/translate(\?|$)/;

/** O painel mostra este texto enquanto o avatar inicia. Na partida a frio ele aparece só depois de uns 9 s e sai por volta dos 19 s, então a ausência dele não prova que o avatar está pronto. */
const STARTING_TEXT = /iniciando/i;

/**
 * Largura, em pixels, da parte do painel do avatar que aparece na tela.
 * Ao ser fechado, o widget não remove o painel: ele o marca como inert e o desliza para fora da tela, com opacidade 0 e a mesma largura de antes.
 * Por isso a largura do elemento não diz se o painel está aberto, e o que vale é o que aparece dentro da janela.
 * @param {{ rect: { left: number, right: number }, viewportWidth: number, opacity?: number, inert?: boolean }} panel
 * @returns {number} 0 se o painel estiver inert, transparente, fora da tela ou só do tamanho de um botão
 */
export function visiblePanelWidth({ rect, viewportWidth, opacity = 1, inert = false }) {
  if (inert || opacity === 0) return 0;
  const visible = Math.min(rect.right, viewportWidth) - Math.max(rect.left, 0);
  return visible >= MIN_PANEL_WIDTH ? Math.round(visible) : 0;
}

/**
 * Gateway do VLibras, o avatar de Libras do governo federal.
 *
 * O VLibras é um widget do governo, sem manual para quem o embute: o elemento dele não pode ser movido no DOM (a inicialização quebra) e o painel é fixo à direita.
 * Na versão 7.12, depois que o player carrega, o widget publica `window.vlibras` com `translateAndPlay` e o estado do avatar (veja apiState e playViaApi).
 * Essa API não está no manual, então ela é a primeira escolha, e o envio por seleção de texto (veja sign) continua como plano B para uma versão que a tire.
 * Este gateway carrega o widget, no modo padrão, e concentra o que depende dos detalhes dele.
 *
 * Importante: chame load() logo no início da página, antes de qualquer espera por dados.
 * O widget termina de se iniciar no evento load da janela, então precisa estar a caminho antes dele.
 */
export class VLibrasGateway {
  #document;
  #window;
  #scriptUrl;
  #appUrl;
  #timeoutMs;
  #now;
  #ready = false;
  #promise = null;
  #openedAt = null;

  constructor({ document, window, scriptUrl = 'https://vlibras.gov.br/app/vlibras-plugin.js', appUrl = 'https://vlibras.gov.br/app', timeoutMs = 10000, now = () => Date.now() }) {
    this.#document = document;
    this.#window = window;
    this.#scriptUrl = scriptUrl;
    this.#appUrl = appUrl;
    this.#timeoutMs = timeoutMs;
    this.#now = now;
  }

  isReady() {
    return this.#ready;
  }

  /** @returns {Promise<{ ready: boolean, reason?: 'rede' | 'tempo' | 'erro' }>} */
  load() {
    if (this.#promise) return this.#promise;
    this.#promise = new Promise((resolve) => {
      this.#mountMarkup();

      const script = this.#document.createElement('script');
      script.src = this.#scriptUrl;
      script.async = true;

      const giveUp = (reason) => {
        clearTimeout(timer);
        resolve({ ready: false, reason });
      };
      const timer = setTimeout(() => giveUp('tempo'), this.#timeoutMs);

      script.onload = () => {
        clearTimeout(timer);
        try {
          new this.#window.VLibras.Widget(this.#appUrl);
          this.#ready = true;
          resolve({ ready: true });
        } catch {
          giveUp('erro');
        }
      };
      script.onerror = () => giveUp('rede');
      this.#document.body.append(script);
    });
    return this.#promise;
  }

  /**
   * Pede ao avatar que sinalize o texto de um elemento da página.
   * O widget lê o texto selecionado no momento de um clique, então selecionamos o texto do elemento e disparamos o clique nele.
   * Se o widget não estiver carregado, o texto fica só selecionado, para a pessoa usar o VLibras quando ele estiver disponível.
   * @param {HTMLElement} element
   * @returns {boolean} true se o pedido foi enviado ao widget
   */
  sign(element) {
    const range = this.#document.createRange();
    range.selectNodeContents(element);
    const selection = this.#window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);

    if (!this.#ready) return false;
    element.click();
    return true;
  }

  /**
   * Leva o foco do teclado ao botão que abre o painel do VLibras.
   * O widget põe esse botão, num shadow DOM aberto, no fim da página, e por isso ele é o último da ordem do Tab.
   * @returns {boolean} false se o botão ainda não existe, ou se uma versão futura do widget mudou a estrutura
   */
  focusButton() {
    const button = this.#accessButton();
    if (!button) return false;
    button.focus();
    return true;
  }

  /**
   * Abre o painel do avatar, clicando no botão flutuante do widget, se o painel estiver fechado.
   * @returns {boolean} true se o clique foi feito, e false se o painel já está aberto ou se o botão não existe
   */
  openPanel() {
    if (this.panelState().open) return false;
    const button = this.#accessButton();
    if (!button) return false;
    button.click();
    return true;
  }

  /**
   * Diz como está o painel do avatar neste instante.
   * `open` vale quando o painel aparece na janela (veja visiblePanelWidth), `starting` quando ele ainda mostra que está iniciando, e `ageMs` é o tempo, em milissegundos, desde que ele apareceu (null se estiver fechado).
   * @returns {{ open: boolean, starting: boolean, ageMs: number | null }}
   */
  panelState() {
    const panel = this.#panel();
    const open = this.#visibleWidth(panel) > 0;
    if (!open) {
      this.#openedAt = null;
      return { open: false, starting: false, ageMs: null };
    }
    this.#openedAt ??= this.#now();
    return { open: true, starting: STARTING_TEXT.test(panel.textContent ?? ''), ageMs: this.#now() - this.#openedAt };
  }

  /**
   * Avisa cada vez que o widget pede uma tradução ao serviço do VLibras, com o endereço e o status HTTP da resposta.
   * O pedido só aparece depois que a resposta chega, e é a prova de que o avatar aceitou o texto: durante a partida a frio, os cliques no texto são ignorados e nada é pedido.
   * @param {(entry: { url: string, status: number | undefined }) => void} callback
   * @returns {() => void} função que encerra a escuta
   */
  onTranslation(callback) {
    const Observer = this.#window.PerformanceObserver;
    if (typeof Observer !== 'function') return () => {};
    const observer = new Observer((list) => {
      for (const entry of list.getEntries()) if (TRANSLATION_REQUEST.test(entry.name)) callback({ url: entry.name, status: entry.responseStatus });
    });
    observer.observe({ type: 'resource' });
    return () => observer.disconnect();
  }

  /**
   * Estado do avatar pela API que o widget publica em `window.vlibras` depois que o player carrega (versão 7.12, medido em 30/11/2026).
   * `status` é 'playing', 'paused' ou 'idle', `count` e `max` dizem em qual sinal o avatar está, e `gloss` é a glosa do último texto que o widget recebeu ('' antes do primeiro).
   * A animação de boas-vindas não traz glosa, e o widget só grava a glosa quando recebe um texto, então ela distingue o trecho pedido do que já estava tocando.
   * A flag de boas-vindas do widget (`isPlayingWelcome`) não serve para isso: ela começa ligada e ficou ligada enquanto o avatar sinalizava o nosso texto (medido em 30/11/2026).
   * Antes de o player carregar, ou numa versão do widget sem essa API, devolve null, e o pedido cai no envio por seleção de texto.
   * @returns {{ status: string, translating: boolean, count: number, max: number, gloss: string } | null}
   */
  apiState() {
    const api = this.#api();
    if (!api || api.isLoaded === false) return null;
    return {
      status: String(api.status ?? 'idle'),
      translating: api.isTranslating === true,
      count: Number(api.countGloss?.count) || 0,
      max: Number(api.countGloss?.max) || 0,
      gloss: typeof api.gloss === 'string' ? api.gloss : '',
    };
  }

  /**
   * Manda o texto ao avatar pela API do widget (`translateAndPlay`), que traduz e sinaliza, e interrompe a animação de boas-vindas ou o trecho anterior.
   * O painel precisa estar aberto: com ele fechado, o widget pausa a animação.
   * @param {string} text
   * @returns {Promise<boolean>} false se o widget não tem a API ou se a chamada falhou
   */
  async playViaApi(text) {
    const api = this.#api();
    if (!api) return false;
    try {
      await api.translateAndPlay(text);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Avisa a largura, em pixels, que o painel do avatar ocupa na tela, e 0 quando o painel está fechado.
   * O painel fica num shadow DOM aberto, que o widget só cria na primeira vez em que é aberto.
   * Aberto e fechado se distinguem pelo que aparece na janela (veja visiblePanelWidth), e a medida é refeita quando o painel muda de classe ou de estado, quando a janela muda de tamanho e quando as animações dele terminam.
   * Se uma versão futura do widget mudar isso, nada é avisado e a página segue com a reserva de espaço mínima.
   * @param {(width: number) => void} onChange
   * @returns {() => void} função que encerra a observação
   */
  observePanel(onChange) {
    const doc = this.#document;
    const win = this.#window;
    let panel = null;
    let lastWidth = -1;
    let resizeObserver = null;
    let shadowObserver = null;
    let panelObserver = null;

    const report = () => {
      const width = this.#visibleWidth(panel);
      if (width > 0) this.#openedAt ??= this.#now();
      else this.#openedAt = null;
      if (width === lastWidth) return;
      lastWidth = width;
      onChange(width);
    };

    // O widget abre e fecha o painel com uma animação, e a posição final só vale quando ela termina.
    // Por isso a medida é feita já e de novo no fim das animações em curso.
    const measure = () => {
      report();
      const animations = panel?.getAnimations?.() ?? [];
      if (animations.length > 0) Promise.allSettled(animations.map((animation) => animation.finished)).then(report);
    };

    const findPanel = () => {
      const shadow = doc.getElementById(PANEL_ROOT_ID)?.shadowRoot;
      if (!shadow) return;

      if (!shadowObserver) {
        shadowObserver = new win.MutationObserver(findPanel);
        shadowObserver.observe(shadow, { childList: true, subtree: true });
      }

      const next = shadow.getElementById(PANEL_ID);
      if (next === panel) {
        report();
        return;
      }
      resizeObserver?.disconnect();
      panelObserver?.disconnect();
      panel = next;
      if (panel) {
        resizeObserver = new win.ResizeObserver(report);
        resizeObserver.observe(panel);
        panelObserver = new win.MutationObserver(measure);
        panelObserver.observe(panel, { attributes: true, attributeFilter: ['class', 'inert', 'style'] });
      }
      measure();
    };

    const bodyObserver = new win.MutationObserver(findPanel);
    bodyObserver.observe(doc.body, { childList: true });
    win.addEventListener('resize', report);
    findPanel();

    return () => {
      bodyObserver.disconnect();
      shadowObserver?.disconnect();
      resizeObserver?.disconnect();
      panelObserver?.disconnect();
      win.removeEventListener('resize', report);
    };
  }

  /** A API do widget, ou null se ela não existe (antes de o player carregar, ou numa versão que não a publica). */
  #api() {
    const api = this.#window.vlibras;
    return api && typeof api.translateAndPlay === 'function' ? api : null;
  }

  /** O botão flutuante que abre o painel, dentro do shadow DOM do widget. */
  #accessButton() {
    return this.#document.getElementById(VLIBRAS_ACCESS_WRAPPER_ID)?.shadowRoot?.getElementById(ACCESS_BUTTON_ID) ?? null;
  }

  /** O painel do avatar, que o widget só cria na primeira abertura. */
  #panel() {
    return this.#document.getElementById(PANEL_ROOT_ID)?.shadowRoot?.getElementById(PANEL_ID) ?? null;
  }

  /** Largura da parte do painel que aparece na janela (0 se ele não existe, saiu do DOM ou está fechado). */
  #visibleWidth(panel) {
    if (!panel?.isConnected) return 0;
    const win = this.#window;
    return visiblePanelWidth({
      rect: panel.getBoundingClientRect(),
      viewportWidth: win.innerWidth,
      opacity: Number(win.getComputedStyle(panel).opacity),
      inert: panel.inert === true,
    });
  }

  /** Cria a marcação que o widget espera encontrar na página. */
  #mountMarkup() {
    const doc = this.#document;
    const host = doc.createElement('div');
    host.setAttribute('vw', '');
    host.className = 'enabled';

    const button = doc.createElement('div');
    button.setAttribute('vw-access-button', '');
    button.className = 'active';

    const wrapper = doc.createElement('div');
    wrapper.setAttribute('vw-plugin-wrapper', '');
    const top = doc.createElement('div');
    top.className = 'vw-plugin-top-wrapper';
    wrapper.append(top);

    host.append(button, wrapper);
    doc.body.append(host);
  }
}
