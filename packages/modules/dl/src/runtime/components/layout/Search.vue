<script setup lang="ts">
// TODO [next]: set consistent definition of the Icons
// TODO [next]: exchange pure styles with variables
import {
  appHelpers,
  useCookie,
  useLocale,
  useModuleOptions,
  useNavigationData,
  useRouter,
  useURLResolver,
  utilCastItem,
  utilCollectionName,
  utilMDtoHAST,
  utilMDtoHTML,
  utilSafeHTML,
  utilShortcut,
  utilWindowWidth,
} from '#imports';
import { shortcutMeta } from '@vuehouse/dl-core/utils';
import { useDlSearch } from '@vuehouse/dl-search/exports';
import { computed, nextTick, ref, shallowRef, toValue, useTemplateRef, watch } from 'vue';

import type { ContentNavigationItem } from '@nuxt/content';
import type { AssistantOutput, AssistantStatus, SearchResult } from '@vuehouse/dl-search/types';
import type { MinimarkTreeNode } from '@vuehouse/dl/types';
import type { RouteLocationNormalizedLoaded } from 'vue-router';

/**
 * Search results object.
 */
type ResultFromSearch = {
  /**
   * Search result URL object, additionally extended with the Content section name.
   */
  url: Partial<ContentNavigationItem & { section: string }>;
  /**
   * Search result content, as an HTML string.
   */
  content: string;
};

const props = withDefaults(
  defineProps<{
    /**
     * Whether to show the assistant.
     *
     * @default false
     */
    dlChatKit?: boolean;
    /**
     * The status of the Search Assistant preparation process.
     *
     * @default null
     */
    assistantStatus?: AssistantStatus;
  }>(),
  {
    dlChatKit: false,
    assistantStatus: undefined,
  },
);

const router = useRouter();
const locale = useLocale();
const moduleOptions = useModuleOptions();
const { search: searchInit, prompt } = useDlSearch();
// Collection is the first segment of the content path. A locale prefix is not a collection.
const contentRoute = router.resolve({ path: locale.path.value }) as RouteLocationNormalizedLoaded;
const { getFlatNavigationData } = useNavigationData(toValue(await utilCollectionName(contentRoute)));
const { data: navigation } = await getFlatNavigationData();

const searchInput = shallowRef('');
const searchInputRef = ref<HTMLInputElement | null>(null);
const searchInputFocus = shallowRef<boolean>(true);
const isSearchInputEmpty = computed(() => searchInput.value.length === 0);

// AI SEARCH FUNCTIONALITY :: AI assistive search
// -------------------------------------------------------------
const assistantResultsRef = useTemplateRef<HTMLDivElement>('assistantResultsRef');
// Set the status of the Search Assistant preparation process
const isAssistantAvailable = computed(() => !props.dlChatKit && props.assistantStatus === 'finished');
const isAssistantEnabled = useCookie<boolean>('dl-search-assistant-enabled', { default: () => false });
const assistantResultsInitial = shallowRef([{ answer: null }]);
const assistantResults = ref<AssistantOutput<MinimarkTreeNode | null>>(assistantResultsInitial.value);
const assistantPendingMessage = ref<string>();
const isAssistantResultsEmpty = computed(() => assistantResults.value.every(({ answer }) => answer === null));
const isAssistantResultsAvailable = computed(() =>
  assistantResults.value?.some((result) => result.answer !== null && result.score !== 0),
);
// const assistantStreaming = dlSearch.stream; // last streaming implementation: #5776ebc
// const assistantStreamingStore = reactive<Record<string, string>>({});
const isAssistantStreamingEnded = shallowRef(false);
const isAssistantPending = shallowRef(false);
const isAssistantCodeAvailable = shallowRef(false);
// Set the Assistant disclaimer as a (for) tooltip text
const assistantTooltipDisclaimer = shallowRef<string>(
  `The AI Assistant is powered by a lightweight model trained specifically on the given content.
  It can help answer questions related to the material, but keep in mind that it's not
  flawless and might provide incorrect information.`,
);
/**
 * Prepares the input for the next search.
 *
 * @param [clearAssistantResults=false] - Whether to clear the assistant results.
 * @param [clearInput=true] - Whether to clear the input field.
 */
