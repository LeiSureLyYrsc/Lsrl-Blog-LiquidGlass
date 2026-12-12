import type { Page } from '../src/model'
import { site } from '../src/model'
import { escape } from './render'

export function feeds(routes: Map<string, Page>) {
  const posts = routes.get('/')!.posts
  const items = posts
    .map((p) => {
      const url = escape(site.url + p.path)
      const date = new Date(p.date + 'T00:00:00+08:00').toUTCString()
      return (
        '<item><title>' +
        escape(p.title) +
        '</title><link>' +
        url +
        '</link><guid>' +
        url +
        '</guid><pubDate>' +
        date +
        '</pubDate><description>' +
        escape(p.summary) +
        '</description></item>'
      )
    })
    .join('\n')
  const urls = [...routes.keys()]
    .filter((p) => p !== '/404.html')
    .map((p) => '<url><loc>' + escape(site.url + p) + '</loc></url>')
    .join('\n')
  const xml = '<?xml version="1.0" encoding="UTF-8"?>\n'
  return new Map([
    [
      '/rss.xml',
      xml +
        '<rss version="2.0"><channel><title>' +
        escape(site.title) +
        '</title><link>' +
        site.url +
        '/</link><description>' +
        escape(site.bio) +
        '</description>' +
        items +
        '</channel></rss>',
    ],
    [
      '/sitemap.xml',
      xml + '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + urls + '</urlset>',
    ],
    ['/robots.txt', 'User-agent: *\nAllow: /\nSitemap: ' + site.url + '/sitemap.xml\n'],
  ])
}
