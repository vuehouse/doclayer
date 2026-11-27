/// CAUTION: CLIENT SIDE ONLY
/// This file resolves client-side logic, it's not a part of the backend module generation.
/// It will be injected into the final statically generated app.

/// For user convenience outside the function prompts are named as "question" or "questions".

import { isRef, toValue } from 'vue';
import { callAssistantAdapter, callDoclayerModel, getDataAssets } from '../api';
import { useOptions } from '../composables/useOptions';
import { AI_STATUS_COOKIE_NAME, loggerTag } from '../static';
import { postProcessor, readCookie, resolveError, stripMetaTags, useLogger } from '../utils';
import { chunkContent, normalizeVector, runCosine } from './algo';
import { extractCrefs, resolveCrefs } from './code';
import { buildPageContextDump, extractContext } from './context';
import { extractorConfig } from './embed';
import { initializePipeline } from './pipeline';

import type { AssistantOptions, AssistantOutput, ContextMeta, PromptConfidence } from '@vuehouse/dl-search/types';
import type { QuestionAnsweringOutput } from '@huggingface/transformers';
import type { AssistantSession } from '@vuehouse/dl-ai-kit';
import type { ShallowRef } from 'vue';
import type { ChunkEmbeddings } from './context';

/** On-disk / fetched map of page chunk keys to float embedding vectors (cosine-normalized at build time). */
export type StoredContentEmbeddings = Record<string, number[]>;

/**
 * Resolves prompt about the content. It uses the AI Assistant to answer prompts.
 *
 * @async
 * @param prompt - Prompt to resolve.
 * @param session - Optional chat session for follow-up retrieval.
 * @returns Array of best matching (ranked) answers.
 * @knipignore
 */
