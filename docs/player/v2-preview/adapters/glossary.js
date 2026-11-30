import { createGlossary, DomainError } from '../core/entities.js';

/**
 * Lê o arquivo de glossário de um vídeo (glossary/pt-BR.json).
 * O arquivo é escrito e validado por pessoas, então as chaves são em português:
 *
 *   { "validado": false, "termos": [ { "termo": "Avatar", "definicao": "...", "fonte": "..." } ] }
 *
 * `validado` só vale true depois de uma pessoa conferir as definições, e `fonte` diz de onde cada definição vem.
 * @param {unknown} data o conteúdo do JSON
 * @returns {import('../core/entities.js').Glossary}
 */
export function parseGlossary(data) {
  if (!Array.isArray(data?.termos)) throw new DomainError('O glossário precisa ter a lista "termos".', 'GLOSSARIO_INVALIDO');
  return createGlossary({
    validated: data.validado === true,
    terms: data.termos.map((item) => ({ term: item?.termo, definition: item?.definicao, source: item?.fonte })),
  });
}