async function prepareInput(clearAssistantResults: boolean = false, clearInput: boolean = true) {
  if (clearInput) searchInput.value = '';
  searchInputRef.value = document.getElementById('search-input') as HTMLInputElement;
  nextTick(() => searchInputRef.value?.focus());
  if (!clearAssistantResults) return;
  if (isAssistantEnabled.value) {
    assistantResults.value = assistantResultsInitial.value;
  } else {
    searchResults.value = [];
  }
}
/**
 * Handles the initialization of the AI Assistant.
 */
function initializeAssistant(enableAssistant: boolean = true) {
  if (isAssistantAvailable.value) {
    handleModalOpen(true);
    isAssistantEnabled.value = enableAssistant;
  }
}
/**
 * Handles the assistant pending message.
 *
 * @returns String of the assistant pending message.
 */
function setAssistantPendingMessage() {
  // TODO [next]: provide option to change the messages from config
  const messages = [
    'Thinking...',
    'Working on it...',
    'Preparing your answer...',
    'Gathering information...',
    'Analyzing the question...',
  ];
  assistantPendingMessage.value = assistantPendingMessage.value ?? messages[0];
  let index = 0;
  setInterval(() => {
    index = (index + 1) % messages.length;
    assistantPendingMessage.value = messages[index]!;
  }, moduleOptions.value.baseTimeout * 10);
  return assistantPendingMessage;
}
/**
 * Handles question answering / prompt resolving by the AI Assistant.
 * Additionally handles visual transitions for the assistant results.
 */
async function handleAssistantPrompt() {
  if (isSearchInputEmpty.value) return;

  isAssistantPending.value = true;
  isAssistantStreamingEnded.value = false;
  // Timeout used to ensure the transition is applied after the classes are switched, avoid layout shift(s).
  setTimeout(() => {
    assistantResultsRef.value?.classList.remove('_f-atr');
    assistantResultsRef.value?.classList.add('_f-atp');
  }, moduleOptions.value.baseTimeout / 5);
  const rawAssistantResults = utilCastItem<AssistantOutput>(await prompt(searchInput.value));
  assistantResults.value = utilCastItem<AssistantOutput<MinimarkTreeNode | null>>(
    await Promise.all(
      rawAssistantResults.map(async (result) => ({
        ...result,
        answer: await utilMDtoHAST(cleanAssistantResults(result.answer ?? ''), {
          toMinimark: true,
          withComponents: true,
        }),
      })),
    ),
  );
  isAssistantPending.value = false;
  await nextTick(() => {
    assistantResultsRef.value?.classList.remove('_f-atp');
    assistantResultsRef.value?.classList.add('_f-atr');
  });
  prepareInput(false, false);
  finishStreaming();
}
/**
 * Cleans the assistant answer string from HTML entities.
 *
 * @param answer - Assistant answer string.
 * @returns - Cleaned answer string.
 */
function cleanAssistantResults(answer: string): string {
  return answer
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'");
  // Comark turns raw HTML `<code>` into nodes with a broken `$` attr; markdown backticks do not.
  // .replace(/<code>([\s\S]*?)<\/code>/gi, (_, inner: string) => `\`${inner.replace(/`/g, '')}\``)
}
/**
 * Handles the source path of the assistant result.
 *
 * @param result - Assistant result object.
 * @returns - Source path object.
 */
