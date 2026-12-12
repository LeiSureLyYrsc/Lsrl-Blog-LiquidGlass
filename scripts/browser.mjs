import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { preview } from 'vite'

const server = await preview({ preview: { host: '127.0.0.1', port: 4187 } })
const url = server.resolvedUrls.local[0]
let browser
try {
  browser = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL || 'msedge',
    args: ['--enable-unsafe-swiftshader'],
  })
  const errors = []
  for (const width of [1366, 390]) {
    const p = await browser.newPage({
      viewport: { width, height: 850 },
      colorScheme: 'light',
      isMobile: width < 500,
      hasTouch: width < 500,
    })
    p.setDefaultTimeout(10000)
    await p.route('**/*', (r) => (r.request().url().startsWith(url) ? r.continue() : r.abort()))
    p.on('pageerror', (e) => errors.push(e.message))
    p.on('response', (r) => {
      if (r.status() >= 400) errors.push(r.url())
    })
    const button = (name) => p.getByRole('button', { name, exact: true })
    const checkWidth = async () => {
      const delta = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)
      assert.ok(delta <= 0, p.url() + ' overflow ' + delta)
    }
    await p.context().grantPermissions(['clipboard-read', 'clipboard-write'], { origin: url })
    let loads = 0
    p.on('request', (r) => {
      if (r.isNavigationRequest() && r.frame() === p.mainFrame()) loads++
    })
    const settle = () =>
      p.evaluate(async () => {
        await document.activeViewTransition?.finished
      })
    const tab = (path) => p.locator('header nav a[href="' + path + '"]')
    // A slow wallpaper must hold the cover, not freeze the slide or show a blank homepage.
    let release
    const wallpaper = new Promise((resolve) => {
      release = resolve
    })
    await p.route(
      '**/art/murasame.webp',
      async (route) => {
        await wallpaper
        await route.continue()
      },
      { times: 1 },
    )
    await p.goto(url, { waitUntil: 'domcontentloaded' })
    await p.waitForFunction(() => {
      const slider = document.querySelector('#opening [role=slider]')
      const progress = Number(slider?.getAttribute('aria-valuenow'))
      return progress > 0 && progress < 100
    })
    await p.locator('#opening [data-state=pending]').waitFor()
    assert.ok(await p.locator('#root').evaluate((el) => el.inert))
    release()
    await p.locator('html[data-sweep] canvas[data-sweep-band]').waitFor({ state: 'attached' })
    await p.locator('#opening').waitFor({ state: 'detached' })
    await p.locator('canvas[data-sweep-band]').waitFor({ state: 'detached' })
    assert.equal(await p.locator('#root').evaluate((el) => el.inert), false)
    await p.waitForSelector('[data-glass-ready]')
    await checkWidth()
    await p.getByLabel('列表视图').first().click()
    await p.locator('.list-view').waitFor()
    await p.getByLabel('网格视图').first().click()
    await p.locator('.grid-view').waitFor()
    assert.equal(await p.locator('.tools button').count(), 2)
    const centered = async (selector) => {
      const offset = await p.locator(selector).evaluate((el) => {
        const { left, right } = el.getBoundingClientRect()
        return (left + right - window.innerWidth) / 2
      })
      assert.ok(Math.abs(offset) <= 1, selector + ' offset: ' + offset)
    }
    await p.locator('.identity[data-glass-ready]').waitFor()
    await centered('.identity')
    await p.locator('.nav-track[data-glass-ready]').waitFor()
    assert.equal(await button('通透一下').innerText(), '')
    assert.ok(await button('通透一下').locator('svg').isVisible())
    const sweep = async (name) => {
      const path = p.url()
      await button(name).click()
      await p.locator('html[data-sweep] canvas[data-sweep-band]').waitFor({ state: 'attached' })
      if (name.startsWith('复制')) {
        // The success status lands inside the sweep and can reset before the last particle disappears.
        await p.waitForFunction(() =>
          document.querySelector('main [role=status]')?.textContent.includes('已复制'),
        )
      }
      await p.locator('canvas[data-sweep-band]').waitFor({ state: 'detached' })
      assert.equal(p.url(), path)
    }
    await sweep('通透一下')
    await button('切换到暗色模式').click()
    await p.locator('html.dark .identity[data-glass-tone=dark]').waitFor()
    assert.equal(await p.evaluate(() => localStorage.getItem('theme')), 'dark')
    await p.keyboard.press('Control+k')
    const field = p.locator('[role=search] input').first()
    await field.fill('Cloudflare')
    await p.locator('[role=option]').first().waitFor()
    await centered('.finder [data-glass-host]:has(input)')
    await field.press('Enter')
    await p.waitForURL('**/posts/cloudflare/**')
    await p.locator('html.dark .reading-glass[data-glass-ready]').waitFor()
    assert.match(
      await p.locator('.wallpaper').evaluate((el) => getComputedStyle(el).backgroundImage),
      /murasame.webp/,
    )
    assert.ok(await p.locator('.reading-glass').evaluate((el) => el.clientHeight <= innerHeight + 104))
    await settle()
    assert.equal(loads, 1, 'search must not reload document')
    const postURL = p.url()
    assert.equal(
      new URL(await p.locator('link[rel=canonical]').getAttribute('href')).pathname,
      new URL(postURL).pathname,
    )
    await button('放大字号').click()
    assert.equal(await p.locator('.reader .prose').evaluate((el) => getComputedStyle(el).fontSize), '18px')
    await sweep('复制链接')
    assert.equal(await p.evaluate(() => navigator.clipboard.readText()), postURL)
    if (width < 500) await p.locator('summary').click()
    const panel = width < 500 ? '.mobile-toc' : '.toc'
    await p.locator(panel + ' .directory-glass[data-glass-tone=dark]').waitFor()
    const toc = width < 500 ? 'details a' : '.toc-list a'
    const chapter = p.locator(toc).nth(1)
    await chapter.scrollIntoViewIfNeeded()
    const beforeAnchor = await p.evaluate(() => scrollY)
    await chapter.click()
    assert.equal(decodeURIComponent(new URL(p.url()).hash), '#开始配置')
    await checkWidth()
    await p.waitForFunction(
      () => Math.abs(document.getElementById('开始配置').getBoundingClientRect().top - 30) < 3,
    )
    const y = await p.evaluate(() => scrollY)
    if (width > 500)
      assert.equal(await p.locator('.toc-list a').nth(1).getAttribute('aria-current'), 'location')
    await p
      .locator('.pager a')
      .first()
      .evaluate((a) => a.click())
    await p.waitForURL('**/posts/authentik/**')
    await settle()
    assert.ok(Math.abs(await p.evaluate(() => scrollY)) <= 1, 'new article starts at the top')
    await p.goBack()
    await p.waitForSelector('.reader #开始配置')
    await settle()
    assert.ok(Math.abs((await p.evaluate(() => scrollY)) - y) < 3, 'history scroll restored')
    await p.goBack()
    await p.waitForURL(postURL)
    const restoredAnchor = await p.evaluate(() => scrollY)
    assert.ok(
      Math.abs(restoredAnchor - beforeAnchor) <= 1,
      'pre-anchor scroll ' + beforeAnchor + ' → ' + restoredAnchor,
    )
    await p.goForward()
    await p.waitForFunction(() => scrollY > 400)
    await tab('/archive/').click()
    await p.waitForURL('**/archive/')
    await settle()
    await p.getByText('Linux', { exact: true }).first().click()
    await p.waitForFunction(() => document.querySelectorAll('.entry').length === 4)
    await checkWidth()
    const from = await tab('/archive/').boundingBox()
    const to = await tab('/about/').boundingBox()
    const x = from.x + from.width / 2,
      y0 = from.y + from.height / 2,
      end = to.x + to.width / 2
    const before = await p.evaluate(() => history.length)
    if (width < 500) {
      const cdp = await p.context().newCDPSession(p)
      const touch = (type, x) =>
        cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y: y0 }] })
      await touch('touchStart', x)
      for (let n = 1; n <= 6; n++) await touch('touchMove', x + ((end - x) * n) / 6)
      await touch('touchEnd')
      await cdp.detach()
    } else {
      await p.mouse.move(x, y0)
      await p.mouse.down()
      await p.mouse.move(end, y0, { steps: 8 })
      await p.mouse.up()
    }
    await p.waitForURL('**/about/')
    await settle()
    assert.equal(await p.evaluate(() => history.length), before + 1, 'drag must only navigate once')
    await p.locator('.about .reading-glass[data-glass-ready]').waitFor()
    await centered('.about .prose')
    assert.equal(await p.locator('.about h1').evaluate((el) => getComputedStyle(el).textAlign), 'center')
    await tab('/about/').press('ArrowLeft')
    await p.waitForURL('**/friends/')
    await settle()
    assert.equal(await tab('/friends/').getAttribute('aria-selected'), 'true')
    await sweep('复制本站信息')
    assert.match(await p.evaluate(() => navigator.clipboard.readText()), /Murasame's Habitat/)
    await p.goBack()
    await p.waitForURL('**/about/')
    await p.goBack()
    await p.waitForFunction(() => document.querySelectorAll('.entry').length === 4)
    await settle()
    // A second choice must supersede a pending fetch, not add a stale visit.
    const count = await p.evaluate(() => history.length)
    const pending = p.waitForRequest('**/donate/')
    await p.route(
      '**/donate/',
      async (route) => {
        await p.waitForURL(url)
        await route.continue().catch(() => {})
      },
      { times: 1 },
    )
    await tab('/donate/').click()
    await pending
    await tab('/').click()
    await p.waitForURL(url)
    await settle()
    assert.ok(await p.locator('.home').isVisible())
    assert.ok((await p.evaluate(() => history.length)) <= count)
    assert.equal(loads, 1, 'links, drag and history must reuse a single document')
    await p.reload({ waitUntil: 'domcontentloaded' })
    assert.equal(await p.locator('#opening').isVisible(), false, 'no second slide on reload')
    for (const path of ['about', 'friends', 'donate', 'contact', 'posts/blog/add-friend-links']) {
      await p.goto(url + path + '/')
      await checkWidth()
      assert.ok(await p.locator('.prose').innerText())
    }
    await p.locator('html.dark .reading-glass[data-glass-tone=dark]').waitFor()
    assert.equal(await p.locator('html').getAttribute('data-theme'), 'dark')
    await button('切换到浅色模式').click()
    await p.locator('html:not(.dark) .reading-glass[data-glass-tone=light]').waitFor()
    await p.emulateMedia({ reducedMotion: 'reduce', colorScheme: 'dark' })
    await p.reload()
    await p.waitForSelector('.wordmark[data-glass-ready]')
    assert.equal(await p.locator('html.dark').count(), 0)
    await button('通透一下').click()
    await button('复制链接').click()
    await p.waitForFunction(() =>
      document.querySelector('.reading-tools [role=status]')?.textContent.includes('已复制'),
    )
    assert.equal(await p.locator('canvas[data-sweep-band]').count(), 0)
    await p.evaluate(() => sessionStorage.removeItem('journal-opened'))
    await p.goto(url, { waitUntil: 'domcontentloaded' })
    assert.equal(await p.locator('#opening').isVisible(), false, 'reduced motion skips intro')
    console.log(
      width,
      'px: opening, theme, sweep, navigation, glass, search, archive, anchors and content passed',
    )
    await p.close()
  }
  assert.deepEqual(errors, [])
} finally {
  await browser?.close()
  await server.close()
}
