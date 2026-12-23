import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

// Netlify sets URL to the site's address at build time, so the share image,
// canonical link and sitemap are right without editing anything by hand.
const siteUrl = (process.env.URL ?? 'http://localhost:4173').replace(/\/$/, '')

function siteFiles(): Plugin {
  return {
    name: 'site-files',
    transformIndexHtml: (html) => html.replaceAll('__SITE_URL__', siteUrl),
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'robots.txt',
        source: `User-agent: *\nAllow: /\nSitemap: ${siteUrl}/sitemap.xml\n`,
      })
      this.emitFile({
        type: 'asset',
        fileName: 'sitemap.xml',
        source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${siteUrl}/</loc></url>\n</urlset>\n`,
      })
    },
  }
}

export default defineConfig({ plugins: [react(), siteFiles()] })
