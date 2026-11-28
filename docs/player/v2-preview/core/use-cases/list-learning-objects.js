import { localizationFor } from '../entities.js';
import { assertPort, LEARNING_OBJECT_REPOSITORY } from '../ports.js';

/**
 * Lista os vídeos disponíveis, já no idioma pedido.
 * @param {{ repository: import('../ports.js').LEARNING_OBJECT_REPOSITORY }} deps
 * @param {{ language?: string }} [input]
 * @returns {Promise<Array<{ id: string, title: string, description: string, language: string }>>}
 */
export async function listLearningObjects({ repository }, { language = 'pt-BR' } = {}) {
  assertPort('LearningObjectRepository', repository, LEARNING_OBJECT_REPOSITORY);
  const objects = await repository.list();
  return objects.map((object) => {
    const localization = localizationFor(object, language);
    return {
      id: object.id,
      title: localization.name,
      description: localization.description,
      language: localization.language,
    };
  });
}
