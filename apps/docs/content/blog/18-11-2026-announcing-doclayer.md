---
title: Announcing DocLayer
description: A brief story of how DocLayer came to be.
_seo:
  keywords: article, blog post, announcement, launch, doclayer, nuxt, content, framework
  og:image: https://doclayer.dev/og-promo.jpg
---

:dl-image[/og-logo-01.jpg]{:iui='{"image": "p-0! border-0"}' alt="DocLayer.dev - The Smart Content Framework powered by Nuxt"}

**:dl-link[$lukas-borawski-github]{label="Lukas Borawski"}** · 18.11.2026 · :span[Share this article on: :dl-link[$dl-twitter], :dl-link[$dl-bluesky]]

## Introduction

Hi friends, **Lukas here**, software engineer with long-standing experience in building digital products. For most of my career I've been trying to choose startups on purpose: **I like the early stage**, when you wear many hats and stay flexible in whatever role the team needs that moment. Along the way that has meant developer, salesperson, team leader and product manager.

**If you've heard my name** recently, it was **probably in connection with :dl-link[$vsf]**, the open-source product now known as Alokai. I was there for many years, until burnout was close enough that stepping back and slowing down felt like the right call.

## The Blog Post

With my foot a bit lighter on the pedal and freelancing here and there, I **wanted to get back to a daily blogging routine**. And as I am a huge fan of the Vue/Nuxt ecosystem, naturally I wanted to write about that topic. Without overthinking, I created a :dl-link[$substack] account and started publishing. I even **used held for years vue.house domain** for that.

