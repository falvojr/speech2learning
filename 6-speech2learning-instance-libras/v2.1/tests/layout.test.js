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
