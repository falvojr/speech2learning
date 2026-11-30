// Confere o conteúdo da galeria (catálogo, contratos, legendas e vídeo) antes de ele ir para o ar.
//
//   node tools/check-content.mjs                          o que o player precisa para abrir os vídeos do catálogo
//   node tools/check-content.mjs --entrevista             o mesmo, mais o que as entrevistas exigem
//   node tools/check-content.mjs --legenda <arquivo.vtt>  só a frase de referência, logo depois de transcrever
//
// Opções: --api <pasta>, --roteiro <arquivo.md>, --frase "<texto>", --idioma pt-BR.
// A leitura usa o mesmo repositório do player (StaticFilesRepository), com os arquivos lidos do disco.
// Por isso, o que passa aqui o player consegue abrir.
// Nada vai para a rede, e o conferidor não altera nenhum arquivo.

import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { parseArgs } from 'node:util';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseGlossary } from '../src/adapters/glossary.js';
import { isTitleCasePtBr, titleCasePtBr } from '../src/adapters/presenters.js';
import { StaticFilesRepository } from '../src/adapters/static-files-repository.js';
import { parseVtt } from '../src/adapters/vtt.js';
import { createTranscript, normalizeText } from '../src/core/entities.js';

const projectDir = resolve(fileURLToPath(new URL('..', import.meta.url)));
const defaultApiDir = resolve(projectDir, '../../docs/api');
const defaultRoteiro = resolve(projectDir, 'content/roteiro-video-apresentacao.md');

/** Endereço público dos arquivos de docs/. Os contratos mais antigos usam endereços absolutos assim. */
export const PAGES_BASE = 'https://falvojr.github.io/speech2learning/';

const HEAVY_VIDEO_BYTES = 30 * 1024 * 1024;

// A frase de referência conta como achada quando as palavras dela cobrem ao menos 80% da frase.
// Como um trecho próprio, 85% das palavras do trecho precisam ser da frase.
// Um conjunto de trechos só vale como divisão se achar ao menos 2 palavras a mais que o melhor trecho sozinho, para uma palavra comum do vizinho não causar alarme falso.
const MIN_COVERAGE = 0.8;
const MIN_PRECISION = 0.85;
const MIN_GAIN = 2;
const MAX_SPLIT = 4;

// ---------------------------------------------------------------------------
// Frase de referência

const words = (text) =>
  String(text)
    .normalize('NFD')
    .replace(/\p{M}+/gu, '')
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);

/** Tamanho da maior subsequência de palavras em comum, na mesma ordem. */
function commonWords(a, b) {
  let previous = new Array(b.length + 1).fill(0);
  for (let i = 1; i <= a.length; i += 1) {
    const current = [0];
    for (let j = 1; j <= b.length; j += 1) current[j] = a[i - 1] === b[j - 1] ? previous[j - 1] + 1 : Math.max(previous[j], current[j - 1]);
    previous = current;
  }
  return previous[b.length];
}

/**
 * Procura a frase de referência da Fase 3 na transcrição e diz se ela virou um trecho só.
 * A comparação ignora maiúsculas, acentos e pontuação, e aceita pequenas diferenças de texto, como as de uma transcrição automática.
 * Resultados: ok (um trecho só), dividida (espalhada em 2 ou mais), misturada (no mesmo trecho de outro texto) e ausente (não achei).
 * @param {ReadonlyArray<{ index: number, start: number, end: number, text: string }>} segments
 * @param {string} sentence
 * @returns {{ status: 'ok' | 'dividida' | 'misturada' | 'ausente', indexes: number[], start: number, end: number, coverage: number, precision: number }}
 */
