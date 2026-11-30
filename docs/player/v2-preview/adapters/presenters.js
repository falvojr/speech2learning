// Presenters: transformam dados do núcleo em texto para a interface, em português do Brasil.

const pad = (n) => String(n).padStart(2, '0');

function parts(seconds) {
  const total = Math.max(0, Math.floor(Number(seconds) || 0));
  return { h: Math.floor(total / 3600), m: Math.floor((total % 3600) / 60), s: total % 60 };
}

/**
 * Horário para ler na tela: 0:20, 1:05, 1:02:03.
 * @param {number} seconds
 */
export function formatClock(seconds) {
  const { h, m, s } = parts(seconds);
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}

const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

/**
 * Horário por extenso, para leitores de tela: "20 segundos", "1 minuto e 5 segundos".
 * @param {number} seconds
 */
export function spokenTime(seconds) {
  const { h, m, s } = parts(seconds);
  const list = [];
  if (h > 0) list.push(plural(h, 'hora', 'horas'));
  if (m > 0) list.push(plural(m, 'minuto', 'minutos'));
  if (s > 0 || list.length === 0) list.push(plural(s, 'segundo', 'segundos'));
  if (list.length === 1) return list[0];
  return `${list.slice(0, -1).join(', ')} e ${list[list.length - 1]}`;
}

/**
 * Duração no formato ISO 8601, para o atributo datetime: PT1M5S.
 * @param {number} seconds
 */
export function isoDuration(seconds) {
  const { h, m, s } = parts(seconds);
  return `PT${h ? `${h}H` : ''}${m ? `${m}M` : ''}${s || (!h && !m) ? `${s}S` : ''}`;
}

/**
 * Data no formato do Brasil, a partir de uma data ISO (2026-11-28): 28/11/2026.
 * Devolve texto vazio se a data não estiver nesse formato.
 * @param {string} iso
 */
export function formatDate(iso) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso ?? ''));
  return match ? `${match[3]}/${match[2]}/${match[1]}` : '';
}

/**
 * Mensagem depois de pedir ao avatar que sinalize um trecho.
 * `requested` diz se o pedido chegou ao widget, e `panelWidth` é a largura que o painel do avatar ocupa na tela (0 se estiver fechado, ou null se ainda não deu para observá-lo).
 * `visible` diz se a mensagem também precisa aparecer na tela, o que só vale quando a pessoa tem algo a fazer para ver o avatar.
 * Com o painel aberto, o próprio avatar é o retorno, e a mensagem fica só para o leitor de tela.
 * @param {{ requested: boolean, panelWidth: number | null }} result
 * @returns {{ message: string, visible: boolean }}
 */
export function signingFeedback({ requested, panelWidth }) {
  if (!requested) return { message: 'O VLibras não está disponível agora, então não dá para ver este trecho em Libras.', visible: true };
  if (panelWidth === 0) return { message: 'Abra o VLibras, no botão à direita da tela, para ver este trecho em Libras.', visible: true };
  if (panelWidth === null) return { message: 'Trecho selecionado. Se o avatar não aparecer, abra o VLibras no botão à direita da tela e peça o trecho de novo.', visible: true };
  return { message: 'Trecho enviado ao VLibras.', visible: false };
}

/**
 * Nome acessível do botão que leva o vídeo a um trecho.
 * Traz o horário escrito e por extenso, para não ser lido como um número solto.
 * @param {number} seconds
 */
export function gotoLabel(seconds) {
  return `${formatClock(seconds)}, ir para ${spokenTime(seconds)}`;
}

/**
 * Palavras que ficam em minúscula no meio de um título em português: artigos, preposições (com as contrações) e conjunções.
 * "Que" fica de fora de propósito, porque ora é conjunção e ora é pronome ("O Que É a Libras").
 */
const TITLE_SMALL_WORDS = new Set([
  'a', 'as', 'o', 'os', 'um', 'uma', 'uns', 'umas',
  'de', 'do', 'da', 'dos', 'das', 'dum', 'duma', 'em', 'no', 'na', 'nos', 'nas', 'num', 'numa',
  'por', 'pelo', 'pela', 'pelos', 'pelas', 'para', 'pra', 'com', 'sem', 'sob', 'sobre', 'ao', 'aos', 'à', 'às',
  'até', 'entre', 'contra', 'desde', 'após', 'perante',
  'e', 'ou', 'nem', 'mas',
]);

/**
 * Põe um título em Title Case do português do Brasil.
 * Todas as palavras começam em maiúscula, menos os artigos, as preposições e as conjunções do meio do título.
 * A primeira palavra, a última e a que vem depois de dois-pontos (ou de ponto de interrogação ou exclamação) sempre começam em maiúscula.
 * Siglas e nomes com maiúscula no meio ou com número (IAs, VLibras, Speech2Learning) ficam como estão.
 * @param {string} text
 */
export function titleCasePtBr(text) {
  const words = String(text ?? '').trim().split(/\s+/).filter(Boolean);
  return words
    .map((word, index) => {
      const [, before, core, after] = /^([^\p{L}\p{N}]*)(.*?)([^\p{L}\p{N}]*)$/u.exec(word);
      if (!core || /\d/.test(core) || /\p{Lu}/u.test(core.slice(1))) return word;
      const opens = index === 0 || /[:?!]$/.test(words[index - 1]);
      const closes = index === words.length - 1;
      const small = TITLE_SMALL_WORDS.has(core.toLowerCase()) && !opens && !closes;
      return before + (small ? core.toLowerCase() : core.charAt(0).toUpperCase() + core.slice(1)) + after;
    })
    .join(' ');
}

/**
 * Diz se um título já está em Title Case do português do Brasil (veja titleCasePtBr).
 * @param {string} text
 */
export function isTitleCasePtBr(text) {
  return String(text ?? '').trim().replace(/\s+/g, ' ') === titleCasePtBr(text);
}

/** Texto que aparece no botão que pede ao avatar de Libras um trecho. A caixa "Como usar" e o roteiro do vídeo citam esse mesmo texto. */
export const SIGN_BUTTON_LABEL = 'Ver em Libras';

/**
 * Nome acessível do botão que pede o trecho ao avatar.
 * Começa pelo texto que aparece no botão (WCAG 2.5.3) e traz o horário por extenso, para o leitor de tela distinguir os botões da lista sem reler a frase do trecho.
 * @param {number} seconds
 */
export function signLabel(seconds) {
  return `${SIGN_BUTTON_LABEL}, trecho de ${spokenTime(seconds)}`;
}