function setAssistantSourcePath(result: AssistantOutput<MinimarkTreeNode | null>[number]): {
  paths?: { label: string; path: string }[] | undefined;
} {
  return {
    paths:
      result.meta?.paths?.length && result.score !== 0
        ? result.meta.paths.map((path: string) => ({
            label: path.replace(/\/#/g, '#').slice(1),
            path: useURLResolver(path),
          }))
        : undefined,
  };
}
/**
 * Shows companion items (code, links, references, etc.) to the assistant results.
 */
function finishStreaming() {
  isAssistantStreamingEnded.value = true;
  isAssistantCodeAvailable.value =
    isAssistantStreamingEnded.value && assistantResults.value.some((result) => result.meta?.code?.length);
}
// Watch Assistant is toggled (turn on/off)
watch(
  () => isAssistantEnabled.value,
  () => {
    prepareInput();
    searchResults.value = [];
    searchInputFocus.value = true;
    assistantResults.value = assistantResultsInitial.value;
  },
);

// SEARCH FUNCTIONALITY :: Full-test search
// --------------------------------------------------
const searchResults = ref<ResultFromSearch[]>([]);
const isSearchResultsAvailable = computed(() => searchResults.value.length !== 0);
/**
 * Handles (regular) searching for Content.
 */
async function handleSearch() {
  const search = await searchInit();
  // Flatten the search results, filter out empty results.
  searchResults.value = toValue(search(searchInput.value))
    .map((result) => handleSearchResult(result))
    .filter(
      (result): result is ResultFromSearch =>
        result !== null &&
        (result.content.toLowerCase().includes(searchInput.value.toLowerCase()) ||
          result.content.includes(searchInput.value)),
    );
  // If the search input is empty, clear the search results.
  if (searchInput.value === '') searchResults.value = [];
}
/**
 * Handles the lower casing of the search input value.
 *
 * @param result: Result value from the Search.
 * @returns Search result as an object with `url` and `content`.
 */
function handleSearchResult(result: SearchResult<string>): ResultFromSearch | null {
  const { item } = result;
  // Search module delivers search results as an array of strings,
  // each string has format of `[page url]:[page content]`.
  const [_url, _content] = item.split(':');
  if (!_content?.trim().length) return null;

  const query = searchInput.value.toLowerCase();
  const content = _content.trim();
  // Set search query context dimensions, case-insensitive
  const contextIndex = content.toLowerCase().indexOf(query);
  const contextSize = 20;
  // Calculate start and end positions of the context clip
  const clipStart = Math.max(0, contextIndex - contextSize);
  const clipEnd = Math.min(content.length, contextIndex + query.length + contextSize);
  const clipPrefix = clipStart > 0 ? '...' : '';
  const clipSuffix = clipEnd < content.length ? '...' : '';
  const clipPosition = contextIndex - clipStart;
  const clip = content.substring(clipStart, clipEnd);
  const resultMarkup = `
    <span>${clipPrefix}${clip.substring(0, clipPosition)}</span>
    <span class="uc-search-highlight">${clip.substring(clipPosition, clipPosition + query.length)}</span>
    <span>${clip.substring(clipPosition + query.length)}${clipSuffix}</span>
  `;
  return {
    content: resultMarkup,
    url: resolveSearchResultURL(_url?.trim()!),
  };
}
/**
 * Fixes broken inline code decorations in search result highlights.
 *
 * Sometimes the code highlighting wraps code fragments in a way that can break intended HTML structure,
 * especially when a search term is highlighted within a `code` & `span`.
 *
 * @param content - HTML content of the search result with possible broken code highlights.
 * @returns - Fixed HTML content with inline code restored as <code> tags.
 */
function formatSearchResultsCode(content: string): string {
  return content.replace(
    /`([A-Za-z0-9_]+)<\/span>\s*<span class="uc-search-highlight">([^<]+)<\/span>\s*<span>`/g,
    (match) => `</span><span><code>${match.replace(/`/g, '')}</code></span><span>`,
  );
}
function cleanSearchResult(content: string): string {
  return content.replace(/`/g, '').replace(/<code>\s*<\/code>/g, '');
}
/**
 * Handles the decoration of the search results header link.
 *
 * @param url: Result value from the Search.
 * @returns Object with the matching link object and the section name.
 */
