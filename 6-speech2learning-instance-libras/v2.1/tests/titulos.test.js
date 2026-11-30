import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isTitleCasePtBr, titleCasePtBr } from '../src/adapters/presenters.js';

// Os títulos da interface e dos vídeos seguem o Title Case do português do Brasil (veja titleCasePtBr).
// Estes testes leem os arquivos reais, então um título novo fora da regra falha aqui e diz como ficaria certo.
const projectDir = fileURLToPath(new URL('..', import.meta.url));
const apiDir = fileURLToPath(new URL('../../../docs/api/', import.meta.url));
const html = readFileSync(join(projectDir, 'src', 'index.html'), 'utf8');
const playerPage = readFileSync(join(projectDir, 'src', 'ui', 'player-page.js'), 'utf8');

const plain = (markup) => markup.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
const wrong = (titles) => titles.filter((title) => !isTitleCasePtBr(title)).map((title) => `"${title}" deveria ser "${titleCasePtBr(title)}"`);

test('os títulos da página (h1, h2 e h3) estão em Title Case do português do Brasil', () => {
  const headings = [...html.matchAll(/<h[1-6]\b[^>]*>([\s\S]*?)<\/h[1-6]>/g)].map((match) => plain(match[1]));
  assert.ok(headings.length >= 6, 'o teste precisa achar os títulos da página');
  assert.deepEqual(wrong(headings), []);
});

test('o título da aba do navegador está em Title Case, na página e no código que o troca ao abrir um vídeo', () => {
  const pageTitle = /<title>([^<]*)<\/title>/.exec(html)?.[1];
  assert.ok(pageTitle, 'a página precisa de <title>');
  assert.deepEqual(wrong(pageTitle.split(' · ')), []);

  const suffix = /document\.title = `\$\{[^}]+\} · ([^`]+)`/.exec(playerPage)?.[1];
  assert.ok(suffix, 'o teste precisa achar o título da aba montado em player-page.js');
  assert.deepEqual(wrong([suffix]), []);
  assert.equal(suffix, pageTitle.split(' · ')[0], 'o título da aba é o mesmo antes e depois de abrir um vídeo');
});

test('os títulos em português dos vídeos, do catálogo e do contrato do vídeo das entrevistas, estão em Title Case', () => {
  const contracts = [];
  const catalog = JSON.parse(readFileSync(join(apiDir, 'catalog.json'), 'utf8'));
  for (const file of catalog.contracts) contracts.push(join(apiDir, file));
  contracts.push(join(projectDir, 'content', 'contrato-apresentacao-da-pesquisa.json'));
  assert.ok(contracts.length >= 2);

  const titles = [];
  for (const file of contracts) {
    assert.ok(existsSync(file), `não achei o contrato ${file}`);
    const localizations = JSON.parse(readFileSync(file, 'utf8')).metadata.localizations;
    for (const [tag, data] of Object.entries(localizations)) if (/^pt\b/i.test(tag)) titles.push(data.name);
  }
  assert.ok(titles.length >= 2);
  assert.deepEqual(wrong(titles), []);
});

test('nenhum contrato da pasta docs/api tem título em português fora do Title Case', () => {
  const found = readdirSync(apiDir).filter((file) => file.endsWith('.json') && file !== 'catalog.json');
  const titles = [];
  for (const file of found) {
    const contract = JSON.parse(readFileSync(join(apiDir, file), 'utf8'));
    for (const [tag, data] of Object.entries(contract.metadata?.localizations ?? {})) if (/^pt\b/i.test(tag)) titles.push(data.name);
  }
  assert.deepEqual(wrong(titles), []);
});
