import { DomainError, localizationFor } from '../entities.js';
import { assertPort, LEARNING_OBJECT_REPOSITORY } from '../ports.js';

/**
 * Abre um vídeo com a transcrição pronta para leitura e, se o vídeo tiver, o glossário (uma lista vazia se não tiver).
 * @param {{ repository: object }} deps
 * @param {{ id: string, language?: string }} input
 */
export async function openLearningObject({ repository }, { id, language = 'pt-BR' }) {
  assertPort('LearningObjectRepository', repository, LEARNING_OBJECT_REPOSITORY);
  const object = await repository.getById(id, language);
  if (!object?.transcript?.segments?.length) throw new DomainError('Este vídeo ainda não tem transcrição.', 'SEM_TRANSCRICAO');

  const localization = localizationFor(object, language);
  return {
    object,
    title: localization.name,
    description: localization.description,
    transcript: object.transcript,
    subtitleUrl: localization.subtitleUrl,
    glossary: object.glossary?.terms ?? [],
    language: object.transcript.language,
  };
}
