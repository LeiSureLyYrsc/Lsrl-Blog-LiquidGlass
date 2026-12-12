import { pages, type Page } from './model'

// Read the same static HTML on initial load and on subsequent visits. Never
// execute the fetched document's scripts or hydrate a second React root.
export function readPage(doc: Document): Page {
  const page = JSON.parse(doc.getElementById('route')!.textContent!)
  page.html = doc.querySelector('.prose')?.innerHTML
  return page
}

// Search and ordinary anchors use exactly the same navigation path.
export function selectResult(path: string) {
  document.dispatchEvent(new CustomEvent('journal:open', { detail: path }))
}

const headFields = ['link[rel=canonical]', 'meta[name=description]', 'meta[property^="og:"]'].join(',')
function snapshot(doc: Document, page = readPage(doc)) {
  // Import only metadata, so cached pages don't retain detached HTML documents.
  const fields = [...doc.head.querySelectorAll(headFields)].map((el) => document.importNode(el, true))
  return { page, title: doc.title, fields }
}

export function installNavigation(initial: Page, render: (next: Page) => void) {
  const cache = new Map([[initial.path, snapshot(document, initial)]])
  const paths = new Set([...Object.keys(pages), ...initial.posts.map((post) => post.path)])
  // A host can serve 404.html at an arbitrary URL, including during Back.
  const initialURL = location.pathname
  let current = initial.path
  let pending: AbortController | undefined
  let transition: ViewTransition | undefined
  let entry = history.state?.journal ?? 0
  let serial = entry
  const positions = new Map<number, { y: number; open: boolean }>()
  history.scrollRestoration = 'manual'
  history.replaceState({ ...history.state, journal: entry }, '')

  function move(url: URL, back: boolean, changed: boolean) {
    const restored = back ? positions.get(entry) : undefined
    const main = document.getElementById('content')!
    if (changed && !document.activeElement?.closest('.site-head nav')) main.focus({ preventScroll: true })
    let target: HTMLElement | null = null
    if (url.hash) {
      try {
        target = document.getElementById(decodeURIComponent(url.hash.slice(1)))
      } catch {
        /* invalid fragment */
      }
    }
    const details = main.querySelector('details')
    if (restored && details) details.open = restored.open
    if (restored || !target) window.scrollTo({ top: restored?.y ?? 0, behavior: 'instant' })
    else {
      if (target === main) main.focus({ preventScroll: true })
      target.scrollIntoView({ behavior: changed || back ? 'instant' : 'auto' })
    }
  }

  async function navigate(url: URL, back = false) {
    pending?.abort()
    transition?.skipTransition()
    const request = new AbortController()
    pending = request
    const path = url.pathname === initialURL ? initial.path : url.pathname.replace(/index\.html$/, '')
    const changed = path !== current
    let next = cache.get(path)
    try {
      if (changed && !next) {
        const response = await fetch(url, { headers: { Accept: 'text/html' }, signal: request.signal })
        if (!response.ok) throw new Error('Page not found')
        const doc = new DOMParser().parseFromString(await response.text(), 'text/html')
        next = snapshot(doc)
        if (next.page.path !== path) throw new Error('Mismatched page')
        cache.set(path, next)
      }
    } catch {
      if (!request.signal.aborted) {
        if (back) location.replace(url)
        else location.assign(url)
      }
      return
    }
    if (request.signal.aborted) return
    const commit = () => {
      if (request.signal.aborted) return
      positions.set(entry, { y: window.scrollY, open: !!document.querySelector('.reader details[open]') })
      if (back) entry = history.state?.journal ?? ++serial
      else if (url.href !== location.href) {
        entry = ++serial
        history.pushState({ journal: entry }, '', url)
      }
      if (changed && next) {
        current = path
        document.title = next.title
        document.head.querySelectorAll(headFields).forEach((node) => node.remove())
        document.head.append(...next.fields.map((node) => node.cloneNode(true)))
        const { html, ...data } = next.page
        document.getElementById('route')!.textContent = JSON.stringify(data)
        render(next.page)
      }
      move(url, back, changed)
    }
    if (changed && document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      transition = document.startViewTransition(commit)
      // A subsequent choice can skip the animation while snapshots are being
      // prepared. Only ready rejects on a skip; finished still tracks the commit.
      void transition.ready.catch(() => {})
      await transition.finished
      if (!request.signal.aborted) transition = undefined
    } else commit()
  }

  document.addEventListener('click', (event) => {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    )
      return
    const a = event.target instanceof Element && event.target.closest<HTMLAnchorElement>('a[href]')
    if (!a || a.hasAttribute('download') || (a.target && a.target !== '_self')) return
    const url = new URL(a.href)
    if (
      url.origin !== location.origin ||
      (url.pathname !== initialURL && !paths.has(url.pathname.replace(/index\.html$/, '')))
    )
      return
    event.preventDefault()
    void navigate(url)
  })
  document.addEventListener('journal:open', (event) => {
    void navigate(new URL((event as CustomEvent<string>).detail, location.href))
  })
  window.addEventListener('popstate', () => void navigate(new URL(location.href), true))
}
