/**
 * Quanto tempo esperar, em milissegundos, em cada etapa de um pedido de sinalização.
 * Na partida a frio o painel aparece em uns 3 s, mostra "Iniciando" de uns 9 s a uns 19 s, e só então aceita o texto (medido em 30/11/2026, no Chromium).
 */
export const SIGNING_LIMITS = Object.freeze({
  /** Tempo máximo do pedido inteiro. */
  totalMs: 60000,
  /** Espera pela resposta do avatar antes de enviar o trecho de novo. */
  retryMs: 4000,
  /** Intervalo entre as olhadas no estado do painel. */
  pollMs: 250,
  /** Depois de tanto tempo com o painel aberto, o avatar já deveria ter terminado de iniciar. */
  readyAfterMs: 25000,
  /** Tentativas sem resposta, com o avatar já pronto, antes de desistir. */
  readyAttempts: 2,
  /** Espera antes de clicar de novo no botão que abre o painel, que pode demorar a aparecer. */
  reopenAfterMs: 8000,
});

const defaultWait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Pede ao avatar que sinalize o texto de um elemento e acompanha o pedido até o avatar responder.
 *
 * O widget do VLibras ignora em silêncio o texto enviado enquanto inicia, então um clique só prova que o pedido foi aceito quando o widget pede uma tradução (onTranslation).
 * Por isso esta função abre o painel se ele estiver fechado, espera o painel iniciar, envia o trecho e, sem resposta, envia de novo.
 * Com o avatar já pronto (viu "iniciando" sair, ou o painel está aberto há mais de readyAfterMs), desiste depois de readyAttempts tentativas, porque o motivo passa a ser a rede.
 *
 * Os estados avisados em onStatus: 'abrindo', 'preparando', 'enviado', 'sem-resposta', 'demorou' e 'indisponivel'.
 * @param {{
 *   avatar: { isReady: Function, panelState: Function, openPanel: Function, sign: Function, onTranslation: Function },
 *   element: unknown,
 *   onStatus?: (status: string) => void,
 *   isCancelled?: () => boolean,
 *   wait?: (ms: number) => Promise<void>,
 *   now?: () => number,
 *   limits?: typeof SIGNING_LIMITS,
 * }} options
 * @returns {Promise<{ outcome: 'enviado' | 'sem-resposta' | 'demorou' | 'indisponivel' | 'cancelado', attempts: number }>}
 */
export async function requestSigning({ avatar, element, onStatus = () => {}, isCancelled = () => false, wait = defaultWait, now = () => Date.now(), limits = SIGNING_LIMITS }) {
  let lastStatus = null;
  const say = (status) => {
    if (status === lastStatus) return;
    lastStatus = status;
    onStatus(status);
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
  let sawStarting = false;
  let openedAt = null;

  const finish = (outcome, status = outcome) => {
    say(status);
    return { outcome, attempts };
  };

  try {
    while (now() - startedAt < limits.totalMs) {
      if (isCancelled()) return { outcome: 'cancelado', attempts };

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
      if (panel.starting) {
        sawStarting = true;
        say('preparando');
        await wait(limits.pollMs);
        continue;
      }

      const knownReady = sawStarting || (panel.ageMs !== null && panel.ageMs >= limits.readyAfterMs);
      if (!knownReady) say('preparando');

      answer = null;
      sent = true;
      avatar.sign(element);
      attempts += 1;
      if (knownReady) readyAttempts += 1;

      const waitUntil = now() + limits.retryMs;
      while (now() < waitUntil && !answer) {
        if (isCancelled()) return { outcome: 'cancelado', attempts };
        await wait(limits.pollMs);
        const again = avatar.panelState();
        if (again.starting) sawStarting = true;
        // O painel acabou de sair de "iniciando": envia de novo já, sem esperar o fim da espera.
        else if (sawStarting && !knownReady && again.open) break;
      }

      if (answer) {
        const ok = answer.status === undefined || (answer.status >= 200 && answer.status < 300);
        return finish(ok ? 'enviado' : 'sem-resposta');
      }
      if (knownReady && readyAttempts >= limits.readyAttempts) return finish('sem-resposta');
    }
    return finish('demorou');
  } finally {
    stopListening();
  }
}
