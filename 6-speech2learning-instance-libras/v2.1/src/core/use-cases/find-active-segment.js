/**
 * Descobre qual trecho está sendo falado no momento.
 * Devolve o índice do trecho, ou -1 se o momento cair entre dois trechos.
 * Com keepInGaps, a pausa entre dois trechos continua no trecho que acabou de terminar, e só o tempo antes do primeiro trecho devolve -1.
 * Isso evita que o destaque da transcrição apague a cada pausa de fala.
 * @param {import('../entities.js').Transcript} transcript
 * @param {number} time segundos
 * @param {{ keepInGaps?: boolean }} [options]
 * @returns {number}
 */
export function findActiveSegment(transcript, time, { keepInGaps = false } = {}) {
  const index = transcript.segments.findIndex((segment) => time >= segment.start && time < segment.end);
  if (index !== -1 || !keepInGaps) return index;
  return transcript.segments.findLastIndex((segment) => segment.start <= time);
}
