import { createTranscript, DomainError } from '../entities.js';

/**
 * Aplica a revisão de uma pessoa a uma transcrição e gera a versão seguinte (v0 vira v1).
 * Só o texto muda: os tempos de cada trecho ficam como estão.
 * @param {import('../entities.js').Transcript} transcript
 * @param {Array<{ index: number, text: string }>} edits
 * @returns {{ transcript: import('../entities.js').Transcript, changed: number }}
 */
export function reviewTranscript(transcript, edits) {
  const byIndex = new Map();
  for (const edit of edits) {
    if (!Number.isInteger(edit.index) || !transcript.segments[edit.index]) {
      throw new DomainError(`O trecho ${edit.index} não existe.`, 'TRECHO_INEXISTENTE');
    }
    byIndex.set(edit.index, edit.text);
  }

  let changed = 0;
  const segments = transcript.segments.map((segment, index) => {
    if (!byIndex.has(index)) return segment;
    const text = String(byIndex.get(index) ?? '').replace(/\s+/g, ' ').trim();
    if (!text) throw new DomainError(`O trecho ${index} não pode ficar vazio.`, 'TRECHO_VAZIO');
    if (text === segment.text) return segment;
    changed += 1;
    return { start: segment.start, end: segment.end, text };
  });

  if (changed === 0) return { transcript, changed: 0 };
  const nextVersion = Number(transcript.version.slice(1)) + 1;
  return {
    transcript: createTranscript({ language: transcript.language, version: `v${nextVersion}`, segments }),
    changed,
  };
}
