import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { load } from 'cheerio'

// Compare exact spelling even when the build host ignores case.
const files = new Set(
  readdirSync('dist', { recursive: true }).map((name) => '/' + name.replaceAll('\\', '/')),
)
const read = (path) => readFileSync('dist' + path, 'utf8')
const pages = new Map([...files].filter((f) => f.endsWith('.html')).map((f) => [f, load(read(f))]))
const errors = []
let links = 0,
  images = 0,
  anchors = 0
for (const [file, $] of pages) {
  assert.equal($('main h1').length, 1, file + ' heading')
  assert.ok($('main').text().trim(), file + ' has no static content')
  const prose = $('.prose').clone()
  prose.find('pre,code').remove()
  assert.doesNotMatch(prose.text(), /:::([A-Z]+)\[|::github\{|\[!(TIP|IMPORTANT|CAUTION|WARNING)\]/, file)
  const origin = $('link[rel=canonical]').attr('href')
  assert.ok(origin)
  for (const el of $('[href],[src],source[srcset]')) {
    const ref = $(el).attr('href') ?? $(el).attr('src') ?? $(el).attr('srcset')
    const url = new URL(ref, origin)
    if (url.origin !== new URL(origin).origin) continue
    const path = decodeURIComponent(url.pathname).replace(/\/$/, '/index.html')
    links++
    if (el.name === 'img' && $(el).closest('.prose').length) images++
    if (!files.has(path)) errors.push(file + ' → ' + ref)
    if (url.hash) {
      anchors++
      const id = decodeURIComponent(url.hash.slice(1))
      if (
        !pages
          .get(path)?.('[id]')
          .toArray()
          .some((e) => e.attribs.id === id)
      )
        errors.push(file + ' → ' + ref + ' (anchor)')
    }
  }
}
assert.deepEqual(errors, [])
const articles = [...pages.keys()].filter((f) => f.startsWith('/posts/')).length
assert.equal(pages.get('/index.html')('.post-link').length, articles)
assert.equal(pages.get('/archive/index.html')('.entry').length, articles)
assert.equal(load(read('/rss.xml'), { xml: true })('item').length, articles)
assert.equal(load(read('/sitemap.xml'), { xml: true })('url').length, pages.size - 1)
console.log('Verified:', { pages: pages.size, articles, links, anchors, images })
