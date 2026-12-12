import { renderToString } from 'react-dom/server'
import { App } from '../src/App'
import { Opening } from '../src/Opening'
import { site, type Page } from '../src/model'

export function escape(text: string) {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}
export function render(template: string, page: Page) {
  const post = page.posts.find((p) => p.path === page.path)
  const title = escape(page.path === '/' ? site.title : page.title + ' · ' + site.title)
  const description = escape(post?.summary || site.bio)
  const canonical = site.url + page.path
  const head = [
    '<title>' + title + '</title>',
    '<link rel="canonical" href="' + canonical + '">',
    '<meta name="description" content="' + description + '">',
    '<meta property="og:title" content="' + title + '">',
    '<meta property="og:image" content="' + new URL(post?.cover || site.avatar, site.url) + '">',
    '<meta property="og:url" content="' + canonical + '">',
  ].join('\n')
  // Callback replacements preserve literal dollar sequences in code examples.
  return template
    .replace('<!--head-->', () => head)
    .replace('<!--opening-->', () => (page.path === '/' ? renderToString(<Opening />) : ''))
    .replace('<!--data-->', () => JSON.stringify({ ...page, html: undefined }).replaceAll('<', '\\u003c'))
    .replace('<!--app-->', () => renderToString(<App page={page} />))
}
