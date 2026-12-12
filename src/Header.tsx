import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Archive,
  BookOpen,
  FileText,
  Heart,
  House,
  Moon,
  Search,
  Sun,
  Waves,
  UserRound,
  Users,
  X,
} from 'lucide-react'
import { GlassButton, GlassLayer, GlassLens } from '@/components/liquid-glass'
import { sweepFrom, sweepPage } from '@/components/liquid-glass/glass-sweep'
import { GlassSearch } from '@/components/liquid-glass/glass-search'
import { pages, type Page, type Post } from './model'
import { selectResult } from './navigation'

const nav = [
  ['/', House],
  ['/archive/', Archive],
  ['/friends/', Users],
  ['/about/', UserRound],
  ['/donate/', Heart],
] as const

// From the trailing colour to the leading edge: dusk, sky, jade and foam.
export const bloom = {
  from: 'center',
  colors: ['#413494', '#2475ed', '#18d7bc', '#e4fffa'],
  tune: {
    wave: {
      strength: 1.15,
      gatherGlow: 0.36,
      aberration: 0.5,
      particleLife: 1.65,
      hairlineFade: 1.2,
      rimFade: 1.8,
      travel: 2.8,
    },
  },
} as const

function Appearance() {
  const [dark, setDark] = useState(false)
  useEffect(() => {
    const system = matchMedia('(prefers-color-scheme: dark)')
    const root = document.documentElement
    const sync = () => {
      if (!root.dataset.theme) root.classList.toggle('dark', system.matches)
      setDark(root.classList.contains('dark'))
    }
    sync()
    system.addEventListener('change', sync)
    return () => system.removeEventListener('change', sync)
  }, [])
  const toggle = () => {
    const root = document.documentElement
    const next = root.classList.toggle('dark')
    setDark(next)
    root.dataset.theme = next ? 'dark' : 'light'
    try {
      localStorage.setItem('theme', root.dataset.theme)
    } catch {
      /* session only */
    }
  }
  const label = dark ? '切换到浅色模式' : '切换到暗色模式'
  return (
    <div className="tools">
      <GlassButton
        size="lg"
        tint={0.56}
        className="shine w-12 !px-0"
        aria-label="通透一下"
        title="通透一下"
        onClick={(event) => {
          const button = event.currentTarget
          // This is a replayable effect, not a simulated async task or a route change.
          sweepPage({
            ...sweepFrom(button, bloom.from),
            ...bloom,
            under: null,
            work: document.fonts.ready,
            change: () => {},
          })
        }}
      >
        <Waves />
      </GlassButton>
      <GlassButton
        size="lg"
        tint={0.56}
        className="w-12 !px-0"
        title={label}
        aria-label={label}
        onClick={toggle}
      >
        {dark ? <Sun /> : <Moon />}
      </GlassButton>
    </div>
  )
}

function Finder({ posts }: { posts: Post[] }) {
  const [open, setOpen] = useState(false)
  const field = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLDivElement>(null)
  const layers = useMemo(
    () => [
      {
        value: 'posts',
        label: '文章',
        icon: <FileText />,
        items: posts.map((p) => ({
          value: p.path,
          label: p.title,
          description: p.date + ' · ' + p.category,
          keywords: [...p.tags, p.category, p.summary],
        })),
      },
      {
        value: 'pages',
        label: '页面',
        icon: <BookOpen />,
        items: Object.entries(pages).map(([value, label]) => ({ value, label })),
      },
    ],
    [posts],
  )
  useEffect(() => {
    function key(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setOpen(true)
        field.current?.querySelector('input')?.focus()
      }
    }
    document.addEventListener('keydown', key)
    return () => document.removeEventListener('keydown', key)
  }, [])
  useEffect(() => {
    if (!open) return
    const input = field.current?.querySelector('input')
    input?.focus()
    const outside = (e: Event) => {
      if (!field.current?.contains(e.target as Node) && !trigger.current?.contains(e.target as Node))
        setOpen(false)
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('focusin', outside)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('focusin', outside)
    }
  }, [open])
  return (
    <>
      <div ref={trigger}>
        <GlassButton
          className="w-12 !px-0"
          size="lg"
          tint={0.56}
          aria-label={open ? '关闭搜索' : '搜索'}
          aria-expanded={open}
          aria-keyshortcuts="Control+k Meta+k"
          title="搜索 (Ctrl / ⌘ K)"
          onClick={() => setOpen(!open)}
        >
          {open ? <X /> : <Search />}
        </GlassButton>
      </div>
      {open && (
        <div
          ref={field}
          className="finder"
          role="search"
          onKeyDownCapture={(e) => {
            if (e.key === 'Escape' && !field.current?.querySelector('input')?.value) {
              setOpen(false)
              trigger.current?.querySelector('button')?.focus()
            }
          }}
        >
          <GlassSearch
            arrive
            className="w-full"
            layers={layers}
            label="站内搜索"
            placeholder="搜索文章、标签或页面"
            empty="没有找到匹配的内容"
            limit={6}
            tint={0.89}
            onAction={(item) => {
              setOpen(false)
              selectResult(item.value)
            }}
          />
        </div>
      )}
    </>
  )
}

