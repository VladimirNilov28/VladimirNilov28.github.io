import { defineConfig, type HeadConfig } from 'vitepress'
import importedDocs from '../_generated/manifest.json'

export default defineConfig({
  lang: 'en-US',
  title: 'Vladimir Nilov',
  description: 'Vladimir Nilov: software engineering projects and technical guides.',
  base: '/',
  cleanUrls: true,
  appearance: true,
  srcExclude: ['_generated/guide-cards.md'],
  rewrites: importedDocs.rewrites,
  transformPageData(pageData) {
    if (!importedDocs.projects.some(project =>
      pageData.filePath.startsWith(`_generated/${project.slug}/`))) return
    pageData.frontmatter.layout = 'doc'
    pageData.frontmatter.sidebar = true
    const canonical = '/' + pageData.relativePath.replace(/(?:^|\/)index\.md$/, '/').replace(/\.md$/, '')
      .split('/').map(encodeURIComponent).join('/')
    const head: HeadConfig[] = pageData.frontmatter.head ?? []
    pageData.frontmatter.head = [
      ...head.filter(([tag, attributes]) =>
        tag !== 'link' || attributes.rel !== 'canonical'),
      ['link', { rel: 'canonical', href: canonical }]
    ]
  },
  themeConfig: {
    sidebar: {
      ...importedDocs.sidebar,
      '/linux-infrastructure/': [
        {
          text: 'Linux Infrastructure Engineering',
          items: [
            { text: 'Overview', link: '/linux-infrastructure/' },
            { text: '1. SSH и удалённое управление', link: '/linux-infrastructure/ssh' },
            { text: '2. Git, Evidence и отчёт', link: '/linux-infrastructure/git-evidence' },
            { text: '3. Тестирование Bash и инфраструктуры', link: '/linux-infrastructure/testing' },
            { text: '4. GitHub Actions', link: '/linux-infrastructure/ci' },
            { text: '5. Техническая документация', link: '/linux-infrastructure/documentation' },
            { text: '6. Практика и шпаргалка', link: '/linux-infrastructure/practice' }
          ]
        }
      ]
    },
    logoLink: '/main/',
    nav: [
      { text: 'Home', link: '/main/' },
      { text: 'Linux Lab', link: '/linux-infrastructure/' }
    ],
    socialLinks: [
      { icon: 'github', link: 'https://github.com/VladimirNilov28' }
    ],
    search: {
      provider: 'local'
    }
  }
})
