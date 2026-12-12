import './style.css'
import { flushSync } from 'react-dom'
import { hydrateRoot } from 'react-dom/client'
import { App } from './App'
import { Opening } from './Opening'
import { installNavigation, readPage } from './navigation'

const page = readPage(document)
const app = document.getElementById('root')!
const root = hydrateRoot(app, <App page={page} />)
const cover = document.getElementById('opening')!
if (page.path === '/' && document.documentElement.hasAttribute('data-opening')) {
  app.inert = true
  const opening = hydrateRoot(cover, <Opening />)
  const reveal = () => {
    document.documentElement.removeAttribute('data-opening')
    app.inert = false
    opening.unmount()
    cover.remove()
    try {
      sessionStorage.setItem('journal-opened', '1')
    } catch {
      /* storage disabled */
    }
  }
  document.addEventListener('journal:opened', reveal, { once: true })
} else {
  document.documentElement.removeAttribute('data-opening')
  cover.remove()
}
installNavigation(page, (next) => {
  flushSync(() => root.render(<App page={next} />))
})
