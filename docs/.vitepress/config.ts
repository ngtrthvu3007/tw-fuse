import { defineConfig } from 'vitepress'
import pkg from '../../package.json' with { type: 'json' }

const repo = 'https://github.com/ngtrthvu3007/tw-fuse'
const site = 'https://ngtrthvu3007.github.io/tw-fuse/'
const description = 'One theme for Tailwind CSS v4 and your component library: antd, MUI, Mantine or Chakra UI.'

// The docs site: the markdown in docs/ plus parts of README.md and CHANGELOG.md, included so nothing is written twice
export default defineConfig({
  title: 'tw-fuse',
  description,
  lang: 'en-US',
  base: '/tw-fuse/',
  cleanUrls: true,
  srcExclude: ['superpowers/**'],
  // each page's last commit date, for the sitemap's lastmod (pages.yml checks out the full history)
  lastUpdated: true,
  sitemap: { hostname: site },
  head: [
    ['link', { rel: 'icon', type: 'image/svg+xml', href: '/tw-fuse/logo.svg' }],
    ['meta', { name: 'theme-color', content: '#38BDF8' }],
    ['meta', { property: 'og:type', content: 'website' }],
    ['meta', { property: 'og:site_name', content: 'tw-fuse' }],
    ['meta', { property: 'og:locale', content: 'en_US' }],
    ['meta', { property: 'og:image', content: `${site}og.png` }],
    ['meta', { property: 'og:image:width', content: '1200' }],
    ['meta', { property: 'og:image:height', content: '630' }],
    ['meta', { property: 'og:image:alt', content: `tw-fuse: ${description}` }],
    ['meta', { name: 'twitter:card', content: 'summary_large_image' }],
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
  // per page: canonical URL and the Open Graph / Twitter title and description; the home page also gets JSON-LD
  transformPageData(page) {
    const home = page.relativePath === 'index.md'
    const url = site + page.relativePath.replace(/(^|\/)index\.md$/, '$1').replace(/\.md$/, '')
    const title = home ? 'tw-fuse: one theme for Tailwind CSS and your UI library' : `${page.title} | tw-fuse`
    const text = page.description || description
    page.frontmatter.head ??= []
    page.frontmatter.head.push(
      ['link', { rel: 'canonical', href: url }],
      ['meta', { property: 'og:url', content: url }],
      ['meta', { property: 'og:title', content: title }],
      ['meta', { property: 'og:description', content: text }],
      ['meta', { name: 'twitter:title', content: title }],
      ['meta', { name: 'twitter:description', content: text }],
    )
    if (home) {
      page.frontmatter.head.push([
        'script',
        { type: 'application/ld+json' },
        JSON.stringify({
          '@context': 'https://schema.org',
          '@graph': [
            { '@type': 'WebSite', name: 'tw-fuse', url: site, description, inLanguage: 'en-US' },
            {
              '@type': 'SoftwareSourceCode',
              name: 'tw-fuse',
              description,
              url: site,
              codeRepository: repo,
              programmingLanguage: 'TypeScript',
              runtimePlatform: 'Node.js',
              license: 'https://opensource.org/licenses/MIT',
              version: pkg.version,
              keywords: pkg.keywords.join(', '),
              sameAs: ['https://www.npmjs.com/package/tw-fuse', repo],
            },
          ],
        }),
      ])
    }
  },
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