A few years ago [I wrote on Medium about starting with Nuxt 3](https://medium.com/itnext/nuxt-3-first-steps-c23d142405c4), that **post did pretty well** (to date it noted over 40k views), and since the Nuxt 4 release was on the horizon, the obvious follow-up was a very first steps guide for it. That one gained traction again, so I took that as a good sign to keep going.

Next, on my short list was an in-depth intro to running a simple content site on the newly released Nuxt Content `3.0`. Quite quickly turned out that besides the article itself I would need a small app to showcase the thing. Nuxt UI was the obvious choice for quick styling and an easy setup. **That's how DocLayer was born**, although I didn't know that yet. 😜

## From Layer to Module

I wanted to **cover as many important aspects as possible**, so I split the guide into parts. As I was moving along, that simple app kept growing, and it felt like the side project was turning into something more. After releasing the first chapter of the series, I focused on polishing the app itself and realized that what I was building might be the answer to **problems my teams had faced for years**: fast, reliable, cheap, rich, customizable, and modular content framework/toolkit for building extensive documentation sites.

> Yes, yes, I know **there are many tools out there**. But let's be honest: most of them are basic starters, not complete solutions that offer real versatility or could grow with you as you need and progress.

Once I decided to build something beyond the simple showcase app, I had to **define the flow and architecture**: how a regular user could extend it with as little friction as possible, so it could stay a background piece that helps instead of getting in the way. **:dl-link[$nuxt-docs]{label="Nuxt Layers" path="getting-started/layers"} felt like the right call** that day; they seemed designed exactly for that. As I went deeper with injections and tried to extend things in more sophisticated ways, though, **problems started to pile up**: type inference, config merging, plugin, modules and utils resolution. Simple selection which file was an extension and which reflected natural app evolution was no longer enough on its own.

I had to make the setup more flexible and extensible. More advanced. So naturally, I turned to Nuxt Modules, and let's be honest, **what has a better API and more powerful features** for a job like this? I knew that already, right? Soon I found out, much stronger, that moving to a module-based architecture was the right call. What's more, after the time spent making the switch, I kept realizing how good it is: it's so **mature, powerful, versatile, and rich**, it's just crazy. In my opinion we should all learn from how this long-lasting problem of extending software was solved here, in a particular environment, sure, but still.

So trust me, **if you want to exchange some components, pages or layouts**, then Nuxt Layers might be the way to go. But, as long as you want to do a bit more, don't even think about different path than :dl-link[$nuxt-docs]{label="Modules" path="getting-started/modules"}. Flow and the API might seem a bit more demanding at first, but after a moment you'll see that it's simply so much worth it.

## Features

Even though the project had grown beyond a simple showcase app, **the original plan was never to do much more than that: simple content presentation, optional theme customization, and maybe a few components** on top of what Nuxt UI already did well. Along the way more ideas and potential features appeared, but - believe me - it was hard to follow all of them. I had to prioritize. I focused on the basics: great visual presentation, smarter components, and configuration that is easy to work with and sensible by default. To deliver on that promise, I needed solid internals: fonts, images, icons, SEO, and more. Those are the pieces that often get overlooked and receive less attention than they deserve, things that keep friction at the beginning, and should not be neglected.

OK, but that was still not enough. **I couldn't skip the AI angle as it was growing in popularity**. Don't be surprised: it all started over a strong year ago, doubts about that were, at least, justified. It was clear I wanted some kind of AI in content interactions, whether intelligent search, chat, or another form of assisted retrieval. I also wanted to experiment with local, small models, and this felt like the right moment. That led to the Search module with an advanced content parser, plus a simple Assistant, both added to the project.

The Assistant runs **locally and privately**, and it works well for everyday content like blogs and lighter docs. Though, the limits showed up quickly. What you can expect with **small models you download and run on your own machine**? It's useful, but not giving the wow effect I wanted for deeper Q&A. The natural next step was a **content-aware chatbot** backed by a dedicated, powerful LLM over a remote API, built to interact with your site in real time, and so that was shipped too.

OK, let's circle back, because that short take that we did above is not the whole picture. **What you get today is a full, feature-packed framework** that you can spin up and build on right away. You start from a **static-first, secure foundation** and sensible defaults, then layer on what you might need most: **registry-based, fully-cached internal links**, **reusable fragments**, richer code, informative and promotional-oriented content blocks, with **automatic and smart layout transformations**. Presentation and polish are baked in: **theming**, full **responsiveness**, fonts and image handling, **SEO** and **GEO**, so your content stays discoverable for humans and generative tools alike. When you outgrow defaults, **utilities**, **adapters**, and straightforward **extensibility** let you develop the app without fighting the base and basics, plus - obviously - **intelligent search** when you want retrieval over the whole corpus. Deployment ready, easy to maintain, and ready to scale.

:dl-image[/promo-grid.webp]{:iui='{"image": "p-0! border-0"}' caption="Some of the DocLayer's built-in features" alt="DocLayer.dev - The Smart Content Framework powered by Nuxt"}

Although, it's already a lot, it's still only the beginning. The roadmap is ambitious: an **intuitive, highly customizable, performant platform** for almost any static content, with **technical documentation** at the center of what we optimize for. Ultimately, **whether it's written by you or your agent**, we aim to keep it as universal as possible - so let's take fun and joy from writing and reading content.

## The Future

It is hard to predict exactly how DocLayer will evolve from here. I am **full of hope it will be received well and grow into a story-worth product**. Additionally, I whish to have this project as a great addition to the Nuxt ecosystem and beyond, as I am super grateful for the tremendous job the team and community did. So, I will ask for your help sincerely, but I mean **real** help: try it, :dl-link[$dl-repo-issues]{label="report what breaks"}, :dl-link[$dl-repo-issues]{label="open thoughtful issues"}, :dl-link[$dl-discord]{label="talk to us on Discord"}, and send contributions you would stand behind. The open-source community does not need another wave of random and unreviewed AI slop. We want builders who care about the craft... Nothing stops you to be supported though. 😎

Context matters too. DocLayer is maintained by **:dl-link[$vue-house]**, a founder-led studio set up to put full energy into this bet. The **open-source core stays free and accessible**; that is non-negotiable. To keep development sustainable, and to fund heavier work like advanced AI - which cost grows everyday - there will be **optional premium capabilities** offered alongside the public feature set.

If DocLayer already saves you time, **join the :dl-link[$docs-project-support]{label="🫠 Early Supporter Program"}**. You can help shape the roadmap, fund the open core, and get early access to premium tooling as it ships - AI advanced model features through the API at first. Not ready for that step? You can still move us forward: star **:dl-link[$dl-github]**, contribute, or back the project through **:dl-link[$github]{label="Github Sponsors" path="sponsors/lukasborawski"}** and **:dl-tooltip[Open Collective]{tooltip="Coming soon"}** (details on the same support page). However you show up, thank you. **Let's build something great together.** Lukas.
