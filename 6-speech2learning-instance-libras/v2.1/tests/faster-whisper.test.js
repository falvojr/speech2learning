import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { assertPort, SPEECH_TO_TEXT } from '../src/core/ports.js';
import { DEFAULT_MODEL, FasterWhisperSpeechToText, whisperLanguage } from '../tools/speech-to-text/faster-whisper.mjs';

// Um motor de mentira: em vez de rodar o Python, ele escreve o JSON que o script escreveria.
function fakeRun(result, { code = 0, stderr = '' } = {}) {
  const calls = [];
  const run = async (command, args) => {
    calls.push({ command, args });
    if (code === 0 && result !== undefined) writeFileSync(args[args.indexOf('--output') + 1], typeof result === 'string' ? result : JSON.stringify(result));
    return { code, stderr };
  };
  return { run, calls };
}

const ok = { language: 'pt', duration: 12.5, engine: { name: 'faster-whisper', version: '1.2.1', model: 'large-v3-turbo' }, segments: [{ start: 0.5, end: 3, text: ' Olá, pessoal. ' }, { start: 3, end: 6.25, text: 'Tudo bem?' }] };

test('o adaptador cumpre a interface de reconhecimento de fala do núcleo', () => {
  assert.doesNotThrow(() => assertPort('SpeechToText', new FasterWhisperSpeechToText({ python: 'python' }), SPEECH_TO_TEXT));
});

test('whisperLanguage troca a etiqueta pelo código de duas letras do Whisper', () => {
  assert.equal(whisperLanguage('pt-BR'), 'pt');
  assert.equal(whisperLanguage('EN-us'), 'en');
  assert.equal(whisperLanguage('es'), 'es');
});

test('transcribe chama o script com o áudio, o idioma e o modelo, e devolve os trechos limpos', async () => {
  const { run, calls } = fakeRun(ok);
  const speechToText = new FasterWhisperSpeechToText({ python: 'meu-python', script: 'meu-script.py', run });
  const result = await speechToText.transcribe({ audio: 'aula.mp4', language: 'pt-BR' });

  assert.equal(calls.length, 1);
  assert.equal(calls[0].command, 'meu-python');
  assert.deepEqual(calls[0].args.slice(0, 7), ['meu-script.py', '--audio', 'aula.mp4', '--language', 'pt', '--model', DEFAULT_MODEL]);
  assert.equal(calls[0].args[7], '--output');
  assert.deepEqual(result.segments, [{ start: 0.5, end: 3, text: 'Olá, pessoal.' }, { start: 3, end: 6.25, text: 'Tudo bem?' }]);
  assert.equal(result.dropped, 0);
  assert.equal(result.duration, 12.5);
  assert.equal(result.engine.version, '1.2.1');
});

test('transcribe aceita outro modelo', async () => {
  const { run, calls } = fakeRun(ok);
  await new FasterWhisperSpeechToText({ model: 'large-v3', run }).transcribe({ audio: 'a.wav', language: 'pt' });
  assert.equal(calls[0].args[calls[0].args.indexOf('--model') + 1], 'large-v3');
});

test('transcribe descarta trechos sem texto ou sem duração e conta quantos foram', async () => {
  const { run } = fakeRun({ ...ok, segments: [{ start: 0, end: 2, text: 'Vale.' }, { start: 2, end: 2, text: 'Sem duração.' }, { start: 3, end: 4, text: '   ' }, { start: 5, end: 4, text: 'Invertido.' }, { start: 6, end: 7 }] });
  const result = await new FasterWhisperSpeechToText({ run }).transcribe({ audio: 'a.wav', language: 'pt' });
  assert.deepEqual(result.segments, [{ start: 0, end: 2, text: 'Vale.' }]);
  assert.equal(result.dropped, 4);
});

test('transcribe explica a falha do motor com a última linha do que ele escreveu', async () => {
  const { run } = fakeRun(undefined, { code: 3, stderr: 'linha qualquer\nfaster-whisper não está instalado.\n' });
  await assert.rejects(new FasterWhisperSpeechToText({ run }).transcribe({ audio: 'a.wav', language: 'pt' }), /código 3.*faster-whisper não está instalado\./);
});

test('transcribe avisa quando o Python não existe', async () => {
  const run = async () => { throw Object.assign(new Error('spawn python ENOENT'), { code: 'ENOENT' }); };
  await assert.rejects(new FasterWhisperSpeechToText({ python: 'python-que-nao-existe', run }).transcribe({ audio: 'a.wav', language: 'pt' }), /Não achei o Python \(python-que-nao-existe\)/);
});

test('transcribe recusa resultado ilegível e resultado sem nenhum trecho', async () => {
  await assert.rejects(new FasterWhisperSpeechToText({ run: fakeRun('isto não é json').run }).transcribe({ audio: 'a.wav', language: 'pt' }), /não deixou um resultado legível/);
  await assert.rejects(new FasterWhisperSpeechToText({ run: fakeRun({ ...ok, segments: [] }).run }).transcribe({ audio: 'a.wav', language: 'pt' }), /nenhum trecho com texto/);
});

test('transcribe apaga a pasta temporária, com sucesso ou com erro', async () => {
  const seen = [];
  const run = async (command, args) => {
    const output = args[args.indexOf('--output') + 1];
    seen.push(dirname(output));
    writeFileSync(output, JSON.stringify(ok));
    return { code: 0, stderr: '' };
  };
  await new FasterWhisperSpeechToText({ run }).transcribe({ audio: 'a.wav', language: 'pt' });
  await assert.rejects(new FasterWhisperSpeechToText({ run: fakeRun(undefined, { code: 1 }).run }).transcribe({ audio: 'a.wav', language: 'pt' }));
  assert.ok(seen.every((dir) => !existsSync(dir)));
});

test('as dependências do motor local têm todas a versão fixa, inclusive o av', () => {
  const lines = readFileSync(new URL('../tools/speech-to-text/requirements.txt', import.meta.url), 'utf8')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('#'));
  assert.ok(lines.every((line) => /^[A-Za-z0-9_.-]+==\d+(\.\d+)*$/.test(line)), `versão sem fixar: ${lines.join(', ')}`);
  const names = lines.map((line) => line.split('==')[0]);
  for (const name of ['faster-whisper', 'ctranslate2', 'av']) assert.ok(names.includes(name), `falta ${name}`);
});

// Confere o script de verdade, sem precisar do faster-whisper: o --help só lê os argumentos.
const python = ['python', 'python3'].find((name) => spawnSync(name, ['--version']).status === 0);
test('o script Python abre e descreve os argumentos', { skip: python ? false : 'Python não encontrado' }, () => {
  const script = fileURLToPath(new URL('../tools/speech-to-text/faster_whisper_cli.py', import.meta.url));
  const result = spawnSync(python, [script, '--help'], { encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
  for (const option of ['--audio', '--language', '--model', '--output']) assert.ok(result.stdout.includes(option), option);
});