// TODO [next]: provide exclusion for the navigation items, like landing page
function resolveSearchResultURL(url: string | undefined): ResultFromSearch['url'] {
  // The index stores the content stem. Navigation already has the public path for that stem.
  const [head, section] = url?.replace(/\/$/, '').split('/#') ?? [];
  const indexedPath = head ? appHelpers.resolveLocalePath(head).path.replace(/\/$/, '') : undefined;
  const stem = indexedPath?.replace(/^\//, '');
  const resolvedLink = navigation.value?.find((item) => item.stem === stem || item.path === indexedPath);
  // Return the search result, enriching the matching link object with the section name.
  return {
    ...resolvedLink,
    section,
    path: resolvedLink?.path,
    stem: resolvedLink?.path?.split('/').at(-1),
  };
}
/**
 * Sets a search-result URL on the active locale.
 *
 * The indexed path is unprefixed. A missing path stays on `/` instead of becoming a relative `undefined` segment.
 *
 * @param url - Resolved search result URL.
 * @returns Locale path plus the section hash, when the result has one.
 */
function setSearchResultURL(url: ResultFromSearch['url']): string {
  const contentPath = url.path?.startsWith('/') ? url.path : '/';
  const href = appHelpers.buildLocalePath(contentPath, locale.code.value) || contentPath;
  if (!url.section) return href;
  return `${href}#${url.section}`;
}
/**
 * Handles the opening/closing of the search modal.
 */
function handleModalOpen(event: Event | boolean = true) {
  modal.value = typeof event === 'boolean' ? event : !modal.value;
  if (modal.value && isAssistantEnabled.value) isAssistantEnabled.value = false;
  searchInput.value = '';
  searchResults.value = [];
}
/**
 * Handles the keydown event to open and close the Search Modal\.
 * It's built natively since Nuxt's `useShortcut` doesn't work well on returning focus event.
 */
utilShortcut({
  eventType: 'keydown',
  shortcut: 'assistantOpen',
  fallback: () => initializeAssistant(),
});
utilShortcut({
  eventType: 'keydown',
  shortcut: 'searchOpen',
  fallback: () => handleModalOpen(),
});
utilShortcut({
  eventType: 'keydown',
  shortcut: 'escape',
  preventDefault: false,
  fallback: () => handleModalOpen(false),
});

// Set the visibility state of the modal
const modal = shallowRef(false);
// Set the modal custom content props
// https://ui.nuxt.com/components/modal#props
const modalContent = {
  focusTrap: true,
  onPointerDownOutside: handleModalOpen,
};
// TODO [next]: provide option to define header for modal from app.config
const modalMetadata = computed(() => ({
  title: isAssistantEnabled.value ? 'Ask for anything' : 'Search for anything',
  description: isAssistantEnabled.value
    ? 'Let the AI Assistant answer anything'
    : 'Instantly find anything in the content',
}));
const modalUi = {
  content: 'u-background-blur! u-border-color shadow-xl light:shadow-gray-300 dark:shadow-black overflow-visible!',
  overlay: 'light:bg-white/70 dark:bg-black/70',
};
</script>

<template>
  <NuxtModal
    :content="modalContent"
    :description="modalMetadata.description"
    :fullscreen="!utilWindowWidth(768)"
    :open="modal"
    :title="modalMetadata.title"
    :ui="modalUi"
    aria-modal="true"
    :aria-keyshortcuts="shortcutMeta.search.aria"
    class="relative"
    @after:leave="handleModalOpen(false)"
  >
    <NuxtTooltip
      id="open-search"
      :delay-duration="0"
      :kbds="[...shortcutMeta.search.kbs]"
      text="Search Content"
      role="tooltip"
    >
      <Icon
        aria-describedby="open-search"
        aria-label="Open Search"
        name="lucide:search"
        role="button"
        @click="handleModalOpen()"
      />
    </NuxtTooltip>
    <NuxtTooltip
      v-if="isAssistantAvailable && utilWindowWidth(768)"
      key="dl-header-icon-ai-assistant"
      :delay-duration="0"
      :kbds="[...shortcutMeta.assistant.kbs]"
      aria-describedby="open-ai-assistant"
      aria-label="Ask AI Assistant"
      text="Ask AI Assistant"
      role="tooltip"
    >
      <Icon id="open-ai-assistant" name="lucide:sparkles" size="25" role="button" @click="initializeAssistant()" />
    </NuxtTooltip>
    <template #content>
      <NuxtTooltip
        aria-describedby="close-search"
        aria-label="Close Search"
        :delay-duration="0"
        :kbds="['Esc']"
        text="Close Search"
        role="tooltip"
      >
        <Icon
          id="close-search"
          aria-label="Close Search"
          class="absolute top-5 right-5 cursor-pointer opacity-50"
          name="lucide:circle-x"
          size="25"
          role="button"
          @click="handleModalOpen(false)"
        />
      </NuxtTooltip>
      <div id="transition-container" class="u-space-p grid grid-rows-[auto_auto_auto] grid-cols-1">
        <h3 class="my-0!">{{ modalMetadata.title }}</h3>
        <p class="u-text-color-doomed u-space-mb mt-0! text-sm">{{ modalMetadata.description }}</p>
        <NuxtInput
          id="search-input"
          v-model="searchInput"
          :autofocus="searchInputFocus"
          :disabled="isAssistantPending && isAssistantEnabled"
          :icon="isAssistantEnabled ? 'lucide:message-circle' : 'lucide:search'"
          :placeholder="isAssistantEnabled ? `ask your question ...` : `start typing ...`"
          class="cursor-pointer"
          size="lg"
          tabindex="0"
          variant="subtle"
          @keydown="!isAssistantEnabled && handleSearch()"
          @keyup.enter="isAssistantEnabled ? handleAssistantPrompt() : handleSearch()"
        >
          <template v-if="!isSearchInputEmpty" #trailing>
            <NuxtButton
              :icon="
                isAssistantEnabled
                  ? isAssistantResultsAvailable || isAssistantPending
                    ? 'lucide:circle-x'
                    : 'lucide:circle-arrow-up'
                  : 'lucide:circle-x'
              "
              aria-label="Clear input"
              class="u-background-disabled border-none"
              color="neutral"
              data-dl-type="button-ghost"
              tabindex="0"
              role="button"
              size="md"
              variant="link"
              @click="
                isAssistantEnabled
                  ? isAssistantResultsAvailable
                    ? prepareInput()
                    : handleAssistantPrompt()
                  : prepareInput()
              "
            />
          </template>
        </NuxtInput>
        <template v-if="!isAssistantEnabled && isSearchResultsAvailable">
          <div class="uc-search-results u-space-mt max-h-[calc(100vh-13.5rem)] sm:max-h-120 overflow-y-auto">
            <div v-if="!isSearchResultsAvailable" class="uc-search-result">
              <p class="mt-0! text-sm">🥺 No results found</p>
            </div>
            <div
              v-for="(result, index) in searchResults"
              :key="`dl-search-result-${index}`"
              :class="[{ 'u-border-color border-t border-dashed': index > 0 }]"
              class="uc-search-result"
            >
              <NuxtLink
                :to="setSearchResultURL(result.url)"
                class="uc-search-result-preview cursor-pointer inline-block w-full"
                @click="handleModalOpen(false)"
              >
                <div v-if="result.url" class="u-heading-overflow flex items-center gap-1 text-md mt-2">
                  <Icon :name="`lucide:${result.url.icon}`" />
                  <div class="u-heading-overflow flex items-center gap-1 text-sm">
                    <span>{{ result.url.title }}</span>
                    <span>/</span>
                    <span class="u-heading-overflow capitalize">{{ result.url.stem }}</span>
                    <Icon name="lucide:arrow-right" />
                    <span class="u-heading-overflow">#{{ result.url.section }}</span>
                  </div>
                </div>
                <p v-html="utilSafeHTML(cleanSearchResult(utilMDtoHTML(formatSearchResultsCode(result.content))))"></p>
              </NuxtLink>
            </div>
          </div>
        </template>
        <template v-if="isAssistantEnabled">
          <template v-if="isAssistantResultsAvailable || isAssistantPending">
            <div ref="assistantResultsRef" class="uc-assistant-results overflow-y-auto pt-4">
              <template v-if="isAssistantPending">
                <article class="uc-assistant-result text-sm">
                  <p class="flex items-center gap-1">
                    <Icon name="lucide:circle-dot-dashed" class="animate-spin opacity-80" />
                    <span class="animate-pulse">{{ setAssistantPendingMessage() }}</span>
                  </p>
                </article>
              </template>
              <template v-if="!isAssistantPending">
                <article
                  v-for="(result, index) in assistantResults"
                  :key="`dl-assistant-result-${index}`"
                  :class="['uc-assistant-result', { 'text-sm': index === 0 }]"
                >
                  <template v-if="isAssistantResultsEmpty">
                    <p class="text-sm">🤔 I'm not sure, please rephrase your question.</p>
                  </template>
                  <template v-else-if="result.answer">
                    <DlRenderer :body="result.answer" />
                  </template>
                  <div
                    v-if="setAssistantSourcePath(result).paths && isAssistantStreamingEnded"
                    class="u-space-mt u-space-p/2 u-border-radius u-border-color border border-dashed flex flex-col items-start justify-start gap-3 text-xs"
                  >
                    <strong class="text-xs">You may also want to check:</strong>
                    <div
                      v-for="{ path, label } in setAssistantSourcePath(result).paths"
                      :key="`dl-assistant-source-path-${path}`"
                      class="flex items-center justify-start gap-2 w-100"
                    >
                      <Icon name="lucide:circle-arrow-right" class="opacity-80 w-4 h-4 shrink-0" />
                      <NuxtLink
                        :to="path"
                        class="u-link-style u-heading-overflow w-auto"
                        @click="handleModalOpen(false)"
                      >
                        {{ label }}
                      </NuxtLink>
                    </div>
                  </div>
                </article>
              </template>
            </div>
          </template>
          <template v-if="!isAssistantResultsAvailable && !isAssistantResultsEmpty && !isAssistantPending">
            <p class="text-sm">🤔 I'm not sure, please rephrase your question.</p>
          </template>
        </template>
        <template v-if="isAssistantAvailable">
          <div class="u-space-mt grid grid-cols-12 gap-2 items-center">
            <div class="col-span-8 flex items-center gap-2">
              <template v-if="isAssistantPending && !isAssistantEnabled">
                <Icon name="lucide:circle-dot-dashed" class="animate-spin opacity-80" />
                <span class="u-space-pl/2 animate-pulse text-sm">
                  <span class="w-full">AI Assistant is loading</span>
                  <span class="block w-full text-gray-500">You can still use full-text search.</span>
                </span>
              </template>
              <template v-else>
                <NuxtSwitch v-model="isAssistantEnabled" class="cursor-pointer" />
                <NuxtTooltip
                  :content="{
                    hideWhenDetached: true,
                  }"
                  :delay-duration="0"
                  :portal="false"
                  :text="assistantTooltipDisclaimer"
                  aria-label="Assistant Disclaimer"
                  aria-describedby="assistant-disclaimer"
                  class="uc-assistant-tooltip flex items-center gap-1 cursor-pointer w-full"
                  role="tooltip"
                >
                  <div id="assistant-disclaimer">
                    <span class="text-sm">✨ Use AI Assistant</span>
                    <Icon name="lucide:info" class="animate-pulse" />
                  </div>
                </NuxtTooltip>
              </template>
            </div>
          </div>
        </template>
      </div>
    </template>
  </NuxtModal>
