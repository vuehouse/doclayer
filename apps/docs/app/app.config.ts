import {
  defineDoclayerAppConfig,
  gaAdapter,
  resendAdapter as newsletterAdapter,
  posthogAdapter,
  utilEmailParser,
} from '@vuehouse/dl/exports';

const { DL_POSTHOG_TOKEN, DL_POSTHOG_OPT_OUT, DL_GA_TAG } = process.env as {
  DL_POSTHOG_TOKEN: string;
  DL_POSTHOG_OPT_OUT: 'development' | 'production';
  NODE_ENV: string;
  DL_GA_TAG: string;
};

/**
 * App Config
 *
 * @param config - App config.
 * @see https://nuxt.com/docs/getting-started/configuration#app-configuration
 * @remarks The whole config is fully typed. Hover over the property to read description.
 */
export default defineDoclayerAppConfig({
  dl: {
    locale: {
      default: 'en',
      locales: [
        { code: 'en', label: 'English' },
        { code: 'de', label: 'Deutsch' },
        { code: 'pt', label: 'Portuguese' },
      ],
    },
    adapters: {
      newsletter: newsletterAdapter('newsletter-resend', {
        endpoint: 'https://api.resend.com/contacts',
        body: (context) => {
          const { first: first_name, last: last_name } = utilEmailParser(context.input.email, '');
          return JSON.stringify({
            segments: [{ id: '08e5ad59-9330-466d-a885-6c9905833842' }],
            email: context.input.email,
            first_name,
            last_name,
          });
        },
      }),
      analytics: [
        gaAdapter('analytics-google', {
          tag: DL_GA_TAG,
        }),
        posthogAdapter('analytics-posthog', {
          token: DL_POSTHOG_TOKEN,
          optOut: DL_POSTHOG_OPT_OUT || 'development',
        }),
      ],
    },
    pathMap: [
      {
        marker: '$dl-boilerplate',
        label: '**DocLayer** Boilerplate',
        url: 'https://github.com/vuehouse/doclayer-bp',
      },
      { marker: '$dl-repo', label: 'DocLayer Repository', url: 'https://github.com/vuehouse/doclayer' },
      {
        marker: '$dl-repo-issues',
        label: 'DocLayer Repository Issues',
        url: 'https://github.com/vuehouse/doclayer/issues',
      },
      {
        marker: '$dl-repo-prs',
        label: 'DocLayer Repository Pull Requests',
        url: 'https://github.com/vuehouse/doclayer/pulls',
      },
      {
        marker: '$vue-house-calendar',
        label: 'vue.house Calendar',
        url: 'https://calendar.app.google/MUDkFqqCs3VTuR7n7',
      },
      {
        marker: '$stripe-checkout-three',
        label: 'Stripe Checkout',
        url: 'https://buy.stripe.com/fZubJ32Orbui6rn1tF93y00',
      },
      {
        marker: '$stripe-checkout-one',
        label: 'Stripe Checkout',
        url: 'https://buy.stripe.com/bJeeVf2Orcym02Za0b93y01',
      },
      { marker: '$vue-house', label: 'vue.house', url: 'https://vue.house' },
      { marker: '$mailto-vue-house', label: 'contact us', url: 'mailto:hello@vue.house' },
      { marker: '$substack', label: 'Substack', url: 'https://substack.com' },
      { marker: '$github', label: 'GitHub', url: 'https://github.com' },
      { marker: '$github-sponsors', label: 'GitHub Sponsors', url: 'https://github.com/sponsors/lukasborawski' },
      { marker: '$lukas-borawski-github', label: 'Lukas Borawski GitHub', url: 'https://github.com/lukasborawski' },
      { marker: '$dl-twitter', label: 'Twitter/X', url: 'https://twitter.com/doclayerdev' },
      { marker: '$dl-bluesky', label: 'Bluesky', url: 'https://bsky.app/profile/doclayer.dev' },
      { marker: '$dl-github', label: 'GitHub', url: 'https://github.com/vue-house/doclayer' },
      { marker: '$dl-discord', label: 'Discord', url: 'https://discord.gg/HTUaqCmGD8' },
      { marker: '$vsf', label: 'Vue Storefront', url: 'https://vuestorefront.io' },
      { marker: '$vue', label: 'Vue', url: 'https://vuejs.org/' },
      { marker: '$nuxt', label: 'Nuxt', url: 'https://nuxt.com/' },
      { marker: '$nuxt-docs', label: 'Nuxt Config', url: 'https://nuxt.com/docs' },
      { marker: '$vite', label: 'Vite', url: 'https://vite.dev/' },
      { marker: '$rollup', label: 'Rollup', url: 'https://rollupjs.org/' },
      { marker: '$nuxt-ui', label: 'Nuxt UI', url: 'https://nuxt.com/ui/' },
      { marker: '$nuxt-content', label: 'Nuxt Content', url: 'https://content.nuxt.com/' },
      { marker: '$nuxt-schema-org', label: 'Nuxt Schema.org', url: 'https://nuxt.com/modules/schema-org' },
      { marker: '$nuxt-icons', label: 'Iconify', url: 'https://icon-sets.iconify.design' },
      { marker: '$nuxt-security', label: 'Nuxt Security', url: 'https://nuxt-security.vercel.app/' },
      { marker: '$nuxt-llms', label: 'Nuxt LLMs', url: 'https://nuxt.com/modules/llms' },
      { marker: '$git', label: 'Git', url: 'https://git-scm.com/' },
      { marker: '$nitro', label: 'Nitro', url: 'https://nitro.build/' },
      { marker: '$jiti', label: 'Jiti', url: 'https://github.com/unjs/jiti' },
      { marker: '$tailwind', label: 'Tailwind', url: 'https://tailwindcss.com' },
      { marker: '$typescript', label: 'TypeScript', url: 'https://www.typescriptlang.org/' },
      { marker: '$markdown', label: 'Markdown', url: 'https://www.markdownguide.org/cheat-sheet/' },
      { marker: '$mdc', label: 'MDC', url: 'https://nuxt.com/modules/mdc' },
      { marker: '$zod', label: 'Zod', url: 'https://zod.dev/' },
      { marker: '$remark-mdc', label: 'MDC', url: 'https://remark-mdc.nuxt.space' },
      { marker: '$markdownlint', label: 'Markdownlint', url: 'https://github.com/DavidAnson/markdownlint' },
      { marker: '$schema-org', label: 'Schema.org', url: 'https://schema.org/' },
      { marker: '$open-graph', label: 'Open Graph', url: 'https://ogp.me/' },
      { marker: '$jsdoc', label: 'JSDoc', url: 'https://jsdoc.app/' },
      { marker: '$shiki', label: 'Shiki', url: 'https://shiki.style/' },
      { marker: '$dexie', label: 'Dexie', url: 'https://dexie.org/' },
      { marker: '$fusejs', label: 'Fuse.js', url: 'https://www.fusejs.io/' },
      { marker: '$ofetch', label: 'ofetch', url: 'https://github.com/unjs/ofetch' },
      { marker: '$resend', label: 'Resend', url: 'https://resend.com' },
      { marker: '$google-analytics', label: 'Google Analytics', url: 'https://analytics.google.com/' },
      { marker: '$consola', label: 'Consola', url: 'https://github.com/unjs/consola' },
      { marker: '$substack', label: 'Substack', url: 'https://substack.com' },
      { marker: '$posthog', label: 'PostHog', url: 'https://posthog.com' },
      { marker: '$turborepo', label: 'Turborepo', url: 'https://turborepo.com' },
      { marker: '$pnpm', label: 'PNPM', url: 'https://pnpm.io/' },
      { marker: '$comark', label: 'Comark', url: 'https://comark.dev/' },
      { marker: '$cursor', label: 'Cursor', url: 'https://cursor.com/' },
      { marker: '$windsurf', label: 'Windsurf', url: 'https://windsurf.dev/' },
      { marker: '$github-copilot', label: 'GitHub Copilot', url: 'https://github.com/features/copilot' },
      { marker: '$claude-code', label: 'Claude Code', url: 'https://code.claude.com' },
      { marker: '$open-code', label: 'Open Code', url: 'https://open-code.ai/' },
      { marker: '$mdn', label: 'MDN', url: 'https://developer.mozilla.org/en-US' },
      { marker: '$wikipedia', label: 'Wikipedia', url: 'https://en.wikipedia.org/wiki' },
      { marker: '$google-dev', label: 'Google Developers Guide', url: 'https://developers.google.com/' },
    ],
    headerNav: {
      links: [
        {
          url: 'https://github.com/vue-house/doclayer',
          label: 'Github',
        },
      ],
    },
    headerIcons: {
      links: [
        {
          url: 'https://discord.gg/HTUaqCmGD8',
          label: 'Join DocLayer Discord',
          icon: 'discord',
        },
      ],
    },
    footerNav: {
      links: [
        {
          label: 'twitter/x',
          url: 'https://twitter.com/doclayerdev',
        },
        {
          label: 'bluesky',
          url: 'https://bsky.app/profile/doclayer.dev',
        },
        {
          label: 'newsletter',
          url: 'https://vuehouse.substack.com/p/weekly',
        },
        {
          label: 'vue.house',
          url: 'https://vue.house',
        },
      ],
    },
  },
});