export async function resolvePrompt(
  prompt: string | ShallowRef<string>,
  // TODO: build session handler
  session?: AssistantSession,
): Promise<AssistantOutput | void> {
  const logger = useLogger();
  // Collect module options
  const moduleOptions = toValue(useOptions())!;
  const contextTopK: AssistantOptions['contextTopK'] = moduleOptions.assistant?.contextTopK || 3;
  const contentTopK: AssistantOptions['contentTopK'] = moduleOptions.assistant?.contentTopK || 3;
  // Get assistant status from the cookie
  const assistantStatus = readCookie(AI_STATUS_COOKIE_NAME);
  if (!assistantStatus || assistantStatus !== 'finished') {
    return logger.warn(`${loggerTag}Looks like the preparation process is not finished yet, or was rejected.`);
  }
  // Try to generate prompt embeddings, and final answer on top of it
  try {
    // Load session along with the handlers
    const aiKit = await import('@vuehouse/dl-ai-kit/exports');
    const resolvedSession = session &&
      aiKit.useAssistantSession && {
        ...aiKit.useAssistantSession(),
        ...aiKit.useAssistantDigest(),
        ...(session || {}),
      };
    // Get data (locally, fetching from the `public` location)
    // WARNING: Don't change the order of this tuple items, it's built on top of fetching promise array.
    //          Swapping data sources will lead to wrong interpretation.
    const [$content, $embeddings] = await getDataAssets(moduleOptions.debug);
    // Initialize transformer pipelines
    const { extractor: extractorInit, generator: generatorInit } = initializePipeline(moduleOptions.assistant);
    const extractor = await extractorInit();
    // Define session artifacts
    const priorContextDump = resolvedSession?.priorContext ?? '';
    const currentPrompt = isRef(prompt) ? toValue(prompt) : prompt;
    const priorPrompts = resolvedSession?.priorPrompts ?? [];
    const retrievalPrompt = resolvedSession?.buildRetrievalPrompt(currentPrompt, resolvedSession) || currentPrompt;
    const generationPrompt = resolvedSession?.buildGenerationPrompt(currentPrompt, resolvedSession) || currentPrompt;
    const contentEmbeddings = (await $embeddings!.json()) as StoredContentEmbeddings;
    const promptEmbedding = await extractor(retrievalPrompt, extractorConfig);
    // Set initial response (model answer output) [array]
    let output: QuestionAnsweringOutput[] = [{ answer: '', score: 0 }];
    // Retrieve the most matching content against the prompt
    // Phase 1: Coarse retrieval (cosine over stored float embeddings)
    const distilledContentEmbeddings = Object.keys(contentEmbeddings)
      .map((key) => ({
        key,
        score: runCosine(normalizeVector(promptEmbedding.data), contentEmbeddings[key]!),
      }))
      .sort((a, b) => b.score - a.score)
      // CAUTION: Don't remove limiting as the full search results might be very performance-intensive.
      .slice(0, contentTopK);
    // Phase 2: Fine re-ranking (cosine over per-chunk float embeddings)a
    const content = await $content!.json();
    const chunkedContentEmbeddings: ChunkEmbeddings = [];
    await Promise.all(
      distilledContentEmbeddings.map(async ({ key }) => {
        const { resolvedContent, chunkedContent } = chunkContent(content, key);
        const targetContentChunks = moduleOptions.assistant?.preciseContext ? chunkedContent : [resolvedContent!];
        await Promise.all(
          targetContentChunks.map(async (chunk) => {
            const output = await extractor(chunk, extractorConfig);
            chunkedContentEmbeddings.push({ text: chunk, embedding: normalizeVector(output.data), sourceKey: key });
          }),
        );
      }),
    );
    let resolvedContext = extractContext(chunkedContentEmbeddings, contextTopK);
    let rankedContentEmbeddings: ChunkEmbeddings | undefined = undefined;
    if (moduleOptions.assistant?.preciseContext) {
      rankedContentEmbeddings = chunkedContentEmbeddings
        .map((embedding) => ({
          ...embedding,
          score: runCosine(embedding.embedding, promptEmbedding.data),
        }))
        .sort((a, b) => b.score - a.score);
      resolvedContext = extractContext(rankedContentEmbeddings, contextTopK);
    }
    let contextChunks: string[] = resolvedContext;
    const retrievalEmbeddings = rankedContentEmbeddings || chunkedContentEmbeddings;
    // `page`: rank by section, deliver full pages. `section`: ranked chunks only (legacy).
    const resolvedPaths: string[] = [...new Set(retrievalEmbeddings.map((page) => page.sourceKey))];
    if ((moduleOptions.assistant?.extractContextFrom ?? 'section') === 'page') {
      const { contextDump: pageContextDump } = buildPageContextDump(
        content,
        distilledContentEmbeddings.map(({ key }) => key),
      );
      if (pageContextDump) contextChunks = [pageContextDump];
    }
    const contextDump = stripMetaTags(
      resolvedSession
        ? resolvedSession.resolveContextDump(
            resolvedSession.shouldMergePriorContext(resolvedSession, currentPrompt)
              ? resolvedSession!.priorContext!
              : '',
            contextChunks,
          )
        : contextChunks.join('\n\n'),
    );
    const contextMeta: ContextMeta = {
      contextDump,
      paths: resolvedPaths,
      cref: moduleOptions.assistant?.extractCodeFrom === 'context' ? extractCrefs(contextDump) : [],
      ...(resolvedSession
        ? {
            topicShift: resolvedSession.detectTopicShift(currentPrompt, priorPrompts, priorContextDump),
            retrievalPrompt,
            generationPrompt,
          }
        : {}),
    };
    const contextMetaCodeSet: Set<string> = new Set();
    const crefResolver = resolveCrefs(contextMeta, contextMetaCodeSet);
    const scoreResolver = (score: number | undefined, confidence: PromptConfidence | undefined) =>
      score || (confidence && (confidence === 'high' || confidence === 'medium' || confidence === 'cref_only') ? 1 : 0);
    // Resolve prompt answering model behavior
    switch (moduleOptions.assistant?.model?.type) {
      case 'local':
        const answerCount = moduleOptions.assistant.model.config?.answerCount || 1;
        if (moduleOptions.assistant.model.config?.modelProcessedAnswer) {
          const generator = await generatorInit();
          const answer = await generator(generationPrompt, contextDump, {
            top_k: answerCount,
          });
          output = (Array.isArray(answer) ? answer : [answer]).map((item) => ({
            ...item,
            answer: typeof item.answer === 'string' ? postProcessor(item.answer, { code: false }) : item.answer,
          }));
        } else {
          output = resolvedContext
            .flatMap((answer, index) => ({
              answer: postProcessor(answer, { code: false }),
              score: 0.5 - index * 0.1,
            }))
            .slice(0, answerCount) as QuestionAnsweringOutput[];
        }
        if (moduleOptions.assistant.model.config?.extractRichestAnswer) {
          // Find the answer with the maximum length in a single pass
          output = [
            output.reduce((max, item) => (item.answer.length > max.answer.length ? item : max), {
              answer: '',
              score: 0,
            }),
          ];
        }
        break;
      case 'dl': // DocLayer model resolving
        if (!moduleOptions.assistant?.model?.config) {
          throw new Error(`${loggerTag}Remote model configuration is not set`);
        }
        const dlResponse = await callDoclayerModel(moduleOptions.assistant.model.config, currentPrompt, {
          priorContext: contextDump,
          priorPrompts,
          digest: resolvedSession?.digest || '',
        });
        if (moduleOptions.assistant?.extractCodeFrom === 'answer') await crefResolver.fromRemoteModel(dlResponse);
        contextMeta.confidence = dlResponse.confidence;
        output = [
          {
            answer: dlResponse.answer || '',
            score: scoreResolver(dlResponse.score, dlResponse.confidence),
          },
        ];
        contextMeta.digest =
          aiKit
            .useAssistantDigest?.()
            .updateDigest(resolvedSession?.digest || '', dlResponse.answer, contextMeta.topicShift) || '';
        break;
      case 'remote':
        const remoteResponse = await callAssistantAdapter(generationPrompt, contextDump);
        if (moduleOptions.assistant?.extractCodeFrom === 'answer') await crefResolver.fromRemoteModel(remoteResponse);
        contextMeta.confidence = remoteResponse.confidence;
        output = [
          {
            answer: remoteResponse.answer || '',
            score: scoreResolver(remoteResponse.score, remoteResponse.confidence),
          },
        ];
        break;
      case 'custom':
        // Custom model setup
        // const generator = await pipeline('question-answering', 'model-name', {
        //   device: 'webgpu',
        // });
        break;
      default:
        throw new Error(`Unknown or missing model type`);
    }
    // Log debug information
    if (moduleOptions.debug?.assistant) {
      logger.info(`${loggerTag}Resolved context:`, {
        context: resolvedContext,
        meta: contextMeta,
      });
      logger.info(
        `${loggerTag}Resolved prompt:`,
        {
          current: currentPrompt,
          retrieval: retrievalPrompt,
          generation: generationPrompt,
        },
        '\n',
        output,
      );
    }
    // Resolve topic shift on top of the confidence, shouldn't be marked as the confidence is low.
    if (contextMeta.topicShift && contextMeta.confidence === 'low') contextMeta.topicShift = false;
    // Resolve code refs
    // Don't add code blocks to the response if the answer is not confident
    if (output.some((item) => item.score === 1) && contextMeta.cref.length !== 0) await crefResolver.fromLocalModel();
    // Return the final answer array
    return output.map((item) => ({ ...item, meta: contextMeta }));
  } catch (error) {
    logger.warn(`${loggerTag}Error while resolving question |`, resolveError(error));
    return [{ answer: null, score: 0, meta: undefined }];
  }
}