</template>

<style lang="css" scoped>
@import '@vuehouse/dl/styles/utilities.css';

h5 {
  @apply u-space-mt;
}
:deep(article) {
  > div > ul,
  > div > ul p,
  > div > ol,
  > div > ol p,
  > div p:first-of-type:has(> strong:only-child),
  > div p:has(> strong:only-child) + p,
  > div p:has(> strong:only-child) + ol,
  > div p:has(> strong:only-child) + ul {
    @apply mt-0;
  }
  > p {
    &:first-of-type {
      @apply mt-0!;
    }
  }
  > div > p {
    &:first-of-type {
      @apply -mt-2!;
    }
  }
  p,
  ul,
  ol {
    @apply u-space-mt/2 mb-0;
    li,
    ul,
    ol {
      @apply my-0;
    }
  }
  p + ol,
  p + ul,
  div + ol,
  div + ul {
    @apply u-space-mt/2;
  }
  .dl-code {
    @apply u-space-mt/2;
    & + p,
    & + ul,
    & + ol {
      @apply u-space-mt/2;
    }
  }
  .dl-code + .dl-code {
    @apply u-space-mt;
  }
  /* .dl-renderer {
    @apply -mb-[0.5rem];
  } */
}
:deep(input) {
  @apply u-space-py pr-12 border cursor-pointer opacity-100 outline-none u-background-blur u-border-color;
  box-shadow: unset !important;
  &:focus-visible {
    --tw-ring-color: var(--app-search-input-overlay-color);
  }
}

