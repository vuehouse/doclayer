# @vuehouse/dl-vercel

[Nuxt Module](https://nuxt.com/modules) for [DocLayer](https://doclayer.dev) deployment on Vercel.

**Docs**: [doclayer.dev/docs/deployment/vercel](https://doclayer.dev/docs/deployment/vercel)

## Published install

```sh
pnpm add @vuehouse/dl-vercel
```

Add module to your Nuxt config (`nuxt.config.ts`).

```ts
export default defineNuxtConfig({
  modules: ['@vuehouse/dl', '@vuehouse/dl-vercel'],
  dlVercel: {
    // module configuration
  },
});
```

Module automatically proceeds its initialization.

---

**License**: MIT © [vue.house](https://vue.house)
