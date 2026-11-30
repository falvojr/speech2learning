// Entidades do núcleo da v2.1.
// Regra da arquitetura: este arquivo não conhece DOM, rede nem frameworks.

/**
 * @typedef {{ index: number, start: number, end: number, text: string }} Segment
 * @typedef {{ language: string, version: string, segments: readonly Segment[] }} Transcript
 * @typedef {{ name: string, description: string, subtitleUrl: string, transcriptUrl?: string, transcriptVersion?: string, glossaryUrl?: string }} Localization
 * @typedef {{ term: string, definition: string, source: string }} GlossaryTerm
 * @typedef {{ validated: boolean, terms: readonly GlossaryTerm[] }} Glossary
 * @typedef {{ id: string, videoUrl: string, originalLanguage: string, localizations: Record<string, Localization>, transcript: Transcript | null, glossary: Glossary | null }} LearningObject
 */

export class DomainError extends Error {
  /** @param {string} message @param {string} [code] */
  constructor(message, code = 'DOMINIO') {
    super(message);
    this.name = 'DomainError';
    this.code = code;
  }
}

const isTime = (n) => typeof n === 'number' && Number.isFinite(n) && n >= 0;
const clean = (text) => String(text ?? '').replace(/\s+/g, ' ').trim();

/**
 * Um trecho da transcrição, com início e fim em segundos.
 * @param {{ start: number, end: number, text: string }} data
 * @param {number} [index]
 * @returns {Segment}
 */
export function createSegment({ start, end, text }, index = 0) {
  if (!isTime(start) || !isTime(end) || end <= start) throw new DomainError(`O trecho ${index} tem tempos inválidos.`, 'TRECHO_INVALIDO');
  const body = clean(text);
  if (!body) throw new DomainError(`O trecho ${index} está sem texto.`, 'TRECHO_VAZIO');
  return Object.freeze({ index, start, end, text: body });
}

/**
 * A transcrição de um vídeo.
 * A versão acompanha os metadados da S2L: v0 é a transcrição gerada pela máquina, e v1 em diante são revisadas por uma pessoa.
 * @param {{ language: string, version?: string, segments: Array<{ start: number, end: number, text: string }> }} data
 * @returns {Transcript}
 */
export function createTranscript({ language, version = 'v0', segments }) {
  if (!language) throw new DomainError('A transcrição precisa de um idioma.', 'IDIOMA_AUSENTE');
  if (!/^v\d+$/.test(version)) throw new DomainError(`Versão de transcrição inválida: ${version}.`, 'VERSAO_INVALIDA');
  if (!Array.isArray(segments) || segments.length === 0) throw new DomainError('A transcrição precisa de ao menos um trecho.', 'SEM_TRECHOS');

  const ordered = [...segments].sort((a, b) => a.start - b.start);
  const list = ordered.map((segment, index) => createSegment(segment, index));
  return Object.freeze({ language, version, segments: Object.freeze(list) });
}

/** O texto sem acentos e em minúsculas, para comparar termos sem se importar com a grafia. */
export const normalizeText = (text) =>
  String(text ?? '')
    .normalize('NFD')
    .replace(/\p{M}+/gu, '')
    .toLowerCase();

/**
 * O glossário de um vídeo: os termos que a pessoa pode não conhecer e a definição de cada um.
 * É um recurso de texto, que não muda o que o avatar sinaliza. Os termos saem em ordem alfabética, sem repetição (acentos e maiúsculas não contam).
 * `validated` diz se uma pessoa conferiu as definições, e as entrevistas só aceitam um glossário validado.
 * `source` diz de onde a definição vem, para quem for validá-la poder conferir, e não aparece na página.
 * @param {{ terms: Array<{ term: string, definition: string, source?: string }>, validated?: boolean }} data
 * @returns {Glossary}
 */
export function createGlossary({ terms, validated = false }) {
  if (!Array.isArray(terms) || terms.length === 0) throw new DomainError('O glossário precisa de ao menos um termo.', 'SEM_TERMOS');
  const seen = new Set();
  const list = terms.map((item, index) => {
    const term = clean(item?.term);
    const definition = clean(item?.definition);
    if (!term) throw new DomainError(`O termo ${index + 1} do glossário está sem nome.`, 'TERMO_VAZIO');
    if (!definition) throw new DomainError(`O termo "${term}" está sem definição.`, 'DEFINICAO_VAZIA');
    const key = normalizeText(term);
    if (seen.has(key)) throw new DomainError(`O termo "${term}" aparece mais de uma vez no glossário.`, 'TERMO_REPETIDO');
    seen.add(key);
    return Object.freeze({ term, definition, source: clean(item?.source) });
  });
  list.sort((a, b) => a.term.localeCompare(b.term, 'pt-BR', { sensitivity: 'base' }));
  return Object.freeze({ validated: validated === true, terms: Object.freeze(list) });
}

/**
 * Um objeto de aprendizagem audível (aqui, um vídeo) e seus metadados.
 * @param {{ id: string, videoUrl: string, originalLanguage: string, localizations: Record<string, Localization>, transcript?: Transcript | null, glossary?: Glossary | null }} data
 * @returns {LearningObject}
 */
export function createLearningObject({ id, videoUrl, originalLanguage, localizations, transcript = null, glossary = null }) {
  if (!id) throw new DomainError('O vídeo precisa de um identificador.', 'ID_AUSENTE');
  if (!videoUrl) throw new DomainError(`O vídeo ${id} precisa de um endereço.`, 'VIDEO_AUSENTE');
  if (!localizations || Object.keys(localizations).length === 0) throw new DomainError(`O vídeo ${id} precisa de ao menos um idioma.`, 'SEM_LOCALIZACAO');

  return Object.freeze({
    id,
    videoUrl,
    originalLanguage: originalLanguage || Object.keys(localizations)[0],
    localizations: Object.freeze({ ...localizations }),
    transcript,
    glossary,
  });
}

const baseOf = (tag) => String(tag).toLowerCase().split('-')[0];

/**
 * Escolhe o idioma do vídeo: o pedido, o mesmo idioma-base, o original ou o primeiro disponível.
 * @param {LearningObject} object
 * @param {string} language
 * @returns {Localization & { language: string }}
 */
export function localizationFor(object, language) {
  const tags = Object.keys(object.localizations);
  const chosen =
    tags.find((tag) => tag === language) ??
    tags.find((tag) => baseOf(tag) === baseOf(language)) ??
    (object.localizations[object.originalLanguage] ? object.originalLanguage : tags[0]);
  if (!chosen) throw new DomainError('O vídeo não tem nenhum idioma disponível.', 'SEM_LOCALIZACAO');
  return { language: chosen, ...object.localizations[chosen] };
}
