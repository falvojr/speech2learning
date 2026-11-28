/**
 * Descobre qual trecho está sendo falado no momento.
 * Devolve o índice do trecho, ou -1 se o momento cair entre dois trechos.
 * @param {import('../entities.js').Transcript} transcript
 * @param {number} time segundos
 * @returns {number}
 */
export function findActiveSegment(transcript, time) {
  return transcript.segments.findIndex((segment) => time >= segment.start && time < segment.end);
}
