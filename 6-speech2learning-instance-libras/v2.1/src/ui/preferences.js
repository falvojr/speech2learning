// Preferências de leitura da pessoa. Ficam só no navegador dela (localStorage) e o player
// funciona normalmente se o armazenamento estiver bloqueado.

const KEY = 's2l:v2.1:preferencias';
export const SCALE_MIN = 0.875;
export const SCALE_MAX = 1.5;
export const SCALE_STEP = 0.125;

const DEFAULTS = { textScale: 1, highContrast: null, follow: true, pauseAtEnd: true, captions: false };

/** @param {Window} win */
export function loadPreferences(win) {
  let saved = {};
  try {
    saved = JSON.parse(win.localStorage.getItem(KEY) ?? '{}') ?? {};
  } catch {
    saved = {};
  }
  const prefs = { ...DEFAULTS };
  if (typeof saved.textScale === 'number') {
    prefs.textScale = Math.min(SCALE_MAX, Math.max(SCALE_MIN, saved.textScale));
  }
  for (const key of ['highContrast', 'follow', 'pauseAtEnd', 'captions']) {
    if (typeof saved[key] === 'boolean') prefs[key] = saved[key];
  }
  if (prefs.highContrast === null) {
    prefs.highContrast = Boolean(win.matchMedia?.('(prefers-contrast: more)').matches);
  }
  return prefs;
}

/** @param {Window} win @param {object} prefs */
export function savePreferences(win, prefs) {
  try {
    win.localStorage.setItem(KEY, JSON.stringify(prefs));
  } catch {
    // Sem armazenamento: tudo bem, a preferência vale só nesta visita.
  }
}
