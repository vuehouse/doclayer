<div align="center">

<img style="width: 100%; max-width: 940px; height: auto;" alt="DocLayer — The Smart Content Framework powered by Nuxt" src="https://doclayer.dev/promo.webp" />

# DocLayer

[![npm version](https://img.shields.io/npm/v/@vuehouse/dl?style=flat-round)](https://www.npmjs.com/package/@vuehouse/dl)
[![NPM Downloads](https://img.shields.io/npm/dm/@vuehouse/dl?style=flat-round)](https://www.npmjs.com/package/@vuehouse/dl)
[![GitHub License](https://img.shields.io/github/license/vuehouse/doclayer?style=flat-round)](https://github.com/vuehouse/doclayer/blob/main/LICENSE)
[![Discord](https://img.shields.io/discord/1547187121180246046?style=flat-round)](https://discord.gg/EemSKTJvU)

The **Smart Content Framework powered by [Nuxt](https://nuxt.com).**  
Write documentation, blog, or any other static content in Markdown. DocLayer does the rest.

[Documentation](https://doclayer.dev/docs) · [Changelog](https://github.com/vuehouse/doclayer/releases) · [Boilerplate](https://github.com/vuehouse/doclayer-bp) · [Discord](https://discord.gg/EemSKTJvU) · [Blog](https://doclayer.dev/blog)

</div>

---

## Features

- 🧱 [Nuxt Content](https://content.nuxt.com/) and [Nuxt UI](https://ui.nuxt.com/) in the foundation
- 🚀 Zero-config entry point
- ✍️ Beautiful & accessible content formatting
- 📈 Static-first, scalable, easily extensible architecture
- 🎨 Fast and easy theming
- 🧩 Built-in smart content components
- 🤝 AI-friendly by default
- 🤖 Integrated AI Assistant
- 🏷️ SEO and GEO support
- ⚡ High performant by default
- 🖼️ Fonts and image optimization
- 🛠️ Packed with useful utilities
- 🛳️ Deployment ready

See the full list in the [introduction](https://doclayer.dev/docs/getting-started).

## Installation

### New project (recommended)

You need **Node.js** `^22.22.0` and **pnpm** `^11.29.0`. See the [installation guide](https://doclayer.dev/docs/getting-started/installation).

#### CLI

```bash
# Create new project on top of the DocLayer Boilerplate
pnpx @vuehouse/dl-cli@latest init
# Enter the newly created project
cd doclayer
# Install dependencies and start the development server
pnpm install && pnpm dev
```

#### GitHub Template

Use the [DocLayer Boilerplate](https://github.com/new?template_name=doclayer-bp&template_owner=vuehouse) as a template, then run `pnpm install` and `pnpm dev`.

### Existing Nuxt app

```bash
pnpm add @vuehouse/dl @vuehouse/dl-mdl-rules
```

```ts
// nuxt.config.ts
export default defineNuxtConfig({
  modules: ['@vuehouse/dl'],
});
```

Add an `app.config.ts` with `defineDoclayerAppConfig` for typed site configuration.

Details: [installation](https://doclayer.dev/docs/getting-started/installation) and [configuration](https://doclayer.dev/docs/guidelines/configuration).

## Socials

- [Discord](https://discord.gg/EemSKTJvU)
- [X / Twitter](https://twitter.com/doclayerdev)
- [Bluesky](https://bsky.app/profile/doclayer.dev)

## Support

DocLayer is **free and open source** (MIT), maintained by [vue.house](https://vue.house).

- **[Early Supporter Program](https://doclayer.dev/docs/project/support)** - fund development and get early access to premium features as they ship.
- **[GitHub Sponsors](https://github.com/sponsors/lukasborawski)** - one-time or recurring donations.
- **[Open Collective](https://opencollective.com/vuehouse)** - community backing (launching soon).
- **Questions or custom work** - [hello@vue.house](mailto:hello@vue.house) and/or [Discord](https://discord.gg/EemSKTJvU).

Stars, issues, and thoughtful pull requests help too. Thank you for building with DocLayer.

## License

MIT © [vue.house](https://vue.house)
