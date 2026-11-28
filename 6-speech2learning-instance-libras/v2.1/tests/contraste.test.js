import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Confere o contraste (WCAG 2.2) dos pares de cores definidos nos tokens de src/styles.css, nos três temas.
// Se falhar, a cor nova de algum token deixou algum texto ou controle difícil de ler.
const css = readFileSync(new URL('../src/styles.css', import.meta.url), 'utf8');

/** Lê as variáveis de cor do bloco que começa no seletor indicado. */
function tokensOf(selector) {
  const start = css.indexOf(selector);
  assert.notEqual(start, -1, `Não achei o bloco ${selector} em styles.css.`);
  const block = css.slice(start, css.indexOf('}', start));
  return Object.fromEntries([...block.matchAll(/--([a-z-]+):\s*(#[0-9a-f]{6})\s*;/gi)].map(([, name, hex]) => [name, hex]));
}

const luminance = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

const contrast = (a, b) => {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
};

// Texto precisa de 4,5:1. Bordas de controles e elementos gráficos precisam de 3:1.
const PAIRS = [
  ['texto', 'fundo', 4.5], ['texto', 'superficie', 4.5], ['texto', 'realce-fundo', 4.5], ['texto', 'aviso-fundo', 4.5],
  ['suave', 'fundo', 4.5], ['suave', 'superficie', 4.5],
  ['realce', 'fundo', 4.5], ['realce', 'superficie', 4.5], ['realce', 'realce-fundo', 4.5], ['fundo', 'realce', 4.5],
  ['borda', 'fundo', 3], ['borda', 'superficie', 3], ['foco', 'fundo', 3], ['aviso-borda', 'fundo', 3],
];

const THEMES = {
  'claro': ':root {',
  'escuro (preferência do sistema)': ':root:not([data-contraste="alto"]) {',
  'alto contraste': ':root[data-contraste="alto"] {',
};

for (const [name, selector] of Object.entries(THEMES)) {
  test(`o tema ${name} tem contraste suficiente em todos os pares`, () => {
    const tokens = tokensOf(selector);
    const failures = [];
    for (const [foreground, background, minimum] of PAIRS) {
      assert.ok(tokens[foreground] && tokens[background], `Falta o token ${foreground} ou ${background} no tema ${name}.`);
      const ratio = contrast(tokens[foreground], tokens[background]);
      if (ratio < minimum) failures.push(`${foreground} sobre ${background}: ${ratio.toFixed(2)}:1 (mínimo ${minimum}:1)`);
    }
    assert.deepEqual(failures, []);
  });
}
