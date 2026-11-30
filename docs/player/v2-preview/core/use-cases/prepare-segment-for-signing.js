import { DomainError } from '../entities.js';

/**
 * Entrega o texto de um trecho para a sinalização em Libras.
 * Este caso de uso só valida o trecho e devolve o texto. Quem o manda ao avatar é requestSigning, pela API do widget ou, no plano B, selecionando o texto na página.
 * @param {import('../entities.js').Transcript} transcript
 * @param {number} index
 * @returns {{ index: number, text: string }}
 */
export function prepareSegmentForSigning(transcript, index) {
  const segment = transcript.segments[index];
  if (!segment) throw new DomainError(`O trecho ${index} não existe.`, 'TRECHO_INEXISTENTE');
  return { index, text: segment.text };
}
