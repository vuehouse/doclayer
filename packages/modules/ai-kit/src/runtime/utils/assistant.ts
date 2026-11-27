import { utilMDtoHAST, useURLResolver } from '#imports';

import type { AssistantOutput } from '@vuehouse/dl/types';
import type { ChatMessageEntity } from '@vuehouse/dl-ai-kit/types';

/**
 * Handles the assistant answer.
 *
 * @async
 * @param answer - Assistant answer.
 * @returns HAST (Comark) of the assistant answer.
 */
export async function handleAssistantAnswer(
  answer: AssistantOutput[number]['answer'],
): Promise<ReturnType<typeof utilMDtoHAST>> {
  const cleanedAnswer = handleAssistantAnswerCleaning(answer ?? '');
  return await utilMDtoHAST(cleanedAnswer, {
    toMinimark: true,
    withComponents: true,
  });
}
/**
 * Handles the source path of the assistant result.
 *
 * @param result - Assistant result object.
 * @returns - Source path object.
 *
 * TODO: reuse it for both components (Chat and Search), from core package.
 */
export function handleAssistantSourcePath(result: ChatMessageEntity): {
  paths: { path: string; label: string }[] | undefined;
} {
  return {
    paths:
      result.meta?.paths?.length && result.meta.confidence !== 'low'
        ? result.meta.paths.map((path: string) => ({
            label: path.replace(/\/#/g, '#').slice(1),
            path: useURLResolver(path),
          }))
        : undefined,
  };
}
/**
 * Cleans the assistant answer string from HTML entities.
 *
 * @param answer - Assistant answer string.
 * @returns - Cleaned answer string.
 *
 * TODO: reuse it for both components (Chat and Search)
 */
export function handleAssistantAnswerCleaning(answer: string): string {
  return answer
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'");
}
