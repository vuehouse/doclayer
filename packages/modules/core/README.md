# @vuehouse/dl-core

[Nuxt Module](https://nuxt.com/modules) with configurations, utilities, and composables for [DocLayer](https://doclayer.dev).

## Installation

```sh
pnpm add @vuehouse/dl-core --save-peer
```

Register the module. DocLayer already installs it through its module dependencies.

```ts
export default defineNuxtConfig({
  modules: ['@vuehouse/dl-core'],
});
```

### Utilities

Universal utilities used across the DocLayer packages.

Docs: [Utilities](https://doclayer.dev/docs/utils/utilities)

```ts
import {
  logger, // new instance
  utilLogger,
  utilMDtoHAST,
  utilSlugGen,
  utilUID,
  utilAsyncMap,
  utilCastItem,
  utilLogMessage,
} from '@vuehouse/dl-core/utils';
```

### Composables

Independent composables for DocLayer.

Docs: [Composables](https://doclayer.dev/docs/utils/composables)

```ts
import { useLocalDB, useURLResolver } from '@vuehouse/dl-core/composables';
```

Module automatically proceeds its initialization.

---

**License**: MIT © [vue.house](https://vue.house)
