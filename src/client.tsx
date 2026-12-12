import './style.css'
import { flushSync } from 'react-dom'
import { hydrateRoot } from 'react-dom/client'
import { App } from './App'
import { installNavigation, readPage } from './navigation'

const page = readPage(document)
const root = hydrateRoot(document.getElementById('root')!, <App page={page} />)
installNavigation(page, (next) => {
  flushSync(() => root.render(<App page={next} />))
})
