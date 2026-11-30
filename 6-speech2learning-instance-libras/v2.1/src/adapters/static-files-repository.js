import { createLearningObject, createTranscript, localizationFor } from '../core/entities.js';
import { parseGlossary } from './glossary.js';
import { parseVtt } from './vtt.js';

export class RepositoryError extends Error {
  /** @param {string} message @param {'REDE'|'NAO_ENCONTRADO'|'FORMATO'} code */
  constructor(message, code) {
    super(message);
    this.name = 'RepositoryError';
    this.code = code;
  }
}

/**
 * Repositório de vídeos feito só de arquivos estáticos, como os do GitHub Pages.
 *
 * O catálogo é um JSON com a lista de contratos: { "contracts": ["mockV2.json"] }.
 * Cada contrato segue o mesmo formato que o player v1 já usa (docs/api/mockV2.json): id, url e metadata.localizations[idioma] com name, description e subtitleUrl.
 * Endereços relativos são resolvidos a partir do arquivo em que aparecem.
 * Opcional: transcriptVersion no idioma (v0, v1, ...), e sem ele a transcrição é v0.
 * Opcional: glossaryUrl no idioma, com o glossário do vídeo (veja parseGlossary). Um glossário ausente ou inválido não impede o vídeo de abrir: o vídeo fica sem glossário, e o conferidor de conteúdo (tools/check-content.mjs) é quem avisa.
 */
export class StaticFilesRepository {
  #catalogUrl;
  #fetch;
  #items = null;

  /**
   * @param {{ catalogUrl: string | URL, fetchFn?: typeof fetch }} options
   */
  constructor({ catalogUrl, fetchFn = (...args) => fetch(...args) }) {
    this.#catalogUrl = new URL(catalogUrl);
    this.#fetch = fetchFn;
  }

  async #request(url) {
    let response;
    try {
      response = await this.#fetch(url);
    } catch {
      throw new RepositoryError('Não foi possível acessar os arquivos do vídeo. Verifique a conexão.', 'REDE');
    }
    if (response.status === 404) throw new RepositoryError('Um arquivo do vídeo não foi encontrado.', 'NAO_ENCONTRADO');
    if (!response.ok) throw new RepositoryError(`O servidor respondeu com erro (${response.status}).`, 'REDE');
    return response;
  }

  async #json(url) {
    const response = await this.#request(url);
    try {
      return await response.json();
    } catch {
      throw new RepositoryError('Um arquivo de dados do vídeo está em formato inválido.', 'FORMATO');
    }
  }

  /** @returns {Promise<Array<import('../core/entities.js').LearningObject>>} */
  async list() {
    if (this.#items) return this.#items;
    const catalog = await this.#json(this.#catalogUrl);
    if (!Array.isArray(catalog?.contracts)) throw new RepositoryError('O catálogo de vídeos está em formato inválido.', 'FORMATO');

    this.#items = await Promise.all(
      catalog.contracts.map(async (relative) => {
        const contractUrl = new URL(relative, this.#catalogUrl);
        return this.#toLearningObject(await this.#json(contractUrl), contractUrl);
      }),
    );
    return this.#items;
  }

  #toLearningObject(contract, contractUrl) {
    const resolve = (value) => (value ? new URL(value, contractUrl).href : value);
    const localizations = {};
    for (const [tag, data] of Object.entries(contract?.metadata?.localizations ?? {})) {
      localizations[tag] = { ...data, subtitleUrl: resolve(data.subtitleUrl), transcriptUrl: resolve(data.transcriptUrl), glossaryUrl: resolve(data.glossaryUrl) };
    }
    try {
      return createLearningObject({ id: contract.id, videoUrl: resolve(contract.url), originalLanguage: contract.metadata?.originalLanguage, localizations });
    } catch (error) {
      throw new RepositoryError(error.message, 'FORMATO');
    }
  }

  /**
   * @param {string} id
   * @param {string} language
   * @returns {Promise<import('../core/entities.js').LearningObject>}
   */
  async getById(id, language) {
    const items = await this.list();
    const object = items.find((item) => item.id === id);
    if (!object) throw new RepositoryError(`O vídeo ${id} não está no catálogo.`, 'NAO_ENCONTRADO');

    const localization = localizationFor(object, language);
    if (!localization.subtitleUrl) throw new RepositoryError('Este vídeo não tem arquivo de legenda neste idioma.', 'NAO_ENCONTRADO');

    const response = await this.#request(localization.subtitleUrl);
    const segments = parseVtt(await response.text());
    let transcript;
    try {
      transcript = createTranscript({ language: localization.language, version: localization.transcriptVersion ?? 'v0', segments });
    } catch (error) {
      throw new RepositoryError(`A legenda não pôde ser lida: ${error.message}`, 'FORMATO');
    }
    return createLearningObject({ ...object, transcript, glossary: await this.#glossary(localization.glossaryUrl) });
  }

  /** O glossário do vídeo, ou null se o vídeo não tem um ou se o arquivo não pôde ser lido. */
  async #glossary(url) {
    if (!url) return null;
    try {
      return parseGlossary(await (await this.#request(url)).json());
    } catch {
      return null;
    }
  }
}
