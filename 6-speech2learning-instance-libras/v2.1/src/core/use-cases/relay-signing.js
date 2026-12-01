import { prepareSegmentForSigning } from './prepare-segment-for-signing.js';
import { requestSigning } from './request-signing.js';

/**
 * Libras trecho a trecho (o revezamento): o vídeo toca um trecho e para no fim dele, o avatar sinaliza esse trecho, e o vídeo segue sozinho quando o avatar termina.
 * Este arquivo tem as regras do revezamento. Quem toca e para o vídeo é a página (player-page.js), e quem fala com o avatar é requestSigning.
 */

/**
 * Diz onde o vídeo deve parar a partir de `time`: no fim do trecho que está sendo falado.
 * Um tempo entre dois trechos não para em lugar nenhum, e o trecho `lastIndex`, que o avatar acabou de sinalizar, também não, senão o vídeo pararia de novo no mesmo fim logo que seguisse.
 * @param {import('../entities.js').Transcript} transcript
 * @param {number} time segundos
 * @param {number | null} [lastIndex] o último trecho que passou pelo revezamento
 * @returns {{ index: number, pauseAt: number } | null}
 */
export function nextRelayStop(transcript, time, lastIndex = null) {
  const index = transcript.segments.findIndex((segment) => time >= segment.start && time < segment.end);
  if (index === -1 || index === lastIndex) return null;
  return { index, pauseAt: transcript.segments[index].end };
}

/**
 * Decide o que o revezamento faz com o desfecho de um pedido de sinalização (veja requestSigning).
 * Só 'concluido' faz o vídeo seguir, porque é o único em que a API do widget confirmou que o avatar terminou.
 * 'enviado' vira o motivo 'sem-confirmacao': o texto foi mandado, mas o widget não informa quando o avatar acaba (é o que acontece no plano B, sem a API), e o vídeo ficaria parado ou seguiria na hora errada.
 * Qualquer outro desfecho desliga o revezamento, com o desfecho como motivo, para a página explicar o que houve.
 * @param {string} outcome desfecho de requestSigning
 * @returns {{ resume: boolean, cancelled?: boolean, reason?: string }}
 */
export function decideAfterSigning(outcome) {
  if (outcome === 'concluido') return { resume: true };
  if (outcome === 'cancelado') return { resume: false, cancelled: true };
  if (outcome === 'enviado') return { resume: false, reason: 'sem-confirmacao' };
  return { resume: false, reason: outcome };
}

/**
 * Pede ao avatar o trecho `index` e diz se o vídeo pode seguir.
 * @param {{
 *   transcript: import('../entities.js').Transcript,
 *   index: number,
 *   avatar: Parameters<typeof requestSigning>[0]['avatar'],
 *   element: unknown,
 *   onStatus?: (status: string, detail?: { count: number, max: number }) => void,
 *   isCancelled?: () => boolean,
 *   sign?: typeof requestSigning,
 * } & Partial<Pick<Parameters<typeof requestSigning>[0], 'wait' | 'now' | 'limits'>>} options `sign` existe para os testes trocarem o pedido ao avatar.
 * @returns {Promise<{ outcome: string, resume: boolean, cancelled?: boolean, reason?: string }>}
 */
export async function relaySegment({ transcript, index, avatar, element, onStatus, isCancelled, sign = requestSigning, ...rest }) {
  const { text } = prepareSegmentForSigning(transcript, index);
  const { outcome } = await sign({ avatar, element, text, onStatus, isCancelled, ...rest });
  return { outcome, ...decideAfterSigning(outcome) };
}
