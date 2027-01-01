import { defineConfig } from 'vitepress'

export default defineConfig({
  title: 'Xerobi',
  description: 'TypeScript SDK and CLI for the Xerobi ecosystem',
  base: '/xerobi-ts/',
  themeConfig: {
    nav: [
      { text: 'Guide', link: '/guide/getting-started' },
      { text: 'npm', link: 'https://www.npmjs.com/package/xerobi' },
    ],
    sidebar: [
      {
        text: 'Guide',
        items: [
          { text: 'Getting started', link: '/guide/getting-started' },
          { text: 'Configuration and errors', link: '/guide/configuration' },
          { text: 'Tree shaking', link: '/guide/tree-shaking' },
        ],
      },
      {
        text: 'Services',
        items: [
          { text: 'Speed Test', link: '/guide/speed' },
          { text: 'Command line', link: '/guide/cli' },
        ],
      },
      {
        text: 'Contributing',
        items: [
          { text: 'Adding a service', link: '/guide/adding-a-service' },
          { text: 'Releasing', link: '/guide/releasing' },
        ],
      },
    ],
    socialLinks: [{ icon: 'github', link: 'https://github.com/xerobi/xerobi-ts' }],
    search: { provider: 'local' },
    footer: { message: 'Released under the MIT License.' },
  },
})
