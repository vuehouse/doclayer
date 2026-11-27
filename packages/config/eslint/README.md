# @vuehouse/eslint-config

Shared ESLint config(s) for [DocLayer](https://doclayer.dev) apps & packages.

Import from `@vuehouse/eslint-config` in package `eslint.config.mjs` files.

## Published install

```sh
pnpm add -D @vuehouse/eslint-config
```

```js
import withNuxt from './.nuxt/eslint.config.mjs';

import eslintBaseConfig from '@vuehouse/eslint-config';
import eslintNuxtConfig from '@vuehouse/eslint-config/nuxt';

export default withNuxt(eslintBaseConfig, eslintNuxtConfig);
```

Define your config along the arguments of the `withNuxt` function.

---

**License**: MIT © [vue.house](https://vue.house)
