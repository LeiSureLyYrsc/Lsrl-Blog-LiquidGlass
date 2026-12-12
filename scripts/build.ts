import { build } from 'vite'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { collect } from './content'
import { render } from './render'
import { feeds } from './feeds'

const routes = collect()
await build()
const template = readFileSync('dist/index.html', 'utf8')
for (const [path, page] of routes) {
  const file = 'dist' + path + (path.endsWith('/') ? 'index.html' : '')
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, render(template, page))
}
for (const [path, data] of feeds(routes)) writeFileSync('dist' + path, data)
console.log('Static HTML:', routes.size, 'pages including 404')
