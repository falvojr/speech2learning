import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseVtt } from '../src/adapters/vtt.js';
import { createGlossary } from '../src/core/use-cases/apply-glossary.js';
import { chooseGlossaryFile, loadGlossary, summarizeChanges, transcribeVideo } from '../tools/transcribe.mjs';

function sandbox() {
  const base = mkdtempSync(join(tmpdir(), 'v21-transcribe-'));
  const input = join(base, 'aula.mp4');
  writeFileSync(input, 'não é um vídeo de verdade');
  return { base, input, apiDir: join(base, 'api') };
}

const engine = (segments = [{ start: 0.5, end: 3, text: 'Olá, pessoal.' }, { start: 3, end: 6.25, text: 'Tudo bem?' }]) => {
  const calls = [];
  return { calls, transcribe: async (input) => (calls.push(input), { segments }) };
};

test('transcribeVideo grava a legenda v0 em videos/<id>/subtitle/<idioma>.vtt', async () => {
  const { base, input, apiDir } = sandbox();
  try {
    const speechToText = engine();
    const { target, transcript } = await transcribeVideo({ input, id: 'aula-1', language: 'pt-BR', speechToText, apiDir });

    assert.equal(target, join(apiDir, 'videos', 'aula-1', 'subtitle', 'pt-BR.vtt'));
    assert.deepEqual(speechToText.calls, [{ audio: input, language: 'pt-BR' }]);
    assert.equal(transcript.version, 'v0');
    assert.deepEqual(parseVtt(readFileSync(target, 'utf8')), [{ start: 0.5, end: 3, text: 'Olá, pessoal.' }, { start: 3, end: 6.25, text: 'Tudo bem?' }]);
    assert.deepEqual(readdirSync(join(apiDir, 'videos', 'aula-1', 'subtitle')), ['pt-BR.vtt'], 'não sobra arquivo temporário');
  } finally {
    rmSync(base, { recursive: true, force: true });
  }
});

test('transcribeVideo aplica o glossário antes de gravar a legenda e devolve as correções', async () => {
  const { base, input, apiDir } = sandbox();
  try {
    const speechToText = engine([{ start: 0, end: 3, text: 'Oi, eu sou o V. Newton.' }, { start: 3, end: 6, text: 'Tudo bem?' }]);
    const glossary = createGlossary({ corrigir: { Venilton: ['V. Newton'] } });
    const { target, transcript, changes } = await transcribeVideo({ input, id: 'aula-1', speechToText, glossary, apiDir });

    assert.equal(transcript.version, 'v0', 'continua sendo a transcrição automática');
    assert.deepEqual(changes, [{ index: 0, wrong: 'V. Newton', correct: 'Venilton' }]);
    assert.deepEqual(parseVtt(readFileSync(target, 'utf8')).map((cue) => cue.text), ['Oi, eu sou o Venilton.', 'Tudo bem?']);
  } finally {
    rmSync(base, { recursive: true, force: true });
  }
});

test('loadGlossary lê o arquivo, mesmo com BOM, e explica o que está errado', () => {
  const { base } = sandbox();
  try {
    const good = join(base, 'glossario.json');
    writeFileSync(good, '﻿{ "corrigir": { "Venilton": ["V. Newton"] } }');
    assert.equal(loadGlossary(good).length, 1);

    const broken = join(base, 'quebrado.json');
    writeFileSync(broken, '{ isto não é json');
    assert.throws(() => loadGlossary(broken), /Não consegui ler o glossário/);
    assert.throws(() => loadGlossary(join(base, 'nao-existe.json')), /Não consegui ler o glossário/);

    const wrongShape = join(base, 'formato.json');
    writeFileSync(wrongShape, '{ "corrigir": { "A": "B" } }');
    assert.throws(() => loadGlossary(wrongShape), { code: 'GLOSSARIO_INVALIDO' });
  } finally {
    rmSync(base, { recursive: true, force: true });
  }
});

test('chooseGlossaryFile usa o pedido, depois o do projeto, e respeita --no-glossary', () => {
  const { base } = sandbox();
  try {
    const project = join(base, 'projeto.json');
    writeFileSync(project, '{}');
    assert.equal(chooseGlossaryFile({}, project), project);
    assert.equal(chooseGlossaryFile({ glossary: 'outro.json' }, project), join(process.cwd(), 'outro.json'));
    assert.equal(chooseGlossaryFile({ 'no-glossary': true, glossary: 'outro.json' }, project), null);
    assert.equal(chooseGlossaryFile({}, join(base, 'nao-existe.json')), null);
  } finally {
    rmSync(base, { recursive: true, force: true });
  }
});

test('summarizeChanges junta as correções repetidas', () => {
  const changes = [{ wrong: 'V. Newton', correct: 'Venilton' }, { wrong: 'V. Newton', correct: 'Venilton' }, { wrong: 'Vê Libras', correct: 'VLibras' }, { wrong: 'V. Newton', correct: 'Venilton' }];
  assert.deepEqual(summarizeChanges(changes), ['V. Newton → Venilton (3)', 'Vê Libras → VLibras']);
  assert.deepEqual(summarizeChanges([]), []);
});

test('transcribeVideo não sobrescreve uma legenda existente sem --force', async () => {
  const { base, input, apiDir } = sandbox();
  try {
    const target = join(apiDir, 'videos', 'aula-1', 'subtitle', 'pt-BR.vtt');
    mkdirSync(join(target, '..'), { recursive: true });
    writeFileSync(target, 'WEBVTT\n\n00:00:00.000 --> 00:00:01.000\nRevisada por uma pessoa.\n');

    const speechToText = engine();
    await assert.rejects(transcribeVideo({ input, id: 'aula-1', speechToText, apiDir }), /Já existe .*revisão de uma pessoa/);
    assert.equal(speechToText.calls.length, 0, 'o motor nem chega a rodar');
    assert.ok(readFileSync(target, 'utf8').includes('Revisada por uma pessoa.'));

    await transcribeVideo({ input, id: 'aula-1', speechToText, apiDir, force: true });
    assert.ok(readFileSync(target, 'utf8').includes('Olá, pessoal.'));
  } finally {
    rmSync(base, { recursive: true, force: true });
  }
});

test('transcribeVideo recusa identificador e idioma que sairiam da pasta, e arquivo que não existe', async () => {
  const { base, input, apiDir } = sandbox();
  try {
    const speechToText = engine();
    for (const id of ['', '../fora', 'a/b', '-comeca-com-hifen', undefined]) {
      await assert.rejects(transcribeVideo({ input, id, speechToText, apiDir }), /identificador/);
    }
    await assert.rejects(transcribeVideo({ input, id: 'ok', language: '../en', speechToText, apiDir }), /Idioma inválido/);
    await assert.rejects(transcribeVideo({ input: join(base, 'nao-existe.mp4'), id: 'ok', speechToText, apiDir }), /Não achei o arquivo/);
    assert.equal(speechToText.calls.length, 0);
    assert.equal(existsSync(apiDir), false, 'nada é criado quando a entrada é inválida');
  } finally {
    rmSync(base, { recursive: true, force: true });
  }
});

test('transcribeVideo não deixa legenda quando o motor falha', async () => {
  const { base, input, apiDir } = sandbox();
  try {
    const speechToText = { transcribe: async () => { throw new Error('motor quebrou'); } };
    await assert.rejects(transcribeVideo({ input, id: 'aula-1', speechToText, apiDir }), /motor quebrou/);
    assert.equal(existsSync(apiDir), false);
  } finally {
    rmSync(base, { recursive: true, force: true });
  }
});
