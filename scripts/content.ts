import { readFileSync, readdirSync } from 'node:fs'
import { parse } from 'yaml'
import MarkdownIt from 'markdown-it'
import Slugger from 'github-slugger'
import { load } from 'cheerio'
import hljs from 'highlight.js/lib/core'
import bash from 'highlight.js/lib/languages/bash'
import { pages, site, type Heading, type Page, type Post } from '../src/model'

hljs.registerLanguage('bash', bash)
const md = new MarkdownIt({
  html: true,
  highlight(code, lang) {
    return hljs.getLanguage(lang) ? hljs.highlight(code, { language: lang }).value : ''
  },
})
const read = (name: string) => readFileSync('src/content/' + name, 'utf8').replace(/\r\n/g, '\n')
const alerts: Record<string, string> = {
  TIP: '提示',
  IMPORTANT: '重要',
  WARNING: '警告',
  CAUTION: '注意',
  NOTE: '说明',
}

// Convert only the author's extensions outside fenced examples.
function directives(source: string) {
  let fence = ''
  return source
    .split('\n')
    .map((line) => {
      if (fence) {
        if (line.trim() === fence) fence = ''
        return line
      }
      const marker = line.match(/^ *(`{3,}|~{3,})/)
      if (marker) fence = marker[1]
      const block = line.match(/^:::([A-Z]+)\[(.*)\] *$/)
      if (block)
        return (
          '\n<aside class="notice ' + block[1] + '"><strong>' + md.utils.escapeHtml(block[2]) + '</strong>\n'
        )
      if (line.trim() === ':::') return '\n</aside>\n'
      return line.replace(
        /^::github\{repo="([\w./-]+)"\} *$/,
        '\n<a class="repo" href="https://github.com/$1">GitHub · $1 ↗</a>\n',
      )
    })
    .join('\n')
}

function article(source: string, path: string) {
  const $ = load(md.render(directives(source)), null, false)
  const slugger = new Slugger()
  const headings: Heading[] = []
  const shift = $('h1').length ? 1 : 0
  let previous = 1
  $('h1,h2,h3,h4,h5,h6').each((_, el) => {
    const title = $(el).text().trim()
    const id = slugger.slug(title)
    const level = Math.min(Number(el.name.slice(1)) + shift, previous + 1, 6)
    previous = level
    el.name = 'h' + level
    $(el).attr('id', id)
    headings.push({ id, title, level })
  })
  $('blockquote').each((_, el) => {
    const p = $(el).children('p').first()
    const first = p.contents().get(0)
    if (first?.type !== 'text') return
    const flag = first.data.match(/^\[!([A-Z]+)\]\s*/)?.[1]
    if (!flag || !alerts[flag]) return
    first.data = first.data.replace(/^\[![A-Z]+\]\s*/, '')
    $(el)
      .addClass('notice ' + flag)
      .prepend('<strong>' + alerts[flag] + '</strong>')
  })
  $('img').attr('loading', 'lazy').attr('decoding', 'async')
  // Legacy articles specify square dimensions for wide screenshots. Reserve the
  // actual PNG aspect ratio before lazy loading so deep links don't drift.
  $('img[width][height]').each((_, el) => {
    const src = $(el).attr('src') ?? ''
    if (!/^\/[\w/-]+\.png$/i.test(src)) return
    const bytes = readFileSync('public' + src)
    const width = Number($(el).attr('width'))
    if (width > 0 && bytes.toString('ascii', 12, 16) === 'IHDR') {
      const height = Math.round((width * bytes.readUInt32BE(20)) / bytes.readUInt32BE(16))
      $(el).attr('height', String(height))
    }
  })
  $('pre').addClass('hljs').attr('tabindex', '0')
  $('table').wrap('<div class="scroll-table"></div>')
  // Repair legacy anchors against actual generated IDs, keeping the sources unmodified.
  $('a[href]').each((_, el) => {
    const href = $(el).attr('href')!
    if (href === './contact') $(el).attr('href', '/contact/')
    const [base, hash] = href.split('#')
    if (!hash || (base && base !== path)) return
    const anchor = decodeURIComponent(hash)
    const target =
      headings.find((h) => h.id === anchor || h.title === anchor) ??
      headings.find((h) => h.id === anchor.replace(/^-/, ''))
    if (target) $(el).attr('href', base + '#' + target.id)
  })
  const text = $.root().text().trim()
  const intro = $('p').not('.notice p').first().text().trim().split('\n')[0] || text
  return {
    html: $.html(),
    headings,
    intro,
    minutes: Math.max(1, Math.ceil(text.replace(/\s/g, '').length / 400)),
  }
}

const art: Record<string, string> = {
  cloudflare: 'cloud',
  'authentik-ldap': 'tree',
  'authentik-oidc': 'lock',
  'authentik-docker': 'boxes',
  blog: 'blog',
  linux: 'linux',
  sthcraft: 'craft',
}
export function collect() {
  const posts: Post[] = []
  const routes = new Map<string, Page>()
  for (const file of readdirSync('src/content/posts', { recursive: true, encoding: 'utf8' })) {
    if (!file.endsWith('.md')) continue
    const match = read('posts/' + file).match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/)
    if (!match) throw new Error('Missing frontmatter: ' + file)
    const { title, published, category, tags = [], description, image, draft } = parse(match[1])
    if (draft) continue
    const path = '/posts/' + file.slice(0, -3).replaceAll('\\', '/').toLowerCase() + '/'
    if (routes.has(path) || !title || !/^\d{4}-\d{2}-\d{2}$/.test(published))
      throw new Error('Invalid or duplicate article: ' + file)
    const { html, headings, intro, minutes } = article(match[2], path)
    const cover =
      image ||
      '/art/' + (Object.entries(art).find(([key]) => path.includes('/' + key))?.[1] || 'blog') + '.webp'
    posts.push({
      path,
      title,
      date: published,
      category,
      tags,
      summary: description || intro.slice(0, 140),
      minutes,
      cover,
    })
    routes.set(path, { path, title, posts, html, headings })
  }
  posts.sort((a, b) => b.date.localeCompare(a.date) || a.path.localeCompare(b.path))
  for (const [path, title] of Object.entries(pages)) {
    if (path === '/' || path === '/archive/') routes.set(path, { path, title, posts })
    else {
      const source = read('spec' + path.slice(0, -1) + '.md').replace(
        '/_astro/Murasame.0zIy958b_ZajvDy.webp',
        site.avatar,
      )
      const { html } = article(source, path)
      routes.set(path, { path, title, posts, html })
    }
  }
  routes.set('/404.html', { path: '/404.html', title: '页面未找到', posts })
  return routes
}
