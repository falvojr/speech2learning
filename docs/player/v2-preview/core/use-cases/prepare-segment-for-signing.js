import { DomainError } from '../entities.js';

/**
 * Entrega o texto de um trecho para a sinalização em Libras.
 * O VLibras é um widget fechado: ele não aceita comandos e só sinaliza o texto que a pessoa seleciona.
 * Por isso este caso de uso só devolve o texto, e a interface o seleciona.
 * @param {import('../entities.js').Transcript} transcript
 * @param {number} index
 * @returns {{ index: number, text: string }}
 */
export function prepareSegmentForSigning(transcript, index) {
  const segment = transcript.segments[index];
  if (!segment) throw new DomainError(`O trecho ${index} não existe.`, 'TRECHO_INEXISTENTE');
  return { index, text: segment.text };
}
