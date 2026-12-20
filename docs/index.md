---
layout: false
title: tw-fuse
description: "tw-fuse gives Tailwind CSS v4 and antd, MUI, Mantine or Chakra UI one theme: matched tokens, CSS layer order, dark mode, and useTheme and useToken hooks."
titleTemplate: One theme for Tailwind and your UI library
---

<script setup>
import pkg from '../package.json'
</script>

<div class="landing">

<header class="p-bar">
  <a class="p-brand" href="./" aria-label="tw-fuse home">
    <svg viewBox="0 0 64 64" width="30" height="30" aria-hidden="true"><defs><clipPath id="p-tw"><rect x="6" y="6" width="34" height="34" rx="9" /></clipPath></defs><rect x="6" y="6" width="34" height="34" rx="9" fill="#38BDF8" /><rect x="24" y="24" width="34" height="34" rx="9" fill="#FACC15" /><rect x="24" y="24" width="34" height="34" rx="9" fill="#22C55E" clip-path="url(#p-tw)" /></svg>
    tw-fuse
  </a>
  <nav class="p-nav" aria-label="Main">
    <a href="./getting-started">Docs</a>
    <a href="./libraries">Libraries</a>
    <a href="./coding-agents">Coding agents</a>
    <a href="./releases">Changelog</a>
    <a href="https://github.com/ngtrthvu3007/tw-fuse">GitHub</a>
    <a class="p-npm" href="https://www.npmjs.com/package/tw-fuse">npm</a>
  </nav>
</header>

<div class="p-head">
  <h1>tw-fuse</h1>
  <p class="p-meta">{{ pkg.version }} · MIT · TypeScript</p>
  <p class="p-desc">One theme for Tailwind CSS v4 and your component library: antd, MUI, Mantine or Chakra UI.</p>
  <div class="p-cta">
    <a class="p-primary" href="./getting-started">Get started</a>
    <a class="p-secondary" href="https://github.com/ngtrthvu3007/tw-fuse">View on GitHub</a>
  </div>
</div>

<div class="p-body">

<main class="p-readme">
  <figure class="p-shot">
    <img src="./media/mui.gif" width="1200" height="336" alt="Tailwind's buttons and MUI's buttons changing colour, corners and mode together" />
    <figcaption>Tailwind on the left, MUI on the right. One theme.</figcaption>
  </figure>

  <section aria-labelledby="start">
    <h2 id="start">Quick start</h2>
    <InstallTabs init />
    <p>Pick your library, set your colours, done. <a href="./getting-started">Full guide →</a></p>
  </section>

  <section aria-labelledby="libs">
    <h2 id="libs">Also antd, Mantine and Chakra UI</h2>
    <figure class="p-shot"><img src="./media/antd.gif" width="1200" height="336" alt="antd and Tailwind following the colour, corners and mode" loading="lazy" /><figcaption><a href="./libraries#antd">antd</a></figcaption></figure>
    <figure class="p-shot"><img src="./media/mantine.gif" width="1200" height="336" alt="Mantine and Tailwind following the colour, corners and mode" loading="lazy" /><figcaption><a href="./libraries#mantine">Mantine</a></figcaption></figure>
    <figure class="p-shot"><img src="./media/chakra.gif" width="1200" height="336" alt="Chakra UI and Tailwind following the colour, corners and mode" loading="lazy" /><figcaption><a href="./libraries#chakra">Chakra UI</a></figcaption></figure>
  </section>

  <section aria-labelledby="agents">
    <h2 id="agents">For coding agents</h2>
    <div class="p-code"><pre><code>npx skills add ngtrthvu3007/tw-fuse</code></pre><CopyButton text="npx skills add ngtrthvu3007/tw-fuse" /></div>
    <p><a href="./coding-agents">What the skills do →</a></p>
  </section>

  <p class="p-off">Something look off? <a href="https://github.com/ngtrthvu3007/tw-fuse/issues/new/choose">Open an issue</a>.</p>
</main>

<aside class="p-side" aria-label="Package">
  <div class="p-box">
    <h2>Install</h2>
    <InstallTabs />
  </div>
  <dl class="p-facts">
    <div><dt>Licence</dt><dd>MIT</dd></div>
    <div><dt>Works with</dt><dd>antd 6 · MUI 9.1+ · Mantine 9 · Chakra UI 3</dd></div>
    <div><dt>Repository</dt><dd><a href="https://github.com/ngtrthvu3007/tw-fuse">github.com/ngtrthvu3007/tw-fuse</a></dd></div>
    <div><dt>Issues</dt><dd><a href="https://github.com/ngtrthvu3007/tw-fuse/issues">Report or browse</a></dd></div>
  </dl>
</aside>

</div>

</div>

<SiteFooter />
