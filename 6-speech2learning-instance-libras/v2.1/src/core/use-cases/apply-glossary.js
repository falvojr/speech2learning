import { createTranscript, DomainError } from '../entities.js';

const WORD_CHAR = '[\\p{L}\\p{N}_]';
const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// As duas seções do glossário. Na segunda ficam os erros que, no começo de uma frase, podem ser uma palavra comum.
const SECTIONS = [
  ['corrigir', false],
  ['corrigir_no_meio_da_frase', true],
];

const invalid = (message) => new DomainError(message, 'GLOSSARIO_INVALIDO');

/**
 * Monta as regras de correção a partir de um glossário, no formato { "forma certa": ["erro", ...] } dentro das seções "corrigir" e "corrigir_no_meio_da_frase".
 * Chaves que começam com _ (como _sobre) são comentários e são ignoradas.
 * Cada erro vale como palavra inteira e com maiúsculas e minúsculas exatas.
 * As formas mais longas vêm primeiro, para "Vê Libras" ser trocado antes de qualquer regra mais curta que o contenha.
 * @param {Record<string, unknown>} data
 * @returns {Array<{ wrong: string, correct: string, midSentenceOnly: boolean, pattern: RegExp }>}
 */
export function createGlossary(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw invalid('O glossário precisa ser um objeto JSON.');

  const rules = [];
  for (const [section, midSentenceOnly] of SECTIONS) {
    const entries = data[section] ?? {};
    if (typeof entries !== 'object' || Array.isArray(entries)) throw invalid(`A seção "${section}" precisa ser um objeto no formato { "forma certa": ["erro", ...] }.`);

    for (const [correct, wrongs] of Object.entries(entries)) {
      const validList = Array.isArray(wrongs) && wrongs.every((wrong) => typeof wrong === 'string' && wrong.trim());
      if (!correct.trim() || !validList) throw invalid(`Entrada inválida em "${section}": "${correct}". Use uma lista de erros, todos com texto.`);
      for (const wrong of wrongs) {
        if (wrong === correct) continue;
        rules.push({ wrong, correct, midSentenceOnly, pattern: new RegExp(`(?<!${WORD_CHAR})${escapeRegExp(wrong)}(?!${WORD_CHAR})`, 'gu') });
      }
    }
  }
  return rules.sort((a, b) => b.wrong.length - a.wrong.length);
}

function correctText(text, rules, previous, onChange) {
  let result = text;
  for (const rule of rules) {
    result = result.replace(rule.pattern, (match, offset) => {
      if (rule.midSentenceOnly) {
        const before = `${previous} ${result.slice(0, offset)}`.trimEnd();
        if (!before || /[.!?]$/.test(before)) return match;
      }
      onChange(match, rule.correct);
      return rule.correct;
    });
  }
  return result;
}

/**
 * Troca nos trechos da transcrição os erros conhecidos pela forma certa.
 * Os tempos e a versão ficam como estão: a transcrição continua automática (v0), só que com os nomes certos, e a revisão de uma pessoa continua sendo necessária.
 * @param {import('../entities.js').Transcript} transcript
 * @param {ReturnType<typeof createGlossary>} glossary
 * @returns {{ transcript: import('../entities.js').Transcript, changes: Array<{ index: number, wrong: string, correct: string }> }}
 */
export function applyGlossary(transcript, glossary) {
  const changes = [];
  let previous = '';
  const segments = transcript.segments.map((segment) => {
    const text = correctText(segment.text, glossary, previous, (wrong, correct) => changes.push({ index: segment.index, wrong, correct }));
    previous = text;
    return text === segment.text ? segment : { start: segment.start, end: segment.end, text };
  });

  if (changes.length === 0) return { transcript, changes };
  return { transcript: createTranscript({ language: transcript.language, version: transcript.version, segments }), changes };
}
