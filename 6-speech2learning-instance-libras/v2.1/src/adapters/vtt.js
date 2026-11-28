// Leitura de legendas no formato WebVTT.
// É um detalhe de formato de arquivo, por isso fica nos adaptadores e o núcleo nunca vê o texto do VTT.

const TIMING = /^(?:(\d+):)?(\d{2}):(\d{2})[.,](\d{3})\s+-->\s+(?:(\d+):)?(\d{2}):(\d{2})[.,](\d{3})/;

const ENTITIES = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'", '&nbsp;': ' ' };

const toSeconds = (hours, minutes, seconds, millis) => Number(hours ?? 0) * 3600 + Number(minutes) * 60 + Number(seconds) + Number(millis) / 1000;

const cleanCueText = (lines) =>
  lines
    .join(' ')
    .replace(/<[^>]*>/g, '')
    .replace(/&(?:amp|lt|gt|quot|#39|nbsp);/g, (entity) => ENTITIES[entity])
    .replace(/\s+/g, ' ')
    .trim();

const pad = (n, size = 2) => String(n).padStart(size, '0');

/**
 * Tempo no formato do WebVTT: 00:01:05.250.
 * @param {number} seconds
 */
export function formatVttTime(seconds) {
  const total = Math.max(0, Math.round(Number(seconds) * 1000));
  const millis = total % 1000;
  const secs = Math.floor(total / 1000) % 60;
  const minutes = Math.floor(total / 60000) % 60;
  const hours = Math.floor(total / 3600000);
  return `${pad(hours)}:${pad(minutes)}:${pad(secs)}.${pad(millis, 3)}`;
}

// No texto de um trecho, &, < e > têm significado no WebVTT, e o leitor (parseVtt) desfaz esse escape.
const escapeCueText = (text) => String(text).replace(/\s+/g, ' ').trim().replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/**
 * Monta um arquivo WebVTT a partir de trechos { start, end, text }, o inverso de parseVtt.
 * @param {Array<{ start: number, end: number, text: string }>} segments
 * @returns {string}
 */
export function formatVtt(segments) {
  const cues = segments.map(({ start, end, text }) => `${formatVttTime(start)} --> ${formatVttTime(end)}\n${escapeCueText(text)}`);
  return `WEBVTT\n\n${cues.join('\n\n')}\n`;
}

/**
 * Converte o texto de um arquivo WebVTT em trechos { start, end, text }.
 * Ignora o cabeçalho, as notas, os estilos e os trechos sem texto.
 * @param {string} source
 * @returns {Array<{ start: number, end: number, text: string }>}
 */
export function parseVtt(source) {
  const normalized = String(source).replace(/^﻿/, '').replace(/\r\n?/g, '\n');
  const cues = [];
  for (const block of normalized.split(/\n{2,}/)) {
    const lines = block.split('\n');
    if (/^(WEBVTT|NOTE|STYLE|REGION)(\s|$)/.test(lines[0])) continue;

    const timingAt = lines.findIndex((line) => TIMING.test(line));
    if (timingAt === -1) continue;

    const m = lines[timingAt].match(TIMING);
    const start = toSeconds(m[1], m[2], m[3], m[4]);
    const end = toSeconds(m[5], m[6], m[7], m[8]);
    const text = cleanCueText(lines.slice(timingAt + 1));
    if (text && end > start) cues.push({ start, end, text });
  }
  return cues;
}
