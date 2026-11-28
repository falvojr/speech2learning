import { createTranscript } from '../entities.js';
import { assertPort, SPEECH_TO_TEXT } from '../ports.js';

/**
 * Cria a transcrição automática (versão v0) de um áudio.
 * Roda na preparação do conteúdo, não durante o uso do player.
 * @param {{ speechToText: object }} deps
 * @param {{ audio: unknown, language: string }} input
 */
export async function createTranscriptFromAudio({ speechToText }, { audio, language }) {
  assertPort('SpeechToText', speechToText, SPEECH_TO_TEXT);
  const { segments } = await speechToText.transcribe({ audio, language });
  return createTranscript({ language, version: 'v0', segments });
}
