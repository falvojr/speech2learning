import { VLIBRAS_IGNORE_CLASS } from '../adapters/vlibras-gateway.js';

/** Botões, links, rótulos e o título de um bloco recolhível (summary) são controles da página, e o widget do VLibras não deve interceptar o clique neles para traduzir o texto. */
const OWN_CONTROLS = new Set(['button', 'a', 'label', 'summary']);

/**
 * Cria um elemento do DOM.
 * O texto entra sempre como texto, nunca como HTML.
 * Os controles (botão, link, rótulo e summary) já saem marcados para o widget do VLibras não interceptar o clique deles.
 * @param {string} tag
 * @param {Record<string, string | boolean | Function | null | undefined>} [attrs]
 * @param {...(Node | string | null | undefined | false)} children
 */
export function h(tag, attrs = {}, ...children) {
  const element = document.createElement(tag);
  for (const [name, value] of Object.entries(attrs)) {
    if (value === false || value == null) continue;
    if (name === 'class') element.className = value;
    else if (name.startsWith('on') && typeof value === 'function') element.addEventListener(name.slice(2), value);
    else element.setAttribute(name, value === true ? '' : value);
  }
  if (OWN_CONTROLS.has(tag)) element.className = [element.className, VLIBRAS_IGNORE_CLASS].filter(Boolean).join(' ');
  element.append(...children.filter((child) => child != null && child !== false));
  return element;
}
