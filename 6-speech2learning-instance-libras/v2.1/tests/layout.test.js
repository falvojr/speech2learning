import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Estes testes conferem decisões de layout que quebraram sem ninguém perceber e não aparecem em teste de lógica.
// Não há navegador no CI, então eles leem o CSS e o HTML como texto e verificam só as regras que sustentam cada decisão.
const css = readFileSync(new URL('../src/styles.css', import.meta.url), 'utf8');
const html = readFileSync(new URL('../src/index.html', import.meta.url), 'utf8');

/** Devolve o texto entre as chaves que abrem em `start`, contando as chaves aninhadas. */
function blockFrom(text, start) {
  const open = text.indexOf('{', start);
  let depth = 0;
  for (let i = open; i < text.length; i++) {
    if (text[i] === '{') depth++;
    if (text[i] === '}' && --depth === 0) return text.slice(open + 1, i);
  }
  throw new Error('Chave sem par no CSS.');
}

/** Devolve o bloco de declarações da primeira regra com este seletor dentro de `scope`. */
function rule(scope, selector) {
  const match = new RegExp(`(^|[\\s}])${selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*\\{`, 'm').exec(scope);
  assert.ok(match, `não achei a regra ${selector}`);
  return blockFrom(scope, match.index + match[0].length - 1);
}

function wideScreenBlock() {
  const starts = [...css.matchAll(/@media \(min-width: 60rem\)\s*\{/g)].map((match) => match.index);
  const blocks = starts.map((start) => blockFrom(css, start));
  const found = blocks.find((block) => block.includes('.video-fixo'));
  assert.ok(found, 'o bloco de telas largas com o vídeo fixo precisa existir');
  return found;
}

test('em telas largas, o vídeo fica fixo e a coluna dele tem a altura da transcrição, para ele continuar à vista até o fim', () => {
  const block = wideScreenBlock();
  assert.match(rule(block, '.video-fixo'), /position:\s*sticky/);
  // Um elemento fixo só acompanha a rolagem dentro da coluna em que está, e uma coluna com a altura do conteúdo soltava o vídeo depois de uns 25% da transcrição.
  assert.match(rule(block, '.coluna-video'), /align-self:\s*stretch/);
});

test('o tamanho do texto e o contraste ficam à vista, e os outros três ajustes ficam recolhidos em "Mais ajustes"', () => {
  const details = /<details class="mais-ajustes">([\s\S]*?)<\/details>/.exec(html);
  assert.ok(details, 'os ajustes recolhidos precisam estar em um <details>');
  const idsIn = (text) => [...text.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]);
  const inside = idsIn(details[1]);
  const outside = idsIn(html.replace(details[0], ''));
  assert.deepEqual(inside.sort(), ['legendas', 'pausar-trecho', 'seguir-video']);
  for (const id of ['texto-menos', 'texto-mais', 'texto-valor', 'alto-contraste']) assert.ok(outside.includes(id), `${id} deveria ficar à vista`);
});

test('o título do bloco recolhido (summary) também leva a classe de exclusão do VLibras', () => {
  const summaries = [...html.matchAll(/<summary\b[^>]*>/g)].map((match) => match[0]);
  assert.ok(summaries.length >= 1, 'o teste precisa achar o summary');
  for (const tag of summaries) assert.match(tag, /class="[^"]*\bvlibras-links\b[^"]*"/);
});

test('a lista de vídeos tem um id, para o código poder escondê-la quando há um vídeo só', () => {
  assert.match(html, /<section id="galeria" class="videos"/);
});

test('os botões do trecho não entram na seleção de texto, para o VLibras receber só o que foi dito', () => {
  // Sem isso, selecionar dois trechos com o mouse leva junto o texto dos botões, e o avatar sinalizou "VLIBRAS 2 HORA 52 MINUTO".
  assert.match(css, /\.trecho button,\s*\.voltar-area button\s*\{[^}]*\buser-select:\s*none/);
});

test('o botão "Voltar ao trecho atual" começa escondido e fica numa faixa de altura zero, para não empurrar a transcrição', () => {
  assert.match(html, /<div class="voltar-area">\s*<button type="button" id="voltar-ao-trecho"[^>]*\bhidden\b[^>]*>Voltar ao trecho atual<\/button>\s*<\/div>/);
  const area = rule(css, '.voltar-area');
  assert.match(area, /position:\s*sticky/);
  assert.match(area, /height:\s*0\b/);
  assert.match(css, /^\.voltar-area button\s*\{[^}]*position:\s*absolute/m);
});

test('o título da página leva a palavra-chave na cor de destaque, e os cantos e a pílula do horário vêm dos tokens', () => {
  assert.match(html, /<h1>Player <span class="destaque">Acessível<\/span><\/h1>/);
  assert.match(css, /\.topo h1 \.destaque\s*\{[^}]*color:\s*var\(--realce\)/);
  assert.match(css, /--raio:\s*0\.625rem/);
  assert.match(css, /--raio-grande:\s*0\.875rem/);
  assert.match(rule(css, '.trecho .ir'), /border-radius:\s*999px/);
});

test('o botão "Voltar ao trecho atual" vem antes da lista de trechos, para quem usa o teclado chegar nele sem passar por todos os trechos', () => {
  assert.ok(html.indexOf('id="voltar-ao-trecho"') < html.indexOf('id="trechos"'));
});
