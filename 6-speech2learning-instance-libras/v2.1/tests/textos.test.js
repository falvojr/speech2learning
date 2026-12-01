import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SIGN_BUTTON_LABEL } from '../src/adapters/presenters.js';
import { VLIBRAS_ACCESS_WRAPPER_ID } from '../src/adapters/vlibras-gateway.js';
import { listFiles } from '../tools/publish.mjs';

// O nome do botão aparece em três lugares que as pessoas leem juntos: o botão, a caixa "Como usar" e o roteiro do vídeo.
// Se um deles mudar sozinho, a instrução fica errada, então estes testes conferem que os três falam do mesmo botão.
const projectDir = fileURLToPath(new URL('..', import.meta.url));
const html = readFileSync(join(projectDir, 'src', 'index.html'), 'utf8');
const roteiro = readFileSync(join(projectDir, 'content', 'roteiro-video-apresentacao.md'), 'utf8');

test('o botão, a ajuda da página e o roteiro do vídeo falam do botão de Libras pelo mesmo nome', () => {
  assert.equal(SIGN_BUTTON_LABEL, 'Ver trecho atual em Libras');
  assert.match(html, new RegExp(`<button type="button" id="ver-em-libras"[^>]*>${SIGN_BUTTON_LABEL}</button>`), 'o botão da página tem o texto da constante');
  const ajuda = /<details class="ajuda">[\s\S]*?<\/details>/.exec(html)?.[0] ?? '';
  assert.ok(ajuda.includes(`"${SIGN_BUTTON_LABEL}"`), 'a ajuda precisa citar o botão entre aspas');
  assert.ok(roteiro.includes(`"${SIGN_BUTTON_LABEL}"`), 'o roteiro precisa citar o botão entre aspas');
});

test('a opção "Libras trecho a trecho" tem o mesmo nome na página, na ajuda e no roteiro do vídeo', () => {
  const nome = 'Libras trecho a trecho';
  assert.match(html, new RegExp(`<input type="checkbox" id="revezamento"[^>]*> ${nome}</label>`), 'a opção da página tem o nome combinado');
  const ajuda = /<details class="ajuda">[\s\S]*?<\/details>/.exec(html)?.[0] ?? '';
  assert.ok(ajuda.includes(`"${nome}"`), 'a ajuda precisa citar a opção entre aspas');
  const falado = roteiro.slice(roteiro.indexOf('## Texto para gravar'), roteiro.indexOf('## Notas para a equipe'));
  assert.ok(falado.includes(`"${nome}"`), 'o texto para gravar precisa citar a opção entre aspas');
});

test('os nomes antigos do botão não sobraram em nenhum arquivo do código nem no roteiro', () => {
  const srcDir = join(projectDir, 'src');
  const files = listFiles(srcDir).map((file) => join(srcDir, file));
  files.push(join(projectDir, 'content', 'roteiro-video-apresentacao.md'));
  const leftovers = files.filter((file) => /Selecionar para o VLibras|"Ver em Libras"/.test(readFileSync(file, 'utf8')));
  assert.deepEqual(leftovers, []);
});

test('o atalho para o VLibras começa escondido e vem depois dos atalhos para o vídeo e para a transcrição', () => {
  const skips = [...html.matchAll(/<a class="pular[^"]*"[^>]*>[^<]*<\/a>/g)].map((match) => match[0]);
  assert.equal(skips.length, 3);
  assert.match(skips[0], /href="#video"/);
  assert.match(skips[1], /href="#transcricao"/);
  assert.match(skips[2], /id="pular-vlibras"/);
  // Um href que não aponta para um elemento existente (como "#") faz o axe apontar o atalho como conteúdo fora de uma região da página.
  assert.match(skips[2], new RegExp(`href="#${VLIBRAS_ACCESS_WRAPPER_ID}"`), 'o atalho precisa apontar para o elemento do widget que o gateway usa');
  assert.match(skips[2], /\bhidden\b/, 'sem o widget carregado, o atalho não leva a lugar nenhum');
  assert.match(skips[2], /class="[^"]*\bvlibras-links\b/);
});
