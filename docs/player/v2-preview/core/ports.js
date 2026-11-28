// Interfaces dos gateways (portas do núcleo).
// O núcleo só conhece estas interfaces. Quem as implementa fica em src/adapters.

/**
 * Repositório de objetos de aprendizagem (IRep na tese).
 * - list(): vídeos disponíveis, sem a transcrição carregada.
 * - getById(id, language): o vídeo com a transcrição já carregada.
 */
export const LEARNING_OBJECT_REPOSITORY = ['list', 'getById'];

/**
 * Reconhecimento de fala (IS2T na tese).
 * - transcribe({ audio, language }): devolve { segments: [{ start, end, text }] }.
 */
export const SPEECH_TO_TEXT = ['transcribe'];

/**
 * Avatar de Libras (extensão proposta; ver DECISIONS.md).
 * - load(): prepara o avatar e devolve { ready: boolean, reason?: string }.
 * - isReady(): informa se o avatar está disponível.
 */
export const SIGN_AVATAR = ['load', 'isReady'];

/**
 * Garante, na hora de montar a aplicação, que a implementação cumpre a interface.
 * @param {string} name
 * @param {object} implementation
 * @param {string[]} methods
 */
export function assertPort(name, implementation, methods) {
  for (const method of methods) {
    if (typeof implementation?.[method] !== 'function') {
      throw new TypeError(`${name} precisa implementar ${method}().`);
    }
  }
}
