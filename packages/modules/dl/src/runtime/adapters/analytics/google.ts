import { default as defineDoclayerAdapter } from '../../macros/defineDoclayerAdapter';

/** Google adapter configuration. */
type GoogleConfig = {
  tag: string;
};
/** Google adapter context. */
type AdapterContext = { config: GoogleConfig; input: undefined };

export default defineDoclayerAdapter<AdapterContext>((adapter, { config }) => {
  return adapter(
    'analytics-google',
    async (nuxt) => {
      if (!nuxt) return;
      nuxt.head.push({
        script: [
          {
            src: 'https://www.googletagmanager.com/gtag/js?id=' + config.tag,
            async: true,
            defer: true,
          },
          {
            innerHTML: `
              window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              gtag('js', new Date());
              gtag('config', '${config.tag}');
            `,
          },
        ],
      });
    },
    true,
  );
});
