import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parseGlossary } from '../src/adapters/glossary.js';
import { normalizeText } from '../src/core/entities.js';

// O glossário de termos (definições em texto) é outra coisa que o glossário de correções da transcrição (content/glossario-transcricao.json, veja glossary.test.js).
const read = (relative) => JSON.parse(readFileSync(fileURLToPath(new URL(relative, import.meta.url)), 'utf8'));

test('parseGlossary lê o arquivo, que usa chaves em português, e entrega o glossário do núcleo', () => {
  const glossary = parseGlossary({ validado: true, termos: [{ termo: 'Libras', definicao: 'Língua Brasileira de Sinais.', fonte: 'Roteiro' }, { termo: 'Avatar', definicao: 'Personagem animado.' }] });
  assert.equal(glossary.validated, true);
  assert.deepEqual(glossary.terms.map(({ term, definition, source }) => [term, definition, source]), [
    ['Avatar', 'Personagem animado.', ''],
    ['Libras', 'Língua Brasileira de Sinais.', 'Roteiro'],
  ]);
  assert.equal(parseGlossary({ termos: [{ termo: 'A', definicao: 'B' }] }).validated, false, 'sem "validado", é rascunho');
});

test('parseGlossary ignora chaves extras, como o _sobre que explica o arquivo', () => {
  assert.doesNotThrow(() => parseGlossary({ _sobre: ['texto'], validado: false, termos: [{ termo: 'A', definicao: 'B', outro: 1 }] }));
});

test('parseGlossary recusa o que não tem a lista de termos ou tem um termo incompleto', () => {
  assert.throws(() => parseGlossary(null), { code: 'GLOSSARIO_INVALIDO' });
  assert.throws(() => parseGlossary({ terms: [] }), { code: 'GLOSSARIO_INVALIDO' }, 'as chaves em inglês não valem');
  assert.throws(() => parseGlossary({ termos: [] }), { code: 'SEM_TERMOS' });
  assert.throws(() => parseGlossary({ termos: [{ termo: 'A' }] }), { code: 'DEFINICAO_VAZIA' });
  assert.throws(() => parseGlossary({ termos: [null] }), { code: 'TERMO_VAZIO' });
});

test('o rascunho do glossário das entrevistas é lido, tem fonte em todo termo e ainda não foi validado', () => {
  const glossary = parseGlossary(read('../content/glossario-apresentacao-da-pesquisa.json'));
  assert.ok(glossary.terms.length >= 5);
  assert.deepEqual(glossary.terms.filter((item) => !item.source), [], 'toda definição precisa de uma fonte para quem for validar');
  assert.equal(glossary.validated, false, 'quem valida é uma pessoa, e só ela troca "validado" para true');
});

test('todo termo do glossário das entrevistas aparece no texto do roteiro, que é o que o vídeo vai dizer', () => {
  const roteiro = readFileSync(fileURLToPath(new URL('../content/roteiro-video-apresentacao.md', import.meta.url)), 'utf8');
  const spoken = normalizeText(roteiro.slice(roteiro.indexOf('## Texto para gravar'), roteiro.indexOf('## Notas para a equipe')));
  const missing = parseGlossary(read('../content/glossario-apresentacao-da-pesquisa.json')).terms.filter((item) => !spoken.includes(normalizeText(item.term)));
  assert.deepEqual(missing.map((item) => item.term), [], 'um termo que o vídeo não diz não ajuda ninguém');
});

test('o glossário do vídeo de exemplo é lido e as definições vêm da fala do vídeo', () => {
  const glossary = parseGlossary(read('../../../docs/api/videos/507f1f77bcf86cd799439011/glossary/pt-BR.json'));
  assert.deepEqual(glossary.terms.map((item) => item.term), ['Clonagem de voz', 'GPT', 'IAs Generativas', 'Processamento de linguagem natural']);
  assert.ok(glossary.terms.every((item) => item.source.startsWith('Fala do vídeo')));
});

test('o contrato das entrevistas aponta para o glossário que será copiado para a pasta do vídeo', () => {
  const contract = read('../content/contrato-apresentacao-da-pesquisa.json');
  assert.equal(contract.metadata.localizations['pt-BR'].glossaryUrl, 'videos/apresentacao-da-pesquisa/glossary/pt-BR.json');
});
