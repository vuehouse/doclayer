# @vuehouse/build-config

Shared build config(s) and tools for Nuxt modules.

Configs and tooling are based on [Terser](https://github.com/terser/terser).

## Published install

```sh
pnpm add -D @vuehouse/build-config
```

Import from `@vuehouse/build-config` in package `build.config.ts` files.

```ts
import { minify, minifySFC, config as terserConfig } from '@vuehouse/build-config';
```

## API

### `config`

Available configs for `terser`.

- `build` - Build-time config.
- `vueScript` - Vue-specific config.
- `moduleTemplate` - Nuxt module template config.

### `minify`

Tersed-based minification for JavaScript. Use with one of the available configs from `config`.

```ts
import { minify, config as terserConfig } from '@vuehouse/build-config';

const rawCode = 'console.log("Hello, world!");';
const { code } = await minify(rawCode, terserConfig.build);
```

### `minifySFC`

Minification for Vue Single File Components (script-only).

```ts
import { minifySFC } from '@vuehouse/build-config';

const rawVSC = '<script>console.log("Hello, world!");</script>';
const { code } = await minifySFC(rawVSC);
```

Utility uses vue-based config by default.

---

**License**: MIT © [vue.house](https://vue.house)
