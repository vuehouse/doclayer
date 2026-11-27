import type { FuseResult } from 'fuse.js';

/** Fuse.js search result. */
export type SearchResult<T = string> = FuseResult<T>;