export function locateReferenceSentence(segments, sentence) {
  const target = words(sentence);
  if (target.length === 0) throw new Error('A frase de referência está vazia.');
  if (segments.length === 0) return { status: 'ausente', indexes: [], start: 0, end: 0, coverage: 0, precision: 0 };

  const candidate = (start, size) => {
    const slice = segments.slice(start, start + size);
    const text = words(slice.map((segment) => segment.text).join(' '));
    const common = commonWords(target, text);
    return { indexes: slice.map((segment) => segment.index), start: slice[0].start, end: slice[slice.length - 1].end, common, coverage: common / target.length, precision: text.length ? common / text.length : 0 };
  };
  // Em empate, vale o conjunto menor e, depois, o mais cedo, para um vizinho que não ajuda em nada ficar de fora.
  const better = (a, b) => !b || a.common > b.common || (a.common === b.common && a.indexes.length < b.indexes.length);

  let single = null;
  let multiple = null;
  for (let start = 0; start < segments.length; start += 1) {
    const one = candidate(start, 1);
    if (better(one, single)) single = one;
    for (let size = 2; size <= MAX_SPLIT && start + size <= segments.length; size += 1) {
      const many = candidate(start, size);
      if (better(many, multiple)) multiple = many;
    }
  }

  const { indexes, start, end, coverage, precision } = multiple && multiple.common >= single.common + MIN_GAIN ? multiple : single;
  let status = 'ok';
  if (coverage < MIN_COVERAGE) status = 'ausente';
  else if (indexes.length > 1) status = 'dividida';
  else if (precision < MIN_PRECISION) status = 'misturada';
  return { status, indexes, start, end, coverage, precision };
}

/**
 * Lê do roteiro a frase de referência, que é a única linha em negrito do "Texto para gravar".
 * @param {string} file
 */
