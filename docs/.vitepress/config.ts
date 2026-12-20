import { defineConfig } from 'vitepress'

const repo = 'https://github.com/ngtrthvu3007/tw-fuse'

// The docs site: the markdown in docs/ plus parts of README.md and CHANGELOG.md, included so nothing is written twice
export default defineConfig({
  title: 'tw-fuse',
  description: 'One theme for Tailwind CSS v4 and your component library: antd, MUI, Mantine or Chakra UI.',
  base: '/tw-fuse/',
  cleanUrls: true,
  srcExclude: ['superpowers/**'],
  head: [
    ['link', { rel: 'icon', type: 'image/svg+xml', href: '/tw-fuse/logo.svg' }],
    ['link', { rel: 'preconnect', href: 'https://fonts.googleapis.com' }],
    ['link', { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' }],
    [
      'link',
      {
        rel: 'stylesheet',
        href: 'https://fonts.googleapis.com/css2?family=League+Spartan:wght@700&family=Figtree:wght@400;600&display=swap',
      },
    ],
  ],
  themeConfig: {
    logo: '/logo.svg',
    nav: [
      { text: 'Docs', link: '/getting-started' },
      { text: 'Coding agents', link: '/coding-agents' },
      { text: 'Changelog', link: '/releases' },
      { text: 'npm', link: 'https://www.npmjs.com/package/tw-fuse' },
    ],
    sidebar: [
      {
        text: 'Guide',
        items: [
          { text: 'Getting started', link: '/getting-started' },
          { text: 'Next.js', link: '/nextjs' },
          { text: 'Theme', link: '/theme' },
          { text: 'Libraries', link: '/libraries' },
          { text: 'Token files', link: '/token-file' },
        ],
      },
      {
        text: 'Coding agents',
        items: [
          { text: 'Overview', link: '/coding-agents' },
          { text: 'tw-fuse-setup', link: '/skills/tw-fuse-setup' },
          { text: 'tw-fuse-theme', link: '/skills/tw-fuse-theme' },
          { text: 'tw-fuse-switch', link: '/skills/tw-fuse-switch' },
          { text: 'tw-fuse-ui', link: '/skills/tw-fuse-ui' },
        ],
      },
      {
        text: 'Help',
        items: [
          { text: 'Troubleshooting', link: '/troubleshooting' },
          { text: 'Report a bug', link: '/reporting-bugs' },
          { text: 'Security', link: '/security' },
          { text: 'Updating & versions', link: '/versions' },
        ],
      },
      { text: 'Changelog', link: '/releases' },
    ],
    socialLinks: [{ icon: 'github', link: repo }],
    search: { provider: 'local' },
  },
})
