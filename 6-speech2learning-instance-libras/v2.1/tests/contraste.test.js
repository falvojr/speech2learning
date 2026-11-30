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

// Texto precisa de 4,5:1 (AA) e de 7:1 (AAA, veja abaixo). Bordas de controles e elementos gráficos precisam de 3:1.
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

/** Confere cada par e devolve as falhas, já com o contraste medido. `minimumOf` troca o mínimo de cada par. */
function failuresIn(tokens, themeName, minimumOf = (minimum) => minimum) {
  const failures = [];
  for (const [foreground, background, minimum] of PAIRS) {
    assert.ok(tokens[foreground] && tokens[background], `Falta o token ${foreground} ou ${background} no tema ${themeName}.`);
    const needed = minimumOf(minimum);
    const ratio = contrast(tokens[foreground], tokens[background]);
    if (ratio < needed) failures.push(`${foreground} sobre ${background}: ${ratio.toFixed(2)}:1 (mínimo ${needed}:1)`);
  }
  return failures;
}

for (const [name, selector] of Object.entries(THEMES)) {
  test(`o tema ${name} tem contraste suficiente em todos os pares`, () => {
    assert.deepEqual(failuresIn(tokensOf(selector), name), []);
  });
}

// WCAG 1.4.6 (nível AAA): o texto passa de 7:1. A declaração de acessibilidade (ACESSIBILIDADE.md) afirma isso, então este teste a sustenta.
// Só os pares de texto sobem para 7:1. Bordas e o anel de foco são elementos gráficos e seguem em 3:1 (WCAG 1.4.11).
for (const [name, selector] of Object.entries(THEMES)) {
  test(`o tema ${name} passa de 7:1 em todos os pares de texto (WCAG 1.4.6, AAA)`, () => {
    assert.deepEqual(failuresIn(tokensOf(selector), name, (minimum) => (minimum === 4.5 ? 7 : minimum)), []);
  });
}