function Navigation({ path }: { path: string }) {
  const selected = path.startsWith('/posts/') ? '/archive/' : path === '/contact/' ? '/about/' : path
  const active = Math.max(
    0,
    nav.findIndex(([href]) => href === selected),
  )
  const start = useRef<number | null>(null)
  const dragged = useRef(false)
  return (
    <nav aria-label="站点导航">
      <div
        className="nav-track"
        data-glass-host=""
        role="tablist"
        aria-label="主导航"
        onPointerDown={(event) => {
          if (!event.isPrimary) return
          start.current = event.clientX
          dragged.current = false
        }}
        onPointerMove={(event) => {
          if (event.isPrimary && start.current !== null && Math.abs(event.clientX - start.current) >= 4)
            dragged.current = true
        }}
        onPointerCancel={() => {
          start.current = null
          dragged.current = false
        }}
        onPointerUp={(event) => {
          if (!event.isPrimary) return
          start.current = null
          if (!dragged.current) return
          const end = document.elementFromPoint(event.clientX, event.clientY)?.closest('a')
          if (!end || !event.currentTarget.contains(end)) return
          end.focus({ preventScroll: true })
          // A drag normally dispatches a click from GlassLens during pointerup.
          // Respect that selection, including when the release straddles two tabs.
          const track = event.currentTarget
          let delivered = false
          const mark = () => {
            delivered = true
          }
          track.addEventListener('click', mark, { once: true })
          requestAnimationFrame(() => {
            track.removeEventListener('click', mark)
            if (!delivered && end.getAttribute('aria-selected') !== 'true') end.click()
          })
        }}
        onClickCapture={(event) => {
          // Don't follow a compatibility click synthesized on the touch-start tab.
          if (dragged.current && event.detail > 0) {
            event.preventDefault()
            event.stopPropagation()
          }
        }}
        onKeyDown={(event) => {
          const tabs = [...event.currentTarget.querySelectorAll('a')]
          const index = tabs.indexOf(event.target as HTMLAnchorElement)
          const keys: Record<string, number> = {
            ArrowRight: (index + 1) % tabs.length,
            ArrowLeft: (index + tabs.length - 1) % tabs.length,
            Home: 0,
            End: tabs.length - 1,
            ' ': index,
          }
          const tab = tabs[keys[event.key]]
          if (!tab || event.altKey || event.metaKey || event.ctrlKey) return
          event.preventDefault()
          tab.focus()
          tab.click()
        }}
      >
        <GlassLayer
          swell={false}
          blur={9}
          tint={0.58}
          optics={{ dark: { tint: 0.67, tintColor: '#101b30' } }}
        />
        <GlassLens value={nav[active][0]} orientation="horizontal" />
        {nav.map(([url, Icon], i) => (
          <a
            key={url}
            href={url}
            role="tab"
            draggable={false}
            className="nav-link"
            aria-selected={i === active}
            aria-controls="content"
            tabIndex={i === active ? 0 : -1}
            aria-current={url === path ? 'page' : undefined}
          >
            {i === active && (
              <span
                aria-hidden="true"
                data-glass-highlight=""
                className="absolute inset-0 rounded-full bg-white [[data-glass-moving]_&]:opacity-0"
              />
            )}
            <span className="nav-label">
              <Icon aria-hidden="true" />
              {pages[url]}
            </span>
          </a>
        ))}
      </div>
    </nav>
  )
}

export function Header({ page }: { page: Page }) {
  return (
    <>
      <div className="wallpaper" aria-hidden="true" />
      <a className="skip" href="#content">
        跳到正文
      </a>
      <header className="site-head">
        <GlassButton size="lg" tint={0.6} asChild>
          <a className="wordmark" href="/" aria-label="Murasame 首页">
            <img src="/favicon/Murasame-logo.jpg" alt="" width="36" height="36" />
            <span>Murasame</span>
          </a>
        </GlassButton>
        <div className="navigation">
          <Navigation path={page.path} />
          <Finder key={page.path} posts={page.posts} />
        </div>
        <Appearance />
      </header>
    </>
  )
}
