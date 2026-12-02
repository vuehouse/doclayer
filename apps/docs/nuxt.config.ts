const { NODE_ENV, DL_API_TOKEN, DL_VERCEL_PROJECT_ID, DL_VERCEL_ORG_ID, DL_API_URL } = process.env as {
  NODE_ENV: string;
  DL_API_TOKEN: string;
  DL_VERCEL_PROJECT_ID: string;
  DL_VERCEL_ORG_ID: string;
  DL_API_URL: `https://${string}/api`;
};

/**
 * Nuxt Config.
 *
 * @description The whole config is fully typed. Hover over the property to read description.
 * @param { InputConfig<NuxtConfig, ConfigLayerMeta> } input
 */
export default defineNuxtConfig({
  modules: ['@vuehouse/dl', '@vuehouse/dl-vercel', '@vuehouse/dl-ai-kit'],
  dl: {
    rootPrep: {
      components: false,
      configs: true,
      public: true,
    },
  },
  dlSearch: {
    assistant: {
      extractCodeFrom: 'answer',
      extractContextFrom: 'page',
      model: {
        type: 'dl',
        config: {
          endpoint: DL_API_URL,
          token: DL_API_TOKEN,
        },
      },
    },
    debug: {
      compression: NODE_ENV !== 'production',
      assistant: NODE_ENV !== 'production',
    },
  },
  dlVercel: {
    projectId: DL_VERCEL_PROJECT_ID,
    orgId: DL_VERCEL_ORG_ID,
  },
  runtimeConfig: {
    public: {
      baseUrl: '/',
    },
  },
});
