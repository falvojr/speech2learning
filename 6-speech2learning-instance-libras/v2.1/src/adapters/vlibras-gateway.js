/**
 * Classe que o widget do VLibras reconhece como "não interceptar o clique neste elemento".
 * Com o painel do avatar aberto, o widget captura os cliques da página e traduz o texto do elemento clicado, o que impede os nossos botões de funcionar.
 * Os elementos com esta classe recebem o clique normalmente.
 * Esta classe não está no manual do widget e foi encontrada no código dele (versão 7.12), então precisa ser conferida quando o widget for atualizado.
 */
export const VLIBRAS_IGNORE_CLASS = 'vlibras-links';

const PANEL_ROOT_ID = 'vlibras-app-root';
const PANEL_ID = 'vlibras-app';

/** Abaixo desta largura, em pixels, o que o widget mostra é só o botão, e não o painel do avatar. */
const MIN_PANEL_WIDTH = 120;

/**
 * Gateway do VLibras, o avatar de Libras do governo federal.
 *
 * O VLibras é um widget fechado: não há API para comandar a sinalização, o elemento dele não pode ser movido no DOM (a inicialização quebra) e ele só sinaliza sob demanda, a partir do texto que a pessoa seleciona.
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
  #ready = false;
  #promise = null;

  constructor({ document, window, scriptUrl = 'https://vlibras.gov.br/app/vlibras-plugin.js', appUrl = 'https://vlibras.gov.br/app', timeoutMs = 10000 }) {
    this.#document = document;
    this.#window = window;
    this.#scriptUrl = scriptUrl;
    this.#appUrl = appUrl;
    this.#timeoutMs = timeoutMs;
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
   * Avisa a largura, em pixels, que o painel do avatar ocupa na tela, e 0 quando o painel está fechado.
   * O painel fica num shadow DOM aberto, que o widget só cria na primeira vez em que é aberto.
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

    const report = () => {
      const measured = panel?.isConnected ? Math.round(panel.getBoundingClientRect().width) : 0;
      const width = measured >= MIN_PANEL_WIDTH ? measured : 0;
      if (width === lastWidth) return;
      lastWidth = width;
      onChange(width);
    };

    const findPanel = () => {
      const shadow = doc.getElementById(PANEL_ROOT_ID)?.shadowRoot;
      if (!shadow) return;

      if (!shadowObserver) {
        shadowObserver = new win.MutationObserver(findPanel);
        shadowObserver.observe(shadow, { childList: true, subtree: true });
      }

      const next = shadow.getElementById(PANEL_ID);
      if (next !== panel) {
        resizeObserver?.disconnect();
        panel = next;
        if (panel) {
          resizeObserver = new win.ResizeObserver(report);
          resizeObserver.observe(panel);
        }
      }
      report();
    };

    const bodyObserver = new win.MutationObserver(findPanel);
    bodyObserver.observe(doc.body, { childList: true });
    findPanel();

    return () => {
      bodyObserver.disconnect();
      shadowObserver?.disconnect();
      resizeObserver?.disconnect();
    };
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
