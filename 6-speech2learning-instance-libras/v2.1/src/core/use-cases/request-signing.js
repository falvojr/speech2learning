/**
 * Quanto esperar, em milissegundos, em cada etapa de um pedido de sinalização.
 * Na partida a frio o painel aparece em uns 3 s, mostra "Iniciando" de uns 9 s a uns 19 s, e só então aceita o texto (medido em 30/11/2026, no Chromium).
 */
export const SIGNING_LIMITS = Object.freeze({
  /** Tempo máximo, desde o pedido, para o avatar aceitar o trecho. */
  totalMs: 60000,
  /** Espera pela resposta do avatar antes de enviar o trecho de novo. */
  retryMs: 4000,
  /** Intervalo entre as olhadas no estado do avatar. */
  pollMs: 250,
  /** Depois de tanto tempo com o painel aberto, o avatar já deveria ter terminado de iniciar. */
  readyAfterMs: 25000,
  /** Tentativas sem resposta, com o avatar já pronto, antes de desistir. */
  readyAttempts: 2,
  /** Espera antes de clicar de novo no botão que abre o painel, que pode demorar a aparecer. */
  reopenAfterMs: 8000,
  /** Com o painel pronto mas sem a API do widget, quanto esperar por ela antes de cair no envio por seleção de texto. */
  apiGraceMs: 1500,
  /** Na partida a frio, o widget começa a animação de boas-vindas logo depois de carregar, e ela tomaria o lugar do trecho. Quanto esperar, no máximo, que ela comece, para então interrompê-la. */
  apiSettleMs: 4000,
  /** Quantas vezes o texto é mandado pela API (de novo, se outra animação tomou o lugar do trecho) antes de desistir. */
  apiAttempts: 3,
  /** Tempo que o avatar precisa ficar parado para o trecho contar como terminado (uma pausa curta entre dois trechos não conta). */
  settleMs: 500,
  /** Tempo máximo, depois de o avatar aceitar o trecho, para ele terminar de sinalizar. */
  signingMs: 180000,
});

const defaultWait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Uma resposta do serviço de tradução vale quando o status é de sucesso, ou quando o navegador não informa o status. */
const isGoodAnswer = (entry) => entry.status === undefined || (entry.status >= 200 && entry.status < 300);

/**
 * Pede ao avatar que sinalize um trecho e acompanha o pedido até o avatar terminar.
 *
 * O caminho principal é a API que o widget do VLibras publica depois que o player carrega (`avatar.apiState` e `avatar.playViaApi`).
 * Esta função abre o painel se ele estiver fechado, espera a API aparecer, manda o texto e acompanha o avanço do avatar até ele parar.
 * Se o widget não tiver a API (uma versão futura, por exemplo), cai no plano B: seleciona o texto na página e clica nele (`avatar.sign`).
 * O widget ignora em silêncio o texto enviado por esse caminho enquanto inicia, então ali só vale como aceito o pedido de tradução que o widget faz em seguida (`avatar.onTranslation`), e o envio se repete sem resposta.
 * Em qualquer caminho, uma resposta de erro do serviço de tradução vira 'sem-resposta', porque o motivo provável é a rede.
 *
 * Os estados avisados em onStatus: 'abrindo', 'preparando', 'sinalizando' (com { count, max }), 'concluido', 'interrompido', 'enviado' (o serviço de tradução respondeu, mas o avatar não confirmou que começou, e todo o plano B), 'sem-resposta', 'demorou' e 'indisponivel'.
 * @param {{
 *   avatar: { isReady: Function, panelState: Function, openPanel: Function, sign: Function, onTranslation: Function, apiState: Function, playViaApi: Function },
 *   element: unknown,
 *   text?: string,
 *   onStatus?: (status: string, detail?: { count: number, max: number }) => void,
 *   isCancelled?: () => boolean,
 *   wait?: (ms: number) => Promise<void>,
 *   now?: () => number,
 *   limits?: typeof SIGNING_LIMITS,
 * }} options `element` é o parágrafo do trecho, para o plano B, e `text` é o texto dele, para a API.
 * @returns {Promise<{ outcome: 'concluido' | 'interrompido' | 'enviado' | 'sem-resposta' | 'demorou' | 'indisponivel' | 'cancelado', attempts: number }>}
 */
