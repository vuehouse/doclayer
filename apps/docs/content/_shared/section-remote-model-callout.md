::dl-callout{title="DocLayer's Remote Model"}

**DocLayer offers a prebuilt remote API for the AI Assistant**, providing advanced features like context focusing, deterministic intelligent caching, and optimized code extraction to deliver precise, high-quality answers (almost) every time.

**Our carefully fine-tuned model is available through the :dl-link[$docs-project-support]{label="🫠 Early Supporter Program"} - help us to build the best product possible securing the most advanced features for the best price**.

Here’s how you can configure it:

::dl-code{tabs="nuxt.config.ts"}

```ts
export default defineNuxtConfig({
  // the rest of the nuxt.config.ts
  modules: ['@vuehouse/dl-search'],
  dlSearch: {
    assistant: {
      model: {
        type: 'dl',
        config: {
          endpoint: 'https://vue.house/api',
          token: process.env.DL_API_TOKEN,
        },
      },
    },
  },
});
```

::

To try our API please :dl-link[$mailto-vue-house]. **It's free**.

Remote **API operates with a dedicated** :dl-link[$docs-search-usage]{label="DocLayer AI Kit" hash="ai-kit"}.

::
