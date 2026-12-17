/**
 * DON'T EXPORT ANY SERVER-LIKE CODE HERE
 * ---
 * Avoid circular dependency loading, don't use imports from the package if there's already an utility export.
 *
 * Why that gives “import default from undefined”?
 * ES modules are evaluated in this order:
 *  all modules are linked first (imports/exports wired up),
 *  then they’re evaluated in dependency order.
 *
 * In a circular dependency, you get this shape:
 *  A imports default from B,
 *  B imports something from A.
 *
 * During evaluation:
 *  A starts executing, hits import something from './B'. OK, it gets a live binding to B’s default (but B hasn’t run yet),
 *  B starts executing, hits import something from './A'. But A hasn’t finished evaluating, so the things A exports might still be undefined,
 *  If B immediately calls that imported value (which is still undefined at this point), boom.
 */

/**
 * Client export point for DocLayer.
 *
 * Browser-safe utilities, adapters, and macros. Published as `@vuehouse/dl/exports`.
 * Node-only items (`dlConfig`, `utilSafeImport`, module presets) live in `exports.server.ts`
 * (`@vuehouse/dl/exports/server`).
 *
 * All of the exports are replaced (from #exports) with the final package path in the build (build.config.ts) process.
 */

// ------------------------------------
// Server Utilities
// ------------------------------------
export { default as useAdapterData } from '../composables/useAdapterData';
// ------------------------------------
// Adapters
// ------------------------------------
export { default as resendAdapter } from '../adapters/newsletter/resend';
export { default as substackAdapter } from '../adapters/newsletter/substack';
export { default as googleAnalyticsAdapter, default as gaAdapter } from '../adapters/analytics/google';
export { default as posthogAdapter } from '../adapters/analytics/posthog';
// ------------------------------------
// Macros
// ------------------------------------
export { default as defineDoclayerAdapter } from '../macros/defineDoclayerAdapter';
export { default as defineDoclayerAppConfig } from '../macros/defineDoclayerAppConfig';
export { default as defineDoclayerComponentUi } from '../macros/defineDoclayerComponentUi';
// ------------------------------------
// String & Content Utilities
// ------------------------------------
export { default as utilMDToHTML } from '../utils/utilMDtoHTML';
export { default as utilBooleanString } from '../utils/utilBooleanString';
export { default as utilEmailParser } from '../utils/utilEmailParser';
export { default as utilStaticTransformers } from '../utils/utilStaticTransformers';
export { default as utilCollectionList } from '../utils/utilCollectionList';
// ------------------------------------
// URL & Path Utilities
// ------------------------------------
export { default as utilPrimitiveWatch } from '../utils/utilPrimitiveWatch';
// ------------------------------------
// Type & Data Utilities
// ------------------------------------
export { default as utilThrottle } from '../utils/utilThrottle';
export { default as utilObjectParser } from '../utils/utilObjectParser';
// ------------------------------------
// Logging & Warnings
// ------------------------------------
export { default as utilWarnPatternCheck } from '../utils/utilWarnPatternCheck';
// ------------------------------------
// UI Utilities
// ------------------------------------
export { default as utilTWC } from '../utils/utilTWC';
export { default as utilWindowWidth } from '../utils/utilWindowWidth';
// ------------------------------------
// Core
// ------------------------------------
export {
  utilLogger,
  utilMDtoHAST,
  utilSlugGen,
  utilUID,
  utilAsyncMap,
  utilCastItem,
  utilLogMessage,
  utilShortcut,
} from '@vuehouse/dl-core/exports';
