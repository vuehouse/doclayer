---
title: DocLayer - The Smart Content Framework powered by Nuxt
description: Write Markdown - or let your agent do it. DocLayer turns it into a stunning knowledge base.
sitemap:
  loc: https://doclayer.dev/
  changefreq: weekly
  priority: 1
---

::dl-hero{cta-link="/docs/getting-started" cta-label="Get Started - Read The Guidelines"}

#title

<!-- The Smart :dl-typeman[Documentation]{words="Documentation, Specification, Tutorial, Playbook, Guidelines" disable-on-mobile=true :iui='{"base": "u-heading-gradient"}'} Framework -->

The :br Smart :br Content :br Framework

#lead

Let's **Make Writing** :dl-typeman[Documentation Fun]{words="Documentation Fun, Tutorial Easy, Specification Fast, Guidelines Exciting, Blog Effortless, Tutorial Fun, Documentation Easy, Guidelines Fast, Blog Exciting, Specification Effortless, Specification Fun, Guidelines Easy, Blog Fast, Documentation Exciting, Tutorial Effortless, Guidelines Fun, Blog Easy, Tutorial Fast, Specification Exciting, Documentation Effortless, Blog Fun, Specification Easy, Documentation Fast, Tutorial Exciting, Guidelines Effortless" disable-on-mobile=true :iui='{"base": "ml-2"}'}

#content

::dl-code{tabs="pnpm, npm, bun" lazy="true"}

```bash
# create a new DocLayer project
pnpx @vuehouse/dl-cli@latest init
# enter the project's directory
cd doclayer
# install dependencies and run the application
pnpm install && pnpm dev
```

```bash
# create a new project
npx @vuehouse/dl-cli@latest init
# enter the project's directory
cd doclayer
# install dependencies and run the application
npm install && npm run dev
```

```bash
# create a new project
bunx @vuehouse/dl-cli@latest init
# enter the project's directory
cd doclayer
# install dependencies and run the application
bun install && bun dev
```

#ui
{ "base": "u-block-shadow relative lg:absolute bottom-0 right-30 -translate-y-8/10 max-w-fit hidden lg:inline-block! w-full min-w-0" }

::

#ui
{ "base": "uc-hero-background-glow lg:text-left! lg:px-20", "lead": "leading-10!" }

::

::dl-heading
#title
Powerful, yet Simple and Easy
#description
Packed with awesome features to help you build fast, beautiful and enjoyable content.
::

::dl-features-grid{grid-rows="lg:grid-rows-2" :iui='{"base": "md:mb-[2rem]!"}'}

#item-1|1-5-1-2
{title}Powered by Vue & Nuxt{/title}
{description}
At its core, /strong/DocLayer/strong/ runs on the latest /strong/Nuxt Content/strong/ & /strong/Nuxt UI/strong/ - giving you the full strength of the Nuxt ecosystem right out of the box.
/br/
/br/
From /strong/SEO/strong/ to /strong/Accessibility/strong/, from /strong/Fonts/strong/ to /strong/Images/strong/, from /strong/Security/strong/ to /strong/Deployment/strong/. Zero configuration - everything's built-in, fine-tuned, and ready to work for you. You (or your agent) /strong/only write/strong/ Markdown!
{/description}
{icon}vscode-icons:file-type-nuxt{/icon}
{link}$docs-getting-started{/link}

#item-2|5-7-1-2
{title}Start Instantly{/title}
{description}
/strong/DocLayer/strong/ lets you /strong/launch in minutes/strong/ - no setup struggle, no friction. It’s built for /strong/writers/strong/ who want to focus on content and /strong/developers/strong/ who love to extend wide and fast.
{/description}
{icon}lucide:layers-2{/icon}
{link}$docs-guidelines-writing-content{/link}

#item-3|7-9-1-3
{title}AI-Assisted{/title}
{description}
Let your readers /strong/ask about the content you wrote/strong/. Lightweight, built-in /strong/Assistant will answer immediately/strong/ - operating locally and privately by default.
/br/
/br/
Want more? /strong/Connect a remote AI model/strong/. DocLayer will support it to provide rich answers with natural follow-ups, building conversations on what readers already asked. Point the right pages, suggest solutions, and keep context across sessions - assure /strong/help that feels continuous/strong/, not one-off.
/br/
/br/
Don't worry - the old good full-text search is here too.
{/description}
{icon}lucide:brain{/icon}
{link}$docs-search{/link}

#item-4|1-3-2-3
{title}Fast & Static-first{/title}
{description}
/strong/DocLayer’s/strong/ foundation is /strong/static by design/strong/ - lightweight, /strong/easy-to-deploy/strong/, and /strong/ultra-performant/strong/.
/br/
/br/
The result? Sites that load in a blink, cost almost nothing to host, and scale effortlessly.
{/description}
{icon}lucide:server-off{/icon}
{link}/docs/deployment{/link}

#item-5|3-7-2-3
{title}Crafted Components & Polished Design{/title}
{description}
Packed with /strong/ready-made, smart components/strong/ that transform Markdown into a dynamic, visual experience, as well as making building your own custom components fast and simple.
/br/
/br/
Thanks to /strong/Nuxt UI/strong/ and a fully customizable /strong/component-based UI System/strong/, your content can look exactly the way your brand feels. Plus, you can always /strong/switch between prebuilt themes/strong/ any time.
{/description}
{icon}lucide:blocks{/icon}
{link}$docs-components{/link}

::

::dl-heading
#title
Stay in Touch
#description
Subscribe to our newsletter to receive the latest updates about DocLayer.
::

:dl-newsletter{button-label="Subscribe" input-placeholder="Type you email address..." disabled="false" :iui='{"container":"uc-landing-block-shadow", "fieldset": "col-span-8", "button": "col-span-4"}'}
