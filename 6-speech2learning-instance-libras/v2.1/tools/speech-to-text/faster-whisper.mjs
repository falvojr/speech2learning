// Gateway de reconhecimento de fala (a interface SPEECH_TO_TEXT do núcleo) feito com o faster-whisper, rodando no próprio computador.
// Ele só é usado na preparação do conteúdo (uma vez por vídeo): o player publicado nunca chama nada daqui.
// Nenhum áudio sai da máquina, e não há chave de API nem custo por minuto.

import { spawn } from 'node:child_process';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

/** O modelo padrão. Pode ser trocado por outro do faster-whisper, como large-v3 (mais preciso e mais lento). */
export const DEFAULT_MODEL = 'large-v3-turbo';

const DEFAULT_SCRIPT = resolve(fileURLToPath(new URL('./faster_whisper_cli.py', import.meta.url)));
const defaultPython = () => (process.platform === 'win32' ? 'python' : 'python3');
const lastLine = (text) => String(text).trim().split(/\r?\n/).filter(Boolean).at(-1) ?? '';

/** Código de idioma do Whisper (ISO 639-1) a partir de uma etiqueta como pt-BR. */
export const whisperLanguage = (tag) => String(tag ?? '').toLowerCase().split('-')[0];

/**
 * Roda um programa e junta o que ele escreve no stderr, que também aparece na tela para mostrar o progresso.
 * @param {string} command
 * @param {string[]} args
 * @returns {Promise<{ code: number | null, stderr: string }>}
 */
export function runProcess(command, args) {
  return new Promise((resolvePromise, reject) => {
    const child = spawn(command, args, { stdio: ['ignore', 'ignore', 'pipe'], windowsHide: true, env: { ...process.env, PYTHONIOENCODING: 'utf-8' } });
    let stderr = '';
    child.stderr.on('data', (chunk) => {
      stderr += chunk;
      process.stderr.write(chunk);
    });
    child.on('error', reject);
    child.on('close', (code) => resolvePromise({ code, stderr }));
  });
}

export class FasterWhisperSpeechToText {
  #python;
  #script;
  #model;
  #run;

  /**
   * @param {{ python?: string, script?: string, model?: string, run?: typeof runProcess }} [options]
   */
  constructor({ python = defaultPython(), script = DEFAULT_SCRIPT, model = DEFAULT_MODEL, run = runProcess } = {}) {
    this.#python = python;
    this.#script = script;
    this.#model = model;
    this.#run = run;
  }

  /**
   * Transcreve um arquivo de áudio ou de vídeo.
   * Trechos sem texto ou sem duração (o Whisper às vezes devolve) são descartados, e a quantidade vai em `dropped`.
   * @param {{ audio: string, language: string }} input audio é o caminho do arquivo
   * @returns {Promise<{ segments: Array<{ start: number, end: number, text: string }>, dropped: number, duration: number, engine: object }>}
   */
  async transcribe({ audio, language }) {
    const workDir = await mkdtemp(join(tmpdir(), 'v21-whisper-'));
    const output = join(workDir, 'resultado.json');
    try {
      const args = [this.#script, '--audio', audio, '--language', whisperLanguage(language), '--model', this.#model, '--output', output];
      const { code, stderr } = await this.#run(this.#python, args).catch((error) => {
        if (error?.code === 'ENOENT') throw new Error(`Não achei o Python (${this.#python}). Instale o Python 3.10 ou mais novo, ou informe o caminho com --python.`);
        throw error;
      });
      if (code !== 0) throw new Error(`O faster-whisper falhou (código ${code}): ${lastLine(stderr) || 'sem mensagem'}`);

      let result;
      try {
        result = JSON.parse(await readFile(output, 'utf8'));
      } catch {
        throw new Error('O faster-whisper terminou, mas não deixou um resultado legível.');
      }

      const all = Array.isArray(result.segments) ? result.segments : [];
      const segments = all
        .filter((s) => Number.isFinite(s.start) && Number.isFinite(s.end) && s.end > s.start && String(s.text ?? '').trim())
        .map((s) => ({ start: s.start, end: s.end, text: String(s.text).trim() }));
      if (segments.length === 0) throw new Error('O faster-whisper não devolveu nenhum trecho com texto. O arquivo tem fala?');
      return { segments, dropped: all.length - segments.length, duration: result.duration, engine: result.engine };
    } finally {
      await rm(workDir, { recursive: true, force: true });
    }
  }
}
