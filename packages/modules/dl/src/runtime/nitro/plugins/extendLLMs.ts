import { queryCollection } from '#imports';
import { useDlSearchSummary } from '@vuehouse/dl-search/exports';
import { utilCastItem, utilCollectionList, utilLogger } from '@vuehouse/dl/exports';
import { utilSafeImport } from '@vuehouse/dl/exports/server';
import { defu } from 'defu';
import { defineNitroPlugin, useRuntimeConfig } from 'nitropack/runtime';
import { readFile, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';

import type { AppConfig, InitialAppConfig, Module, RuntimeConfig } from '@vuehouse/dl/types';
import type { ModuleOptions as LLMOptions } from 'nuxt-llms';

/** Summarizer returned by `useDlSearchSummary`. */
type SearchSummarizer = ((text: string) => Promise<string | undefined>) | undefined;

export default defineNitroPlugin((nitro) => {
  // Registered on the first generate call so it runs after `@nuxt/content` appends one section per collection.
  nitro.hooks.hook('llms:generate', async (event, options: LLMOptions) => {
    const runtimeConfig = utilCastItem<RuntimeConfig>(useRuntimeConfig());
    const appPath = process.cwd(); // Don't use local path resolution, only Node API is allowed.
    const doclayerDataPath = join(appPath, '.nuxt', 'doclayer');
    const publicDataPath = join(appPath, 'public', '.doclayer', 'data');
    // Get configs
    const { default: appConfig } = await utilSafeImport<Module<InitialAppConfig>>(
      join(appPath, 'app', 'app.config.ts'),
      { ts: true },
    );
    const internalAppConfig = await utilSafeImport<{ config: AppConfig['dl'] }>(
      // TODO [next]: resolve for the dev mode - should use the ts file, if possible.
      join(doclayerDataPath, `app.client.js`),
    );
    // Check if the llms.txt sections are cached, only for AI-based summaries.
    const llmsFilename = 'llms.json';
    const llmsFileExists = await stat(join(doclayerDataPath, llmsFilename))
      .then((stats) => stats.isFile())
      .catch(() => false);
    // Set initial data (use custom `app.config.ts` injection)
    const { domain, title, description, sections, notes } =
      (defu(appConfig?.dl?.llms || {}, internalAppConfig?.config?.llms) as LLMOptions) || {};
    options.domain = domain;
    options.title = title;
    options.description = description;
    options.notes && (options.notes = [...(options.notes || []), ...(notes || [])]);
    // Build sections
    if (options.sections && options.sections.length !== 0) {
      options.sections = [...options.sections, ...sections];
    } else if (llmsFileExists) {
      utilLogger.info('Using cached llms.txt sections data. To rebuild the data, use "pnpm prepare".');
      options.sections = (await jsonReader<typeof options.sections>(doclayerDataPath, llmsFilename)) || [];
    } else if (!sections || typeof sections === 'undefined') {
      options.sections = [];
      const [contentIndex, pathMap] = await Promise.all([
        jsonReader<Record<string, string>>(publicDataPath, '_content.json.gz'),
        jsonReader<{ $: string }>(doclayerDataPath, 'path-map.json'),
      ]);
      // Try to build sections on top of user's content
      try {
        // Initialize AI Summarizer
        let summarizer: SearchSummarizer;
        if (runtimeConfig.dl.experimental?.llmSummary) {
          summarizer = await useDlSearchSummary();
          utilLogger.info('Building llms.txt sections data with AI-based summaries...');
        }
        if (contentIndex) {
          for (const collection of utilCollectionList(pathMap || { $: '' })) {
            // @ts-ignore :: server-based method used with a different definition of the collection type
            const content = queryCollection(event, collection)
              .select('path', 'title', 'description')
              .where('path', 'NOT LIKE', '%/.navigation');
            for (const { title, description, path } of await content.all()) {
              const matchedPaths = [];
              for (const [fullPath, value] of Object.entries(contentIndex).filter(
                // Split path from the hash fragment
                ([entryPath]) => path === entryPath?.split('#').at(0)?.replace(/\/+$/, '') || '',
              )) {
                const [entryPath, heading] = fullPath!.split('#');
                let resolvedDescription: string | undefined;
                // Run AI-powered summary if enabled
                if (runtimeConfig.dl.experimental?.llmSummary && summarizer) {
                  try {
                    resolvedDescription = await summarizer(
                      value.replace(
                        // TODO: reuse global meta regex handler to remove it from the content
                        /^\[meta:(?:[a-zA-Z0-9_-]+="[^"]*"(?:\s*(?::|,)\s*[a-zA-Z0-9_-]+="[^"]*")*|\s*)\]\s*/i,
                        '',
                      ),
                    );
                    if (resolvedDescription) utilLogger.info(`llms.txt description summary done for: ${fullPath}`);
                  } catch (error) {
                    utilLogger.warn(`llms.txt summary failed for: ${fullPath} | ${error}`);
                  }
                }
                const resolvedTitle =
                  (() => {
                    // Try to extract the first code identifier (backtick-enclosed) from the description,
                    // use it instead of flat hash used if there's no meta title available.
                    const codeMatch = typeof value === 'string' ? value.match(/^`([^`]+)`/) : null;
                    if (codeMatch && codeMatch.at(1)) return codeMatch.at(1);
                    // Title from `[meta:title="..."]`, ignoring any extra dynamic attributes
                    // e.g. `:foo="bar"`, `,foo="bar"`, etc.
                    const metaTitleMatch =
                      typeof value === 'string'
                        ? value.match(/\[meta:title="([^"]*)"(?:\s*(?::|,)\s*[a-zA-Z0-9_-]+="[^"]*")*\]/i)
                        : null;
                    if (metaTitleMatch && metaTitleMatch.at(1)) return metaTitleMatch.at(1);
                    // Use heading as a fallback
                    return heading;
                  })() || '';
                matchedPaths.push({
                  fullPath: fullPath || '',
                  path: entryPath?.replace(/\/+$/, '') || '',
                  heading: heading?.replace(/#/, '') || '',
                  title: resolvedTitle,
                  description:
                    typeof resolvedDescription === 'string' && resolvedDescription.length !== 0
                      ? normalizeSummary(resolvedDescription)
                      : resolvedTitle,
                });
              }
              if (matchedPaths.length > 1 || (matchedPaths.length === 1 && matchedPaths.at(0)?.heading !== 'top')) {
                options.sections.push({
                  title,
                  description,
                  links: matchedPaths
                    .filter(({ heading }) => heading !== 'top')
                    .map(({ fullPath, title, description }) => ({
                      title,
                      href: fullPath,
                      description: runtimeConfig.dl.experimental?.llmSummary ? description : undefined,
                    })),
                });
              }
            }
          }
          options.sections.push({
            title: '$section-extended',
          });
        }
        // Cache the llms.txt sections data
        if (!llmsFileExists && options.sections.length !== 0) {
          utilLogger.info(`Caching llms.txt sections data...`);
          await writeFile(join(doclayerDataPath, llmsFilename), JSON.stringify(options.sections, null, 2), 'utf-8');
        }
      } catch (error) {
        utilLogger.warn(`Failed to build llms.txt sections | ${error}`);
        options.sections = [];
      }
    }
    // Additional cleanup action after the llms.txt is generated done within the `buildResolve` DocLayer module.
  });
});
/**
 * Reads a JSON file from the given base path.
 *
 * @param basePath - Base path to read the file from.
 * @param file - File to read.
 * @returns Content of the file.
 * @example
 * ```ts
 * const content = await jsonReader<Record<string, string>>('content.json');
 * ```
 */
// TODO: make it global, used from the core package
async function jsonReader<T = unknown>(basePath: string, file: string): Promise<T | undefined> {
  const path = join(basePath, file);
  try {
    if (!file.endsWith('.json.gz')) return JSON.parse(await readFile(path, 'utf-8')) as T;
    const rawContent = await readFile(path); // Buffer, no encoding
    const json = gunzipSync(rawContent).toString('utf8');
    return JSON.parse(json) as T;
  } catch (_error) {
    utilLogger.warn(`Failed to read JSON file: ${path}`);
    return undefined;
  }
}
/**
 * Repairs common tokenizer/summarizer word splits (e.g. "documentati on" -> "documentation").
 *
 * @param summary - Summary to repair.
 * @returns The repaired summary.
 */
function fixSplitSummary(summary: string) {
  return summary.replace(/\b(\w*ti)\s+on\b/gi, '$1on');
}
/**
 * Normalizes the summary text.
 *
 * @param summary - Summary to normalize.
 * @returns The normalized summary.
 */
function normalizeSummary(summary: string) {
  let cleanSummary = summary.replace(/\s+/g, ' ').trim();
  if (!cleanSummary) return '';

  cleanSummary = fixSplitSummary(cleanSummary);
  cleanSummary = cleanSummary.replace(/\uFFFD/g, ''); // remove replacement character (U+FFFD)
  cleanSummary = cleanSummary.replace(/(\w)[\u201C\u201D"]\s*(\w)/g, '$1$2'); // remove quotes and backticks
  cleanSummary = cleanSummary.replace(/(\w)`\s+(\w)/g, '$1$2'); // remove spaces inside backticks
  cleanSummary = cleanSummary.replace(/\s+([.,!?;:])/g, '$1'); // remove spaces before punctuation marks
  cleanSummary = cleanSummary.replace(/,\s*\./g, '.'); // remove trailing comma and period
  cleanSummary = cleanSummary.replace(/,\s*$/g, ''); // remove trailing comma
  let finalSummary = trimSummary(cleanSummary); // trim to the first sentence
  finalSummary = finalSummary.replace(/`\s*([^`]*?)\s*`/g, (_, content: string) => '`' + content.trim() + '`'); // remove spaces inside backticks
  finalSummary = trimSummaryTail(finalSummary); // trim dangling fragments and truncated endings
  if (!finalSummary) return '';
  // return if the summary ends with a punctuation mark
  if (/[.!?]$/.test(finalSummary)) return finalSummary;
  // return if the summary ends with an incomplete tail word
  if (INCOMPLETE_TAIL_WORDS.test(finalSummary.split(/\s+/).pop() || '')) return finalSummary;
  return finalSummary + '.';
}
/**
 * Trims dangling fragments and truncated endings from a summary.
 *
 * @param summary - Summary to trim.
 * @returns The trimmed summary.
 */
function trimSummaryTail(summary: string) {
  let cleanSummary = summary.replace(/\s+/g, ' ').trim();
  if (!cleanSummary) return '';

  cleanSummary = cleanSummary.replace(/,\s*\.\s*$/g, '.'); // remove trailing comma and period
  cleanSummary = cleanSummary.replace(/,\s*$/g, ''); // remove trailing comma
  cleanSummary = cleanSummary.replace(/,\s*[\w-]+,\s*[\w-]+\.\s*$/, '.'); // remove trailing comma and word
  cleanSummary = cleanSummary.replace(/,\s*[\w-]{1,12}\.\s*$/, '.'); // remove trailing comma and word
  cleanSummary = cleanSummary.replace(/\s+[A-Z][a-z]{0,2}\.\s*$/g, '.'); // remove trailing space and abbreviation
  cleanSummary = cleanSummary.replace(/\s+(\w{1,4})\.\s*$/g, (match, word: string) =>
    ALLOWED_ABBREVIATIONS.has(word.toLowerCase()) ? match : '.',
  );
  // Drop one dangling tail word per pass. The word count is the most that can be removed.
  const tailPasses = cleanSummary.split(/\s+/).length;
  for (let pass = 0; pass < tailPasses; pass++) {
    const lastWord = cleanSummary
      .replace(/[.!?]$/, '')
      .trim()
      .split(/\s+/)
      .pop();
    // exclude if the last word is not an incomplete tail word
    if (!lastWord || !INCOMPLETE_TAIL_WORDS.test(lastWord)) break;
    // trim the last word and the preceding space
    const fixedSummary = cleanSummary.replace(/\s+\S+\.?\s*$/, '').trim();
    // exclude if the sentence is not the same as the original sentence
    if (!fixedSummary || fixedSummary === cleanSummary) break;
    cleanSummary = fixedSummary;
  }
  // Add trailing period to the sentence if it doesn't end with a punctuation mark.
  cleanSummary = cleanSummary.replace(/[.!?]+$/, (match) => match.at(0) || '.');
  const trailingWord = cleanSummary.split(/\s+/).pop() || '';
  // Check if the sentence doesn't end with a punctuation mark and the last word is not an incomplete tail word.
  if (cleanSummary && !/[.!?]$/.test(cleanSummary) && !INCOMPLETE_TAIL_WORDS.test(trailingWord)) cleanSummary += '.';
  return cleanSummary;
}
/**
 * Trims the summary to the first sentence.
 *
 * @param summary - Summary to trim to the first sentence.
 * @returns The trimmed summary.
 */
function trimSummary(summary: string) {
  const cleanSentences = summary
    .replace(/\s+/g, ' ')
    .split(/(?<=[.!?])\s+/)
    .map((sentence) => sentence.trim())
    .filter(Boolean);
  cleanSentences.forEach((sentence) => {
    // exclude if the sentence is an object
    if (/^[\w$.]+\s*$/.test(sentence)) return;
    // exclude if the sentence is a word or a word with a space or a dash
    if (/^[\w\s-]+$/.test(sentence) && !/[.!?]$/.test(sentence)) return;
    // exclude if the sentence is a word with a capital letter and a lowercase letter
    if (/^[A-Z][a-z]{0,2}[.!?]?$/.test(sentence)) return;
    return trimSummaryTail(sentence);
  });
  return trimSummaryTail(summary.trim());
}
// Set dictionaries
const INCOMPLETE_TAIL_WORDS =
  /\b(?:and|or|of|to|for|with|by|from|in|on|at|the|a|an|our|we|you|it|is|are|was|were|be|been|being|have|has|had|will|would|could|should|may|might|must|shall|can|need|including|that|which|who|this|these|those|their|there|if|but|so|not|no|all|some|any|more|most|other|into|over|under|between|through|during|before|after|since|until|unless|though|although|because|than|then|also|just|only|even|still|already|yet|now|how|what|why|whether|once|via|etc|eg|ie)$/i;
const ALLOWED_ABBREVIATIONS = new Set(['etc', 'eg', 'ie', 'vs', 'mr', 'mrs', 'ms', 'dr', 'jr', 'sr', 'st']);
