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
 * Mensagem de cada estado de um pedido de sinalização (veja requestSigning), para aparecer abaixo do botão e ser lida pelo leitor de tela.
 * `time` é o horário do trecho pedido, como 0:14, e entra nas mensagens de enviado, sinalizando e concluído.
 * 'sinalizando' e 'concluido' vêm da API do widget, e 'enviado' aparece quando o serviço de tradução respondeu mas o avatar não informou mais nada (o plano B, sem a API, sempre termina assim).
 * Com `relay` (o Libras trecho a trecho ligado), 'sinalizando' e 'concluido' dizem também o que o vídeo faz a seguir.
 * 'revezamento-ligado', 'revezamento-desligado' e 'revezamento-seguiu' são os avisos do próprio revezamento (veja relayStoppedMessage para quando ele desliga sozinho).
 * @param {string} status 'sem-trecho', 'indisponivel', 'abrindo', 'preparando', 'sinalizando', 'concluido', 'interrompido', 'enviado', 'sem-resposta', 'demorou', 'revezamento-ligado', 'revezamento-desligado' ou 'revezamento-seguiu'
 * @param {{ time?: string, relay?: boolean }} [options]
 * @returns {string} texto vazio para um estado desconhecido
 */
export function librasStatusMessage(status, { time, relay = false } = {}) {
  switch (status) {
    case 'revezamento-ligado':
      return 'Libras trecho a trecho ligado. O vídeo para no fim de cada trecho, espera o avatar terminar e segue sozinho.';
    case 'revezamento-desligado':
      return 'Libras trecho a trecho desligado.';
    case 'revezamento-seguiu':
      return 'O vídeo seguiu sem esperar o avatar.';
    case 'sem-trecho':
      return 'Escolha um horário na transcrição, ou toque o vídeo, para definir o trecho.';
    case 'indisponivel':
      return 'O VLibras não está disponível agora, então não dá para ver este trecho em Libras.';
    case 'abrindo':
      return 'Abrindo o VLibras…';
    case 'preparando':
      return 'Preparando o avatar. Na primeira vez, isso pode levar até meio minuto.';
    case 'sinalizando':
      return `${time ? `O avatar está sinalizando o trecho de ${time}.` : 'O avatar está sinalizando o trecho.'}${relay ? ' O vídeo segue quando ele terminar.' : ''}`;
    case 'concluido':
      return `${time ? `O avatar terminou o trecho de ${time}.` : 'O avatar terminou o trecho.'}${relay ? ' O vídeo segue.' : ''}`;
    case 'interrompido':
      return 'O VLibras foi fechado antes de o avatar terminar o trecho.';
    case 'enviado':
      return time ? `Trecho de ${time} enviado ao avatar.` : 'Trecho enviado ao avatar.';
    case 'sem-resposta':
      return 'O avatar não respondeu. Se ele só soletrar as palavras ou ficar parado, a rede (uma VPN ou um proxy, por exemplo) pode estar bloqueando o serviço de tradução. Desligue e recarregue a página.';
    case 'demorou':
      return 'O avatar demorou demais para iniciar. Recarregue a página e tente de novo.';
    default:
      return '';
  }
}

/**
 * Aviso de quando o Libras trecho a trecho desliga sozinho, porque o avatar não terminou o trecho: o vídeo fica parado e a pessoa decide se segue.
 * `reason` é o desfecho do pedido ao avatar (veja decideAfterSigning): 'sem-resposta', 'demorou', 'indisponivel', 'interrompido' ou 'sem-confirmacao'.
 * Os motivos que já têm aviso próprio (veja librasStatusMessage) o repetem, e 'sem-confirmacao' é o caso em que o widget não informa quando o avatar termina.
 * @param {string} reason
 * @param {{ time?: string }} [options] `time` é o horário do trecho
 */
export function relayStoppedMessage(reason, { time } = {}) {
  const base = reason === 'sem-confirmacao'
    ? `O VLibras não informou quando o avatar terminou o trecho${time ? ` de ${time}` : ''}.`
    : librasStatusMessage(reason, { time }) || 'O avatar não terminou o trecho.';
  return `${base} O Libras trecho a trecho foi desligado e o vídeo ficou parado: toque nele para seguir.`;
}

/**
 * O título do bloco recolhido do glossário, com quantos termos ele tem: "Glossário (7 termos)".
 * @param {number} count
 */
export function glossaryLabel(count) {
  return `Glossário (${count} ${count === 1 ? 'termo' : 'termos'})`;
}

/**
 * Quanto do trecho o avatar já sinalizou, de 0 a 1, para a barra de avanço (o avatar informa o sinal atual e o total de sinais).
 * @param {{ count?: number, max?: number }} [progress]
 */
export function signingFraction({ count, max } = {}) {
  if (!(max > 0) || !(count > 0)) return 0;
  return Math.min(1, count / max);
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

/** Texto do botão que pede ao avatar de Libras o trecho atual. A caixa de ajuda e o roteiro do vídeo citam esse mesmo texto. */
export const SIGN_BUTTON_LABEL = 'Ver trecho atual em Libras';
