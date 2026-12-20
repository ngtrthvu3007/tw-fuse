<script setup lang="ts">
const repo = 'https://github.com/ngtrthvu3007/tw-fuse'
const year = new Date().getFullYear()
</script>

<template>
  <footer class="site-footer">
    <div class="foot-top">
      <div class="foot-about">
        <a class="foot-brand" href="/tw-fuse/">
          <svg viewBox="0 0 64 64" width="34" height="34" aria-hidden="true">
            <defs>
              <clipPath id="foot-tailwind"><rect x="6" y="6" width="34" height="34" rx="9" /></clipPath>
            </defs>
            <rect x="6" y="6" width="34" height="34" rx="9" fill="#38BDF8" />
            <rect x="24" y="24" width="34" height="34" rx="9" fill="#FACC15" />
            <rect x="24" y="24" width="34" height="34" rx="9" fill="#22C55E" clip-path="url(#foot-tailwind)" />
          </svg>
          tw-fuse
        </a>
        <p>One theme for Tailwind and your UI library.</p>
        <p class="foot-last">
          Made by <a href="https://github.com/ngtrthvu3007">ngtrthvu3007</a> · MIT licence · © {{ year }}
        </p>
      </div>
      <nav class="foot-cols" aria-label="Footer">
        <div>
          <h2>Docs</h2>
          <a href="/tw-fuse/getting-started">Getting started</a>
          <a href="/tw-fuse/theme">Theme</a>
          <a href="/tw-fuse/libraries">Libraries</a>
        </div>
        <div>
          <h2>Project</h2>
          <a :href="repo">GitHub</a>
          <a href="https://www.npmjs.com/package/tw-fuse">npm</a>
          <a href="/tw-fuse/releases">Changelog</a>
        </div>
        <div>
          <h2>Help</h2>
          <a href="/tw-fuse/troubleshooting">Troubleshooting</a>
          <a href="/tw-fuse/reporting-bugs">Report a bug</a>
          <a href="/tw-fuse/security">Security</a>
        </div>
      </nav>
    </div>
  </footer>
</template>
