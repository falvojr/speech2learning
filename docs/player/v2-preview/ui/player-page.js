import { assertPort, SIGN_AVATAR } from '../core/ports.js';
import { listLearningObjects } from '../core/use-cases/list-learning-objects.js';
import { openLearningObject } from '../core/use-cases/open-learning-object.js';
import { findActiveSegment } from '../core/use-cases/find-active-segment.js';
import { goToSegment } from '../core/use-cases/go-to-segment.js';
import { prepareSegmentForSigning } from '../core/use-cases/prepare-segment-for-signing.js';
import { requestSigning } from '../core/use-cases/request-signing.js';
import { nextRelayStop, relaySegment } from '../core/use-cases/relay-signing.js';
import { formatClock, formatDate, glossaryLabel, gotoLabel, librasStatusMessage, relayStoppedMessage, signingFraction } from '../adapters/presenters.js';
import { h } from './dom.js';
import { loadPreferences, savePreferences, SCALE_MAX, SCALE_MIN, SCALE_STEP } from './preferences.js';

/**
 * Liga a página (index.html) aos casos de uso.
 * É a camada de interface: ela chama o núcleo e mostra o resultado, mas não tem regra de negócio.
 */
export function startPlayerPage({ document, window, repository, avatar, language = 'pt-BR' }) {
  assertPort('SignAvatar', avatar, SIGN_AVATAR);

  const $ = (id) => document.getElementById(id);
  const el = {
    video: $('player'),
    titulo: $('video-titulo'),
    galeria: $('galeria'),
    videos: $('lista-videos'),
    trechos: $('trechos'),
    estado: $('transcricao-estado'),
    voltar: $('voltar-ao-trecho'),
    libras: $('ver-em-libras'),
    librasEstado: $('libras-estado'),
    librasBarra: $('libras-progresso'),
    pularVlibras: $('pular-vlibras'),
    descricao: $('descricao'),
    glossario: $('glossario'),
    glossarioResumo: $('glossario-resumo'),
    glossarioLista: $('glossario-lista'),
    avisos: $('avisos'),
    visiveis: $('avisos-visiveis'),
    versao: $('versao'),
    menos: $('texto-menos'),
    mais: $('texto-mais'),
    valor: $('texto-valor'),
    contraste: $('alto-contraste'),
    seguir: $('seguir-video'),
    pausar: $('pausar-trecho'),
    revezamento: $('revezamento'),
    legendas: $('legendas'),
  };
  const root = document.documentElement;
  const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)');
  const prefs = loadPreferences(window);
  // activeVisible diz se o trecho atual está à vista na tela, e quem o atualiza é o observador de interseção (veja setActive).
  // signing numera os pedidos de sinalização, para um pedido novo cancelar o anterior (veja signCurrent).
  // pauseIndex é o trecho em que o vídeo vai parar quando chegar em pauseAt, e pauseByRelay diz se foi o Libras trecho a trecho que marcou essa parada (e não o ajuste "Pausar no fim do trecho").
  const state = { opened: null, active: -1, pauseAt: null, pauseIndex: null, pauseByRelay: false, ownSeek: false, activeVisible: true, signing: 0 };
  // O Libras trecho a trecho (veja relay-signing.js). Não vai para as preferências: pausa e retoma o vídeo sozinho, então começa sempre desligado.
  // lastIndex é o último trecho que passou por ele, e step é o trecho que o avatar está sinalizando enquanto o vídeo espera (ou null).
  const relay = { on: false, lastIndex: null, step: null };

  // ---------- Avisos ----------

  let announceTimer;
  function announce(message) {
    el.avisos.textContent = '';
    clearTimeout(announceTimer);
    announceTimer = setTimeout(() => { el.avisos.textContent = message; }, 50);
  }

  function showNotice(key, message) {
    el.visiveis.querySelector(`[data-chave="${key}"]`)?.remove();
    if (message) el.visiveis.append(h('p', { class: 'aviso', 'data-chave': key }, message));
  }

  function setStatus(message, { error = false } = {}) {
    el.estado.setAttribute('role', error ? 'alert' : 'status');
    el.estado.textContent = message;
  }

  // ---------- Preferências ----------

  const persist = () => savePreferences(window, prefs);

  function applyCaptions() {
    const track = el.video.textTracks[0];
    if (track) track.mode = prefs.captions ? 'showing' : 'disabled';
  }

  function applyPreferences() {
    const percent = Math.round(prefs.textScale * 100);
    root.style.fontSize = `${percent}%`;
    el.valor.textContent = `${percent}%`;
    root.dataset.contraste = prefs.highContrast ? 'alto' : 'normal';
    el.contraste.checked = prefs.highContrast;
    el.seguir.checked = prefs.follow;
    el.pausar.checked = prefs.pauseAtEnd;
    el.legendas.checked = prefs.captions;
    el.menos.setAttribute('aria-disabled', String(prefs.textScale <= SCALE_MIN + 1e-9));
    el.mais.setAttribute('aria-disabled', String(prefs.textScale >= SCALE_MAX - 1e-9));
    applyCaptions();
  }

  function changeScale(delta) {
    const next = Math.min(SCALE_MAX, Math.max(SCALE_MIN, Math.round((prefs.textScale + delta) * 1000) / 1000));
    if (next === prefs.textScale) {
      announce('Esse é o limite de tamanho do texto.');
      return;
    }
    prefs.textScale = next;
    persist();
    applyPreferences();
    announce(`Texto em ${Math.round(next * 100)}%.`);
  }

  el.menos.addEventListener('click', () => changeScale(-SCALE_STEP));
  el.mais.addEventListener('click', () => changeScale(SCALE_STEP));
  for (const [input, key] of [[el.contraste, 'highContrast'], [el.seguir, 'follow'], [el.pausar, 'pauseAtEnd'], [el.legendas, 'captions']]) {
    input.addEventListener('change', () => {
      prefs[key] = input.checked;
      persist();
      applyPreferences();
    });
  }

  // Se a pessoa liga ou desliga a legenda pelo menu do próprio vídeo, o ajuste acompanha.
  el.video.textTracks.addEventListener('change', () => {
    const track = el.video.textTracks[0];
    if (!track) return;
    const on = track.mode === 'showing';
    if (on !== prefs.captions) {
      prefs.captions = on;
      el.legendas.checked = on;
      persist();
    }
  });

  // ---------- Lista de vídeos e transcrição ----------

  function renderGallery(items) {
    // Com um vídeo só, a lista não ajuda ninguém e ocupa o lugar do vídeo, então ela fica escondida (e volta quando houver mais de um).
    el.galeria.hidden = items.length < 2;
    el.videos.replaceChildren(...items.map((item) => h('li', {}, h('button', { type: 'button', 'data-id': item.id, onclick: () => select(item.id) }, item.title))));
  }

  function markCurrentVideo(id) {
    for (const button of el.videos.querySelectorAll('button')) {
      if (button.dataset.id === id) button.setAttribute('aria-current', 'true');
      else button.removeAttribute('aria-current');
    }
  }

  function renderSegments(transcript) {
    el.trechos.replaceChildren(
      ...transcript.segments.map((segment) =>
        h(
          'li',
          { class: 'trecho', 'data-index': String(segment.index) },
          h('button', { type: 'button', class: 'ir', 'data-acao': 'ir', 'aria-label': gotoLabel(segment.start) }, formatClock(segment.start)),
          h('p', { class: 'texto' }, segment.text),
        ),
      ),
    );
  }

  // O glossário é uma lista de termos e definições, num bloco recolhido que só existe quando o vídeo tem glossário.
  // Ao trocar de vídeo, ele volta a ficar fechado, para a pessoa não achar que as definições anteriores valem para o vídeo novo.
  function renderGlossary(terms) {
    el.glossario.hidden = terms.length === 0;
    el.glossario.querySelector('details').open = false;
    el.glossarioResumo.textContent = glossaryLabel(terms.length);
    el.glossarioLista.replaceChildren(...terms.flatMap((item) => [h('dt', {}, item.term), h('dd', {}, item.definition)]));
  }

  function setTrack(opened) {
    el.video.querySelectorAll('track').forEach((track) => track.remove());
    el.video.append(h('track', { kind: 'captions', srclang: opened.language, label: `Legendas (${opened.language})`, src: opened.subtitleUrl }));
    applyCaptions();
  }

  async function select(id) {
    setStatus('Carregando a transcrição…');
    setActive(-1);
    el.trechos.replaceChildren();
    renderGlossary([]);
    try {
      const opened = await openLearningObject({ repository }, { id, language });
      state.opened = opened;
      state.pauseAt = null;
      cancelRelayStep();
      relay.lastIndex = null;
      el.video.pause();
      el.video.src = opened.object.videoUrl;
      setTrack(opened);
      el.titulo.textContent = opened.title;
      el.descricao.textContent = opened.description;
      document.title = `${opened.title} · Player Acessível`;
      renderSegments(opened.transcript);
      renderGlossary(opened.glossary);
      markCurrentVideo(id);
      const origin = opened.transcript.version === 'v0' ? 'gerada automaticamente' : 'revisada por uma pessoa';
      setStatus(`${opened.transcript.segments.length} trechos. Transcrição ${origin} (${opened.transcript.version}).`);
      announce(`Vídeo carregado: ${opened.title}.`);
    } catch (error) {
      state.opened = null;
      setStatus(error?.message ?? 'Ocorreu um erro inesperado.', { error: true });
    }
  }

  // ---------- Interação com a transcrição ----------

  // O botão "Voltar ao trecho atual" aparece quando o trecho atual sai da tela, por exemplo quando a pessoa rola a transcrição para ler adiante.
  const activeObserver = window.IntersectionObserver
    ? new window.IntersectionObserver((entries) => {
        state.activeVisible = entries.at(-1).isIntersecting;
        updateBackButton();
      })
    : null;

  function updateBackButton() {
    el.voltar.hidden = state.active < 0 || state.activeVisible;
  }

  const isInView = (item) => {
    const { top, bottom } = item.getBoundingClientRect();
    return bottom > 0 && top < window.innerHeight;
  };

  const scrollBehavior = () => (reduceMotion?.matches ? 'auto' : 'smooth');

  /**
   * Marca o trecho atual (-1 para nenhum).
   * Com follow, a tela leva o trecho para a vista, mas só se a pessoa ainda estava vendo o trecho anterior: se ela rolou a transcrição para outro ponto, a tela não volta sozinha.
   * Com force, a tela vai até o trecho mesmo assim, o que vale quando a própria pessoa mexeu na barra do vídeo.
   */
  function setActive(index, { follow = false, force = false } = {}) {
    const items = el.trechos.children;
    const previous = items[state.active];
    const watching = !previous || isInView(previous);
    previous?.removeAttribute('aria-current');
    state.active = index;
    activeObserver?.disconnect();
    const item = items[index];
    if (!item) {
      updateBackButton();
      return;
    }
    item.setAttribute('aria-current', 'true');
    if (follow && prefs.follow && (force || watching)) item.scrollIntoView({ block: 'nearest', behavior: scrollBehavior() });
    activeObserver?.observe(item);
  }

  // Põe o destaque no trecho que o vídeo está tocando. Nas pausas entre as falas fica o último trecho, para o destaque não apagar.
  function syncActive({ force = false } = {}) {
    if (!state.opened) return;
    const index = findActiveSegment(state.opened.transcript, el.video.currentTime, { keepInGaps: true });
    if (index !== state.active || force) setActive(index, { follow: force || !el.video.paused, force });
  }

  el.voltar.addEventListener('click', () => {
    const item = el.trechos.children[state.active];
    if (!item) return;
    item.scrollIntoView({ block: 'center', behavior: scrollBehavior() });
    // O botão some quando o trecho aparece, então o foco vai para o horário do trecho, em vez de se perder.
    item.querySelector('.ir').focus({ preventScroll: true });
  });

  function markOwnSeek() {
    state.ownSeek = true;
    setTimeout(() => { state.ownSeek = false; }, 300);
  }

  // Para no fim do trecho e volta ao fim exato dele, para o destaque não pular para o próximo.
  // Com o Libras trecho a trecho ligado, é aqui que o avatar assume: o trecho que acabou de tocar vai para ele.
  function stopAtEnd() {
    const end = state.pauseAt;
    const index = state.pauseIndex;
    state.pauseAt = null;
    state.pauseIndex = null;
    state.pauseByRelay = false;
    el.video.pause();
    markOwnSeek();
    el.video.currentTime = Math.max(0, end - 0.01);
    if (relay.on && index != null) relayStep(index);
  }

  // O evento timeupdate só dispara umas 4 vezes por segundo, então este laço para o vídeo com mais precisão.
  function watchPause() {
    if (state.pauseAt == null || el.video.paused) return;
    if (el.video.currentTime >= state.pauseAt - 0.02) {
      stopAtEnd();
      return;
    }
    window.requestAnimationFrame(watchPause);
  }

  function goTo(index) {
    // Escolher um trecho é a pessoa mandando no vídeo: o que o avatar estava sinalizando deixa de esperar, e este trecho passa pelo revezamento de novo.
    cancelRelayStep();
    relay.lastIndex = null;
    // Com o revezamento ligado o vídeo sempre para no fim do trecho, qualquer que seja o ajuste "Pausar no fim do trecho".
    const { seekTo, pauseAt } = goToSegment(state.opened.transcript, index, { pauseAtEnd: prefs.pauseAtEnd || relay.on });
    state.pauseAt = pauseAt;
    state.pauseIndex = pauseAt == null ? null : index;
    state.pauseByRelay = pauseAt != null && !prefs.pauseAtEnd;
    markOwnSeek();
    el.video.currentTime = seekTo;
    el.video.play().catch(() => announce('Não foi possível iniciar o vídeo. Use o botão de reprodução.'));
    setActive(index);
    window.requestAnimationFrame(watchPause);
  }

  // O aviso do pedido de Libras fica abaixo do botão, à vista, e é uma região de status, então o leitor de tela também o lê.
  // A barra de avanço só mostra, para quem enxerga, o quanto do trecho o avatar já sinalizou, e não é lida: o aviso já diz o essencial, e a barra mudaria a cada sinal.
  const showLibras = (status, time, progress, { relayed = false } = {}) => {
    el.librasEstado.textContent = librasStatusMessage(status, { time, relay: relayed });
    const signing = status === 'sinalizando';
    el.librasBarra.classList.toggle('ativo', signing);
    el.librasBarra.style.setProperty('--progresso', String(signing ? signingFraction(progress) : 0));
  };

  // Pede ao avatar o trecho atual (o destacado na transcrição) e acompanha o pedido até o avatar terminar.
  // O VLibras abre sozinho, se estiver fechado, e só aceita o texto depois de iniciar, então o pedido espera e, sem resposta, se repete (veja requestSigning).
  async function signCurrent() {
    if (!state.opened) return;
    // Com o vídeo esperando o avatar no revezamento, o botão repete o trecho que está parado e o vídeo segue quando o avatar terminar.
    if (relay.step != null) {
      relayStep(relay.step);
      return;
    }
    if (state.active < 0) {
      state.signing += 1;
      showLibras('sem-trecho');
      return;
    }
    // Valida o trecho. O texto vai ao avatar pela API do widget e, no plano B, o parágrafo é selecionado e clicado.
    const { index, text } = prepareSegmentForSigning(state.opened.transcript, state.active);
    const time = formatClock(state.opened.transcript.segments[index].start);
    const element = el.trechos.children[index].querySelector('.texto');
    state.signing += 1;
    const request = state.signing;
    await requestSigning({ avatar, element, text, isCancelled: () => request !== state.signing, onStatus: (status, progress) => showLibras(status, time, progress) });
  }

  el.libras.addEventListener('click', signCurrent);

  // ---------- Libras trecho a trecho ----------

  // Pede ao avatar o trecho em que o vídeo parou e, quando o avatar termina, põe o vídeo para tocar.
  // Se o avatar não termina (sem resposta, painel fechado, sem a API do widget), o revezamento se desliga e o vídeo fica parado, em vez de repetir a falha a cada trecho.
  async function relayStep(index) {
    const transcript = state.opened.transcript;
    const time = formatClock(transcript.segments[index].start);
    const element = el.trechos.children[index]?.querySelector('.texto') ?? null;
    relay.lastIndex = index;
    relay.step = index;
    state.signing += 1;
    const request = state.signing;
    let result;
    try {
      result = await relaySegment({ transcript, index, avatar, element, isCancelled: () => request !== state.signing, onStatus: (status, progress) => showLibras(status, time, progress, { relayed: true }) });
    } catch {
      result = { resume: false, reason: 'sem-resposta' };
    }
    // Outro pedido tomou o lugar deste (a pessoa tocou o vídeo, escolheu outro trecho ou repetiu este), e é ele quem decide o que vem a seguir.
    if (request !== state.signing) return;
    relay.step = null;
    if (result.resume) {
      el.video.play().catch(() => announce('Não foi possível seguir o vídeo. Use o botão de reprodução.'));
      return;
    }
    setRelay(false, { silent: true });
    el.librasBarra.classList.remove('ativo');
    el.librasEstado.textContent = relayStoppedMessage(result.reason, { time });
  }

  // Cancela o trecho que o avatar estava sinalizando com o vídeo parado, sem mexer no vídeo nem no avatar (o widget não tem como parar só o trecho).
  function cancelRelayStep() {
    if (relay.step == null) return;
    state.signing += 1;
    relay.step = null;
    el.librasBarra.classList.remove('ativo');
  }

  // O vídeo só para no fim de um trecho se alguém marcou onde. Com o revezamento ligado e o vídeo tocando, o fim do trecho que está sendo falado é marcado aqui.
  function armRelayStop() {
    if (!relay.on || !state.opened || state.pauseAt != null || el.video.paused || relay.step != null) return;
    const stop = nextRelayStop(state.opened.transcript, el.video.currentTime, relay.lastIndex);
    if (!stop) return;
    state.pauseAt = stop.pauseAt;
    state.pauseIndex = stop.index;
    state.pauseByRelay = true;
    window.requestAnimationFrame(watchPause);
  }

  // `silent` é para quando o revezamento desliga sozinho e já explicou o motivo.
  function setRelay(on, { silent = false } = {}) {
    relay.on = on;
    el.revezamento.checked = on;
    relay.lastIndex = null;
    if (!on) {
      cancelRelayStep();
      // A parada que o próprio revezamento marcou sai junto com ele, senão o vídeo ainda pararia uma vez no fim do trecho. A do ajuste "Pausar no fim do trecho" fica.
      if (state.pauseByRelay) {
        state.pauseAt = null;
        state.pauseIndex = null;
        state.pauseByRelay = false;
      }
      if (!silent) showLibras('revezamento-desligado');
      return;
    }
    showLibras('revezamento-ligado');
    // O avatar demora a iniciar na primeira vez (de uns 8 s a mais de 40 s), então o painel abre agora, e não no fim do primeiro trecho, com o vídeo parado esperando.
    if (avatar.isReady() && !avatar.panelState().open) avatar.openPanel();
    armRelayStop();
  }

  el.revezamento.addEventListener('change', () => setRelay(el.revezamento.checked));

  el.trechos.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-acao="ir"]');
    if (!button || !state.opened) return;
    goTo(Number(button.closest('li').dataset.index));
  });

  el.video.addEventListener('timeupdate', () => {
    if (state.pauseAt != null && el.video.currentTime >= state.pauseAt - 0.05) stopAtEnd();
    syncActive();
    armRelayStop();
  });

  el.video.addEventListener('seeked', () => {
    if (state.ownSeek) {
      state.ownSeek = false;
      return;
    }
    // A pessoa mexeu na barra do vídeo: a transcrição vai para onde o vídeo está, toque ele ou não.
    state.pauseAt = null;
    state.pauseIndex = null;
    state.pauseByRelay = false;
    cancelRelayStep();
    relay.lastIndex = null;
    syncActive({ force: true });
  });

  // Tocar o vídeo enquanto ele espera o avatar é a pessoa dizendo para seguir: o avatar deixa de ser esperado.
  // O play que o próprio revezamento dá, quando o avatar termina, não passa por aqui, porque o trecho já foi encerrado antes.
  el.video.addEventListener('play', () => {
    if (relay.step != null) {
      cancelRelayStep();
      showLibras('revezamento-seguiu');
    }
    armRelayStop();
  });

  el.video.addEventListener('error', () => showNotice('video', 'Não foi possível carregar o vídeo. Verifique a conexão e tente de novo.'));

  // ---------- Avatar e versão ----------

  // O painel do avatar também fica fixo à direita e cobre o texto, então a página reserva a largura que ele ocupa (veja --avatar-largura no CSS).
  avatar.observePanel((width) => root.style.setProperty('--avatar-largura', `${width}px`));

  avatar.load().then(({ ready }) => {
    if (!ready) {
      showNotice('avatar', 'O VLibras não carregou (pode ser a conexão ou um bloqueio). O vídeo e a transcrição continuam funcionando.');
      return;
    }
    // O botão do VLibras fica fixo à direita da tela, então reservamos espaço para ele não cobrir o texto.
    root.classList.add('com-vlibras');
    el.pularVlibras.hidden = false;
  });

  // O botão do VLibras é o último da ordem do Tab, então este atalho do começo da página leva o foco até ele.
  el.pularVlibras.addEventListener('click', (event) => {
    event.preventDefault();
    if (!avatar.focusButton()) announce('O botão do VLibras ainda não está disponível. Tente de novo em instantes.');
  });

  fetch(new URL('version.json', document.baseURI), { cache: 'no-store' })
    .then((response) => (response.ok ? response.json() : null))
    .then((info) => {
      if (!info?.version) return;
      const date = formatDate(info.date);
      el.versao.textContent = `versão ${info.version}${date ? `, publicada em ${date}` : ''}`;
    })
    .catch(() => {});

  // ---------- Início ----------

  applyPreferences();
  (async () => {
    try {
      const items = await listLearningObjects({ repository }, { language });
      if (items.length === 0) {
        setStatus('Nenhum vídeo disponível.', { error: true });
        return;
      }
      renderGallery(items);
      await select(items[0].id);
    } catch (error) {
      setStatus(error?.message ?? 'Ocorreu um erro inesperado.', { error: true });
    }
  })();
}