.uc-assistant-results {
  @apply transition-all duration-1000 ease-in-out opacity-0 max-h-0;
}
.uc-search-result {
  @apply py-[0.3rem];
  &:last-of-type {
    @apply mb-6 md:mb-0!;
  }
  &:hover {
    @apply bg-(--app-search-result-hover-bg);
  }
  p:deep(span:empty + span:empty) {
    &::after {
      content: 'highlight unavailable';
      @apply u-text-color-doomed italic tracking-normal;
    }
  }
}
.uc-search-result-preview {
  &:hover {
    @apply transition-colors;
  }
  p {
    @apply u-heading-overflow u-text-color-doomed text-sm h-5 sm:h-auto mt-2 mb-0 align-baseline inline-block;
    * {
      @apply align-middle;
    }
    &:deep(span) {
      @apply inline-block whitespace-break-spaces text-sm;
    }
  }
}
:deep(.uc-search-highlight:not(:empty)) {
  @apply u-background-color-primary u-text-color u-border-radius-small leading-5;
}
:deep(.uc-search-highlight + span) {
  @apply -ml-[0.2rem] leading-0;
}
:deep(code) {
  @apply text-sm;
  white-space-collapse: collapse;
  &:has(.uc-search-highlight) > .uc-search-highlight + span {
    @apply ml-0;
  }
}

