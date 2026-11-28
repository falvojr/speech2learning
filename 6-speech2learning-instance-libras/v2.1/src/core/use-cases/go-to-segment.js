import { DomainError } from '../entities.js';

/**
 * Calcula para onde o vídeo deve ir ao escolher um trecho.
 * Com pauseAtEnd, o vídeo para no fim do trecho, o que ajuda a ver o trecho em Libras com calma.
 * @param {import('../entities.js').Transcript} transcript
 * @param {number} index
 * @param {{ pauseAtEnd?: boolean }} [options]
 * @returns {{ seekTo: number, pauseAt: number | null }}
 */
export function goToSegment(transcript, index, { pauseAtEnd = true } = {}) {
  const segment = transcript.segments[index];
  if (!segment) throw new DomainError(`O trecho ${index} não existe.`, 'TRECHO_INEXISTENTE');
  return { seekTo: segment.start, pauseAt: pauseAtEnd ? segment.end : null };
}