export async function requestSigning({ avatar, element, text = '', onStatus = () => {}, isCancelled = () => false, wait = defaultWait, now = () => Date.now(), limits = SIGNING_LIMITS }) {
  let lastKey = null;
  const say = (status, detail) => {
    const key = detail ? `${status}:${detail.count}/${detail.max}` : status;
    if (key === lastKey) return;
    lastKey = key;
    onStatus(status, detail);
  };

  if (!avatar.isReady()) {
    say('indisponivel');
    return { outcome: 'indisponivel', attempts: 0 };
  }

  let answer = null;
  let sent = false;
  const stopListening = avatar.onTranslation((entry) => {
    if (sent) answer ??= entry;
  });

  const startedAt = now();
  let attempts = 0;
  let readyAttempts = 0;
  let apiAttempts = 0;
  let sawStarting = false;
  let openedAt = null;
  let readySince = null;
  // sawNoApi diz se este pedido viu o widget ainda sem a API (partida a frio), o que é quando a boas-vindas vem a seguir.
  let sawNoApi = false;
  let apiSeenAt = null;
  let settled = false;

  const finish = (outcome, status = outcome) => {
    say(status);
    return { outcome, attempts };
  };

  // Depois de a API aceitar o texto, acompanha o avatar até ele terminar.
  // O trecho pedido se reconhece pela glosa que o widget gravou ao receber o texto (`sentGloss`), porque a flag de boas-vindas do widget não é confiável.
  // A glosa fica gravada mesmo quando a animação de boas-vindas começa depois do envio e toma o lugar do trecho, e o que a denuncia é a contagem de sinais:
  // o widget informa o total de sinais do que está tocando, e o do trecho é o número de palavras da glosa (10, 11, 5 e 20 em quatro trechos testados), enquanto o da boas-vindas é 15.
  // Na última tentativa essa conferência é dispensada, para uma contagem que não bata nunca fazer o avatar ser interrompido à toa.
  // Devolve o desfecho. Se o avatar não chega a confirmar que começou, vale a resposta do serviço de tradução: boa, é 'enviado', e sem resposta, 'tentar-de-novo'.
  const follow = async (sentGloss, lastTry) => {
    const expected = sentGloss.split(/\s+/).filter(Boolean).length;
    const acceptUntil = now() + limits.retryMs;
    const giveUpAt = now() + limits.signingMs;
    let playing = false;
    let idleSince = null;
    while (now() < giveUpAt) {
      if (isCancelled()) return 'cancelado';
      if (answer && !isGoodAnswer(answer)) return 'sem-resposta';

      const state = avatar.apiState();
      const ours = state !== null && state.status === 'playing' && sentGloss !== '' && state.gloss === sentGloss;
      if (ours && !lastTry && state.max > 0 && state.max !== expected) return 'tentar-de-novo';
      if (ours) {
        playing = true;
        idleSince = null;
        say('sinalizando', { count: state.count, max: state.max });
      } else if (playing && (!state || state.status === 'idle')) {
        idleSince ??= now();
        if (now() - idleSince >= limits.settleMs) return 'concluido';
      } else {
        idleSince = null;
      }

      // Fechar o painel pausa a animação do avatar, então o trecho não termina sozinho.
      if (!avatar.panelState().open) return playing ? 'interrompido' : 'tentar-de-novo';
      if (!playing && now() >= acceptUntil) {
        // Outra animação tocando no lugar do trecho (a boas-vindas) pede um novo envio, que a interrompe.
        const somethingElse = state !== null && state.status === 'playing';
        return somethingElse || !answer ? 'tentar-de-novo' : 'enviado';
      }
      await wait(limits.pollMs);
    }
    return 'demorou';
  };

  try {
    while (now() - startedAt < limits.totalMs) {
      if (isCancelled()) return { outcome: 'cancelado', attempts };

      const api = avatar.apiState();
      if (api === null) sawNoApi = true;
      else apiSeenAt ??= now();

      const panel = avatar.panelState();
      if (!panel.open) {
        say('abrindo');
        if (openedAt === null || now() - openedAt >= limits.reopenAfterMs) {
          avatar.openPanel();
          openedAt = now();
        }
        await wait(limits.pollMs);
        continue;
      }

      // Caminho principal: a API do widget só existe depois que o player carrega, então a espera não precisa adivinhar o fim do "iniciando".
      if (api) {
        // Na partida a frio o texto espera a boas-vindas começar (ou apiSettleMs), porque enviado antes dela seria atropelado por ela.
        if (sawNoApi && !settled) {
          if (api.status !== 'playing' && now() - apiSeenAt < limits.apiSettleMs) {
            say('preparando');
            await wait(limits.pollMs);
            continue;
          }
          settled = true;
        }

        answer = null;
        sent = true;
        attempts += 1;
        apiAttempts += 1;
        const accepted = await avatar.playViaApi(text);
        const result = accepted ? await follow(avatar.apiState()?.gloss ?? '', apiAttempts >= limits.apiAttempts) : 'tentar-de-novo';
        if (result === 'cancelado') return { outcome: 'cancelado', attempts };
        if (result !== 'tentar-de-novo') return finish(result);
        if (apiAttempts >= limits.apiAttempts) return finish('sem-resposta');
        continue;
      }

      // Plano B: sem a API, só o envio por seleção de texto, e só depois de o painel terminar de iniciar.
      if (panel.starting) sawStarting = true;
      const knownReady = !panel.starting && (sawStarting || (panel.ageMs !== null && panel.ageMs >= limits.readyAfterMs));
      if (knownReady) readySince ??= now();
      if (!knownReady || now() - readySince < limits.apiGraceMs) {
        say('preparando');
        await wait(limits.pollMs);
        continue;
      }

      answer = null;
      sent = true;
      avatar.sign(element);
      attempts += 1;
      readyAttempts += 1;

      const waitUntil = now() + limits.retryMs;
      while (now() < waitUntil && !answer) {
        if (isCancelled()) return { outcome: 'cancelado', attempts };
        await wait(limits.pollMs);
      }

      if (answer) return finish(isGoodAnswer(answer) ? 'enviado' : 'sem-resposta');
      if (readyAttempts >= limits.readyAttempts) return finish('sem-resposta');
    }
    return finish('demorou');
  } finally {
    stopListening();
  }
}