.uc-assistant-tooltip {
  &:deep(+ div) {
    @apply min-w-60! max-w-60!;
    div {
      @apply u-space-p! h-auto!;
      span {
        text-overflow: unset !important;
        @apply whitespace-normal! leading-6;
      }
    }
  }
}
._f-atp,
._f-ate {
  @apply opacity-100 max-h-[3.3rem]!;
}
._f-atr {
  @apply opacity-100 max-h-[50vh]!;
}
</style>
<style lang="css">
@import '@vuehouse/dl/styles/utilities.css';

.uc-search-result-preview {
  code {
    @apply inline-block whitespace-nowrap py-0;
  }
  code:has(span) {
    @apply pl-0 py-0 -ml-[0.1rem] text-[0rem];
    span:empty {
      @apply hidden;
    }
  }
  code:has(span:last-of-type:empty) {
    @apply pr-0;
  }
  em:has(code) {
    @apply hidden;
  }
  span + code {
    @apply rounded-l-none;
  }
  span:has(code):has(+ code) + code {
    @apply rounded-l-none -ml-[0.2rem];
  }
  span:has(code) + code {
    @apply mr-[0.2rem];
  }
  span code:empty {
    @apply hidden;
  }
  code ~ code {
    @apply rounded-r-none;
  }
  span + span.uc-search-highlight {
    @apply -ml-[0.2rem];
  }
}
</style>