export function readReferenceSentence(file) {
  const lines = readFileSync(file, 'utf8').split(/\r?\n/);
  const from = lines.findIndex((line) => /^##\s+Texto para gravar/.test(line));
  if (from === -1) throw new Error(`O roteiro ${file} não tem a seção "Texto para gravar".`);
  const to = lines.findIndex((line, index) => index > from && /^##\s/.test(line));
  const bold = lines
    .slice(from + 1, to === -1 ? undefined : to)
    .map((line) => line.trim().match(/^\*\*(.+)\*\*$/)?.[1])
    .filter(Boolean);
  if (bold.length !== 1) throw new Error(`O texto para gravar deve ter uma só linha em negrito, que é a frase de referência, e tem ${bold.length}.`);
  return bold[0];
}

const formatTime = (seconds) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
const percent = (fraction) => `${Math.round(fraction * 100)}%`;
const formatMegabytes = (bytes) => `${(bytes / 1024 / 1024).toFixed(1).replace('.', ',')} MB`;

/** A explicação de um problema com a frase de referência, ou null se ela está num trecho só. */
function referenceProblem({ status, indexes, start, coverage, precision }) {
  const at = formatTime(start);
  if (status === 'dividida') return `a frase de referência ficou dividida em ${indexes.length} trechos, a partir de ${at}. Para as entrevistas ela precisa ser um trecho só, e o roteiro pede meio segundo de pausa antes e depois dela.`;
  if (status === 'misturada') return `o trecho de ${at} tem a frase de referência junto com outro texto (só ${percent(precision)} das palavras do trecho são da frase). Para as entrevistas ela precisa ser um trecho só.`;
  if (status === 'ausente') return `não achei a frase de referência na transcrição (a melhor correspondência, em ${at}, tem ${percent(coverage)} das palavras). Confira se ela foi dita como está no roteiro.`;
  return null;
}

/**
 * Confere só a frase de referência em um arquivo de legenda, sem catálogo nem contrato.
 * Serve para olhar logo depois de transcrever, quando ainda dá tempo de regravar.
 * @param {{ file: string, referenceSentence: string }} options
 */
export function checkSubtitleFile({ file, referenceSentence }) {
  let transcript;
  try {
    transcript = createTranscript({ language: 'pt-BR', segments: parseVtt(readFileSync(file, 'utf8')) });
  } catch (error) {
    return { errors: [`Não consegui ler a legenda ${file}: ${error.message}`], reference: null, segments: 0 };
  }
  const reference = locateReferenceSentence(transcript.segments, referenceSentence);
  const problem = referenceProblem(reference);
  return { errors: problem ? [problem] : [], reference, segments: transcript.segments.length };
}

// ---------------------------------------------------------------------------
// Catálogo, contratos, legendas e vídeo

const displayPath = (docsDir, file) => `docs/${relative(docsDir, file).split(sep).join('/')}`;

/** O arquivo do disco que corresponde a um endereço, ou null se o endereço não é de um arquivo deste repositório. */
function localFile(url, { docsDir, pagesBase }) {
  if (url.protocol === 'file:') return fileURLToPath(url);
  const base = new URL(pagesBase);
  if (url.origin !== base.origin || !url.pathname.startsWith(base.pathname)) return null;
  try {
    const file = resolve(docsDir, decodeURIComponent(url.pathname.slice(base.pathname.length)));
    return file.startsWith(docsDir + sep) ? file : null;
  } catch {
    return null;
  }
}

/**
 * Lê o glossário de um idioma do vídeo e confere o que o player não confere, porque ele abre o vídeo mesmo com o glossário quebrado.
 * Erros: o arquivo não está no repositório ou não tem o formato certo. Avisos: termo sem fonte, e termo que a transcrição não menciona.
 * @returns {import('../src/core/entities.js').Glossary | null} null se o glossário não pôde ser lido
 */
function checkGlossary({ url, label, transcript, where, errors, warnings }) {
  const file = localFile(new URL(url), where);
  if (!file || !existsSync(file) || !statSync(file).isFile()) {
    errors.push(`${label}: o glossaryUrl aponta para um arquivo que não está no repositório.`);
    return null;
  }
  let glossary;
  try {
    glossary = parseGlossary(JSON.parse(readFileSync(file, 'utf8').replace(/^﻿/, '')));
  } catch (error) {
    errors.push(`${label}: o glossário ${displayPath(where.docsDir, file)} não pôde ser lido: ${error.message}`);
    return null;
  }
  const spoken = transcript ? normalizeText(transcript.segments.map((segment) => segment.text).join(' ')) : null;
  for (const { term, source } of glossary.terms) {
    if (!source) warnings.push(`${label}: o termo "${term}" do glossário está sem fonte, e quem for validar a definição não tem como conferir de onde ela vem.`);
    if (spoken !== null && !spoken.includes(normalizeText(term))) warnings.push(`${label}: o termo "${term}" do glossário não aparece na transcrição. Confira se o vídeo o diz.`);
  }
  return glossary;
}

/** Um fetch que lê do disco, para o repositório do player enxergar os arquivos como se estivessem no GitHub Pages. */
function createDiskFetch({ docsDir, pagesBase, problems }) {
  return async (input) => {
    const url = new URL(input);
    const file = localFile(url, { docsDir, pagesBase });
    if (!file) {
      problems.add(`O endereço ${url.href} fica fora do repositório, e o conferidor só lê os arquivos daqui.`);
      return new Response(null, { status: 404 });
    }
    if (!existsSync(file) || !statSync(file).isFile()) {
      problems.add(`Não achei o arquivo ${displayPath(docsDir, file)}.`);
      return new Response(null, { status: 404 });
    }
    const content = readFileSync(file);
    if (file.endsWith('.json')) {
      try {
        JSON.parse(content.toString('utf8').replace(/^﻿/, ''));
      } catch (error) {
        problems.add(`O arquivo ${displayPath(docsDir, file)} não é um JSON válido: ${error.message}`);
      }
    }
    return new Response(content, { status: 200 });
  };
}

/**
 * Confere o catálogo e tudo o que ele lista.
 * No modo entrevista exige também um vídeo só, a transcrição revisada (v1 ou mais) e a frase de referência em um trecho próprio.
 * @param {{ apiDir?: string, pagesBase?: string, interview?: boolean, referenceSentence?: string | null, language?: string }} [options]
 */
export async function checkContent({ apiDir = defaultApiDir, pagesBase = PAGES_BASE, interview = false, referenceSentence = null, language = 'pt-BR' } = {}) {
  const root = resolve(apiDir);
  const docsDir = dirname(root);
  const errors = [];
  const warnings = [];
  const videos = [];
  const problems = new Set();
  const where = { docsDir, pagesBase };
  const repository = new StaticFilesRepository({ catalogUrl: pathToFileURL(join(root, 'catalog.json')), fetchFn: createDiskFetch({ ...where, problems }) });

  // O motivo mais específico que o leitor de arquivos guardou, ou a mensagem do próprio erro.
  const reason = (error) => {
    const specific = [...problems];
    problems.clear();
    return specific.length ? specific.join(' ') : error.message;
  };
  const finish = () => ({ ok: errors.length === 0, errors, warnings, videos });

  let items;
  try {
    items = await repository.list();
  } catch (error) {
    errors.push(reason(error));
    return finish();
  }
  if (items.length === 0) errors.push('O catálogo não lista nenhum vídeo.');
  if (interview && items.length > 1) errors.push(`Para as entrevistas, o catálogo deve ter um vídeo só, e tem ${items.length}: ${items.map((item) => item.id).join(', ')}.`);

  const seen = new Set();
  for (const item of items) {
    if (seen.has(item.id)) errors.push(`O identificador ${item.id} aparece em mais de um contrato.`);
    seen.add(item.id);

    const entry = { id: item.id, file: null, bytes: null, languages: [], reference: null };
    videos.push(entry);

    const videoFile = localFile(new URL(item.videoUrl), where);
    if (!videoFile) errors.push(`${item.id}: o endereço do vídeo, ${item.videoUrl}, fica fora do repositório.`);
    else if (!existsSync(videoFile) || !statSync(videoFile).isFile()) errors.push(`${item.id}: não achei o vídeo ${displayPath(docsDir, videoFile)}.`);
    else {
      entry.file = displayPath(docsDir, videoFile);
      entry.bytes = statSync(videoFile).size;
      if (entry.bytes > HEAVY_VIDEO_BYTES) warnings.push(`${item.id}: o vídeo tem ${formatMegabytes(entry.bytes)}, e o roteiro prevê cerca de 15 MB. Vídeos pesados demoram a abrir no GitHub Pages.`);
    }

    const transcripts = {};
    const glossaries = {};
    for (const [tag, data] of Object.entries(item.localizations)) {
      const label = `${item.id} (${tag})`;
      if (!String(data.name ?? '').trim()) errors.push(`${label}: falta o título (name).`);
      else if (/^pt\b/i.test(tag) && !isTitleCasePtBr(data.name)) errors.push(`${label}: o título "${data.name}" não está em Title Case do português do Brasil. Use "${titleCasePtBr(data.name)}".`);
      if (!String(data.description ?? '').trim()) warnings.push(`${label}: falta a descrição (description).`);
      if (data.transcriptUrl) {
        const file = localFile(new URL(data.transcriptUrl), where);
        if (!file || !existsSync(file)) warnings.push(`${label}: o transcriptUrl aponta para um arquivo que não está no repositório.`);
      }

      let transcript = null;
      try {
        transcript = (await repository.getById(item.id, tag)).transcript;
        problems.clear();
      } catch (error) {
        errors.push(`${label}: ${reason(error)}`);
      }
      transcripts[tag] = transcript;

      if (transcript) {
        const overlap = transcript.segments.find((segment, index) => index > 0 && segment.start < transcript.segments[index - 1].end - 0.001);
        if (overlap) warnings.push(`${label}: o trecho de ${formatTime(overlap.start)} começa antes de o anterior terminar, e o destaque do trecho atual pode errar.`);
      }
      const glossary = data.glossaryUrl ? checkGlossary({ url: data.glossaryUrl, label, transcript, where, errors, warnings }) : null;
      glossaries[tag] = glossary;
      entry.languages.push({
        tag,
        title: data.name ?? '',
        version: transcript?.version ?? null,
        segments: transcript?.segments.length ?? 0,
        duration: transcript?.segments.at(-1).end ?? 0,
        glossaryTerms: glossary?.terms.length ?? null,
        glossaryValidated: glossary?.validated ?? null,
      });
    }

    if (interview) {
      const label = `${item.id} (${language})`;
      const transcript = transcripts[language];
      if (!item.localizations[language]) errors.push(`${item.id}: o vídeo não tem o idioma ${language}, que é o das entrevistas.`);
      else {
        // O glossário não é obrigatório para o player abrir o vídeo, mas faz parte da versão avaliada, e só vale com as definições validadas por uma pessoa.
        if (!item.localizations[language].glossaryUrl) errors.push(`${label}: falta o glossário (glossaryUrl no contrato). As entrevistas pedem o glossário do vídeo.`);
        else if (glossaries[language] && !glossaries[language].validated) errors.push(`${label}: o glossário ainda é um rascunho ("validado": false). As entrevistas pedem as definições validadas por uma pessoa.`);
      }
      if (item.localizations[language] && transcript) {
        if (Number(transcript.version.slice(1)) < 1) errors.push(`${label}: a transcrição ainda é a automática (${transcript.version}), e as entrevistas pedem a revisada (v1 ou mais).`);
        if (!referenceSentence) errors.push('Não há frase de referência para conferir.');
        else {
          entry.reference = locateReferenceSentence(transcript.segments, referenceSentence);
          const problem = referenceProblem(entry.reference);
          if (problem) errors.push(`${label}: ${problem}`);
        }
      }
    }
  }
  return finish();
}

/**
 * O relatório em texto, uma linha por item.
 * @param {Awaited<ReturnType<typeof checkContent>>} result
 * @param {{ interview?: boolean }} [options]
 */
export function formatReport({ videos, errors, warnings }, { interview = false } = {}) {
  const lines = [`Conteúdo da galeria${interview ? ' (modo entrevista)' : ''}`, ''];
  for (const video of videos) {
    lines.push(`Vídeo ${video.id}`);
    if (video.file) lines.push(`  Arquivo: ${video.file}, ${formatMegabytes(video.bytes)}`);
    for (const language of video.languages) {
      const version = language.version ? `transcrição ${language.version}, ${language.segments} trechos, ${formatTime(language.duration)}` : 'transcrição que não pôde ser lida';
      const glossary = language.glossaryTerms == null ? '' : `, glossário de ${language.glossaryTerms} termos (${language.glossaryValidated ? 'validado' : 'rascunho'})`;
      lines.push(`  ${language.tag}: "${language.title}", ${version}${glossary}`);
    }
    if (video.reference?.status === 'ok') lines.push(`  Frase de referência: um trecho só, em ${formatTime(video.reference.start)}, com ${percent(video.reference.coverage)} das palavras da frase.`);
    lines.push('');
  }
  if (warnings.length) lines.push('Avisos:', ...warnings.map((warning) => `- ${warning}`), '');
  if (errors.length) lines.push(`${errors.length} problema(s) a corrigir:`, ...errors.map((error) => `- ${error}`));
  else {
    lines.push('Tudo certo.');
    if (interview) lines.push('Isto confere os arquivos e a divisão em trechos. A revisão do texto e o áudio do vídeo continuam sendo conferidos por uma pessoa.');
  }
  return lines;
}

// ---------------------------------------------------------------------------
// Linha de comando

const USAGE = 'Uso: node tools/check-content.mjs [--entrevista] [--legenda <arquivo.vtt>] [--api <pasta>] [--roteiro <arquivo.md>] [--frase "<texto>"] [--idioma pt-BR]';

async function main(args) {
  const { values } = parseArgs({
    args,
    options: {
      entrevista: { type: 'boolean', default: false },
      legenda: { type: 'string' },
      api: { type: 'string' },
      roteiro: { type: 'string' },
      frase: { type: 'string' },
      idioma: { type: 'string', default: 'pt-BR' },
      help: { type: 'boolean', default: false },
    },
  });
  if (values.help) {
    console.log(USAGE);
    return;
  }

  try {
    const needsSentence = values.entrevista || values.legenda;
    const referenceSentence = needsSentence ? (values.frase ?? readReferenceSentence(resolve(values.roteiro ?? defaultRoteiro))) : null;

    if (values.legenda) {
      const { errors, reference, segments } = checkSubtitleFile({ file: resolve(values.legenda), referenceSentence });
      console.log(`Frase de referência na legenda ${values.legenda} (${segments} trechos)`);
      if (reference?.status === 'ok') console.log(`Um trecho só, em ${formatTime(reference.start)}, com ${percent(reference.coverage)} das palavras da frase.`);
      for (const error of errors) console.log(`Problema: ${error}`);
      process.exitCode = errors.length ? 1 : 0;
      return;
    }

    const result = await checkContent({ ...(values.api ? { apiDir: resolve(values.api) } : {}), interview: values.entrevista, referenceSentence, language: values.idioma });
    console.log(formatReport(result, { interview: values.entrevista }).join('\n'));
    process.exitCode = result.ok ? 0 : 1;
  } catch (error) {
    console.error(`\nErro: ${error.message}`);
    process.exitCode = 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main(process.argv.slice(2));
