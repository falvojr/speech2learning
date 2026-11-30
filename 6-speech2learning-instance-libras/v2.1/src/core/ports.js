// Interfaces dos gateways (portas do núcleo).
// O núcleo só conhece estas interfaces, e quem as implementa fica em src/adapters.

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
 * Avatar de Libras (extensão proposta, ver DECISIONS.md).
 * - load(): prepara o avatar e devolve { ready: boolean, reason?: string }.
 * - isReady(): informa se o avatar está disponível.
 * - sign(target): pede ao avatar que sinalize o texto de target, que é o que o adaptador precisa para achar o texto na página. Devolve se o pedido foi enviado.
 * - observePanel(onChange): avisa a largura que o avatar ocupa na tela (0 se estiver fechado) e devolve uma função que encerra a observação.
 * - focusButton(): leva o foco do teclado ao botão que abre o avatar e devolve se conseguiu.
 * - openPanel(): abre o painel do avatar, se ele estiver fechado, e devolve se fez o pedido.
 * - panelState(): devolve { open, starting, ageMs }: se o painel está aberto na tela, se ele ainda mostra que está iniciando, e há quantos milissegundos ele está aberto (null se estiver fechado).
 * - onTranslation(callback): avisa, com { url, status }, cada vez que o avatar pede uma tradução, e devolve uma função que encerra a escuta.
 * - apiState(): devolve { status, translating, count, max, gloss } pela API que o widget publica depois de carregar o player, ou null se ela ainda não existe (ou não existe nessa versão do widget). `gloss` é a glosa do último texto recebido.
 * - playViaApi(text): manda o texto ao avatar pela API e devolve se a chamada funcionou. É a primeira escolha, e sign(target) é o plano B.
 */
export const SIGN_AVATAR = ['load', 'isReady', 'sign', 'observePanel', 'focusButton', 'openPanel', 'panelState', 'onTranslation', 'apiState', 'playViaApi'];

/**
 * Garante, na hora de montar a aplicação, que a implementação cumpre a interface.
 * @param {string} name
 * @param {object} implementation
 * @param {string[]} methods
 */
export function assertPort(name, implementation, methods) {
  for (const method of methods) {
    if (typeof implementation?.[method] !== 'function') throw new TypeError(`${name} precisa implementar ${method}().`);
  }
}
