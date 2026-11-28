/**
 * Gateway do VLibras, o avatar de Libras do governo federal.
 *
 * O VLibras é um widget fechado: não há API para comandar a sinalização, o elemento dele não pode ser movido no DOM (a inicialização quebra) e ele só sinaliza sob demanda, a partir do texto que a pessoa seleciona.
 * Este gateway só carrega o widget, no modo padrão.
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
