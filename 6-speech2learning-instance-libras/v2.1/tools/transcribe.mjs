// Prepara a transcrição automática (v0) de um vídeo da galeria e grava a legenda em WebVTT.
//
//   node tools/transcribe.mjs --input caminho/do/video.mp4 --id meu-video
//
// Opções: --language pt-BR, --model large-v3-turbo, --python <executável>, --force.
// A transcrição roda no computador, com o faster-whisper (veja tools/speech-to-text/requirements.txt).
// Nenhum áudio é enviado a serviços externos, e este comando só deve ser usado com conteúdo público da galeria.

import { existsSync, mkdirSync, renameSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { formatVtt } from '../src/adapters/vtt.js';
import { createTranscriptFromAudio } from '../src/core/use-cases/create-transcript-from-audio.js';
import { DEFAULT_MODEL, FasterWhisperSpeechToText } from './speech-to-text/faster-whisper.mjs';

const projectDir = resolve(fileURLToPath(new URL('..', import.meta.url)));
const defaultApiDir = resolve(projectDir, '../../docs/api');

const ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9_-]*$/;
const LANGUAGE_PATTERN = /^[a-z]{2,3}(-[A-Za-z0-9]{2,8})*$/;

/**
 * Transcreve um arquivo e grava docs/api/videos/<id>/subtitle/<idioma>.vtt.
 * Não sobrescreve uma legenda que já existe, porque ela pode ter a revisão de uma pessoa (v1).
 * @param {{ input: string, id: string, language?: string, speechToText: { transcribe: Function }, apiDir?: string, force?: boolean }} options
 * @returns {Promise<{ target: string, transcript: import('../src/core/entities.js').Transcript }>}
 */
export async function transcribeVideo({ input, id, language = 'pt-BR', speechToText, apiDir = defaultApiDir, force = false }) {
  if (!ID_PATTERN.test(id ?? '')) throw new Error('O identificador do vídeo (--id) deve ter só letras, números, hífen e sublinhado.');
  if (!LANGUAGE_PATTERN.test(language)) throw new Error(`Idioma inválido: ${language}. Use algo como pt-BR.`);
  if (!input || !existsSync(input) || !statSync(input).isFile()) throw new Error(`Não achei o arquivo de vídeo ou de áudio: ${input}`);

  const target = join(apiDir, 'videos', id, 'subtitle', `${language}.vtt`);
  if (existsSync(target) && !force) {
    throw new Error(`Já existe ${target}. Esse arquivo pode ter a revisão de uma pessoa (v1), então ele não é sobrescrito. Use --force para substituir.`);
  }

  const transcript = await createTranscriptFromAudio({ speechToText }, { audio: input, language });

  // Escreve num arquivo temporário e só renomeia no fim, para nunca deixar uma legenda pela metade.
  mkdirSync(dirname(target), { recursive: true });
  const partial = `${target}.parcial`;
  writeFileSync(partial, formatVtt(transcript.segments));
  renameSync(partial, target);
  return { target, transcript };
}

function nextSteps({ id, language, target }) {
  return [
    'Próximos passos:',
    `1. Revise o texto de ${target}: corrija nomes e termos e deixe os tempos como estão.`,
    `2. Se ainda não existir, crie docs/api/${id}.json no formato do mockV2.json, com "subtitleUrl": "videos/${id}/subtitle/${language}.vtt".`,
    '3. Depois da revisão, acrescente "transcriptVersion": "v1" ao idioma, no contrato.',
    `4. Acrescente "${id}.json" à lista de docs/api/catalog.json.`,
  ].join('\n');
}

async function main(args) {
  const { values } = parseArgs({
    args,
    options: {
      input: { type: 'string' },
      id: { type: 'string' },
      language: { type: 'string', default: 'pt-BR' },
      model: { type: 'string', default: DEFAULT_MODEL },
      python: { type: 'string' },
      force: { type: 'boolean', default: false },
      help: { type: 'boolean', default: false },
    },
  });

  if (values.help || !values.input || !values.id) {
    console.log('Uso: node tools/transcribe.mjs --input <video ou áudio> --id <identificador> [--language pt-BR] [--model large-v3-turbo] [--python <executável>] [--force]');
    process.exit(values.help ? 0 : 1);
  }

  // Guarda o que o motor devolveu para mostrar no resumo, já que o caso de uso só entrega a transcrição.
  const engine = new FasterWhisperSpeechToText({ model: values.model, ...(values.python ? { python: values.python } : {}) });
  let run;
  const speechToText = { transcribe: async (input) => (run = await engine.transcribe(input)) };

  try {
    const { target, transcript } = await transcribeVideo({ input: resolve(values.input), id: values.id, language: values.language, speechToText, force: values.force });
    const info = run.engine ? `${run.engine.name} ${run.engine.version}, modelo ${run.engine.model}` : 'faster-whisper';
    console.log(`\nTranscrição automática (v0) gravada em ${target}`);
    console.log(`${transcript.segments.length} trechos, ${Math.round(run.duration)} s de áudio (${info}).`);
    if (run.dropped > 0) console.log(`${run.dropped} trecho(s) sem texto ou sem duração foram descartados.`);
    console.log(`\n${nextSteps({ id: values.id, language: values.language, target })}`);
  } catch (error) {
    console.error(`\nErro: ${error.message}`);
    process.exit(1);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main(process.argv.slice(2));
