import { useEffect, useLayoutEffect, useMemo, useState, type CSSProperties } from 'react'
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Link2,
  ListTree,
  Minus,
  Plus,
  ArrowUpRight,
  CalendarDays,
  ChevronRight,
  Clock3,
  Github,
  LayoutGrid,
  List,
  Mail,
  MessageCircle,
  Rss,
} from 'lucide-react'
import {
  GlassActionButton,
  GlassButton,
  GlassButtonGroup,
  GlassButtonGroupItem,
  GlassButtonGroupText,
  GlassCard,
  GlassLayer,
  GlassTabs,
} from '@/components/liquid-glass'
import { Header, bloom } from './Header'
import { site, type Heading, type Page, type Post } from './model'
import friends from './friends.json'
import donors from './donate.json'

function Profile() {
  const links = [
    [site.github, 'GitHub', Github],
    [site.email, '电子邮件', Mail],
    [site.qq, 'QQ群', MessageCircle],
    ['/rss.xml', 'RSS 订阅', Rss],
  ] as const
  return (
    <section className="profile" aria-label="博主">
      <a className="avatar" href="/about/">
        <img src={site.avatar} width="104" height="104" alt="关于 Murasame" />
      </a>
      <GlassCard className="identity rounded-[30px]" blur={10} tint={0.46}>
        <h1>{site.title}</h1>
        <p>{site.greeting}</p>
      </GlassCard>
      <div className="socials">
        {links.map(([url, label, Icon]) => (
          <GlassButton key={url} tint={0.52} className="w-10 !px-0" asChild>
            <a href={url} aria-label={label} title={label}>
              <Icon />
            </a>
          </GlassButton>
        ))}
      </div>
    </section>
  )
}

function Meta({ post }: { post: Post }) {
  return (
    <div className="meta">
      <span>
        <CalendarDays aria-hidden="true" />
        <time dateTime={post.date}>{post.date.replaceAll('-', '.')}</time>
      </span>
      <span>
        <Clock3 aria-hidden="true" />
        {post.minutes} 分钟
      </span>
    </div>
  )
}

function Home({ posts }: { posts: Post[] }) {
  const [view, setView] = useState('grid')
  useLayoutEffect(() => {
    try {
      if (localStorage.getItem('reading-view') === 'list') setView('list')
    } catch {
      /* default */
    }
  }, [])
  return (
    <>
      <Profile />
      <div className="shelf">
        <h2>最新文章</h2>
        <GlassTabs
          aria-label="文章视图"
          className="bg-white/80! dark:bg-slate-900/85! shadow-sm"
          value={view}
          onValueChange={(value) => {
            setView(value)
            try {
              localStorage.setItem('reading-view', value)
            } catch {
              /* session only */
            }
          }}
          options={[
            { value: 'grid', label: '', icon: <LayoutGrid />, 'aria-label': '网格视图' },
            { value: 'list', label: '', icon: <List />, 'aria-label': '列表视图' },
          ]}
        />
      </div>
      <div className={'articles ' + view + '-view'}>
        {posts.map((post, i) => (
          <article key={post.path}>
            <a className="post-link" href={post.path}>
              <GlassCard className="post-card rounded-[26px]" blur={14} tint={0.79}>
                <div className="art">
                  <img src={post.cover} loading={i < 3 ? 'eager' : 'lazy'} alt="" width="450" height="309" />
                </div>
                <div className="caption">
                  <Meta post={post} />
                  <h3>{post.title}</h3>
                  <p>{post.summary}</p>
                  <div className="labels">
                    {post.tags.slice(0, 3).map((t) => (
                      <span key={t}>#{t}</span>
                    ))}
                    <ArrowUpRight aria-hidden="true" />
                  </div>
                </div>
              </GlassCard>
            </a>
          </article>
        ))}
      </div>
    </>
  )
}

// Keep the host separate from the copy so neither text nor the sticky rail
// ends up in the refracted wallpaper. Even long pages use a viewport-sized texture.
function PaperSurface() {
  return (
    <div className="reader-surface" data-glass-skip="" aria-hidden="true">
      <div data-glass-host="" className="reading-glass">
        <GlassLayer
          swell={false}
          blur={22}
          tint={0.73}
          except="main"
          optics={{
            bendMode: 'bezel',
            rimShine: 0.7,
            refraction: 1.3,
            frostEdge: 0.35,
            saturation: 0.86,
            shadow: 0,
            light: 0.6,
            cursorLight: false,
            dark: { tint: 0.77, tintColor: '#101b30' },
          }}
        />
      </div>
    </div>
  )
}

function DirectorySurface() {
  return (
    <div className="directory-glass" data-glass-host="" data-glass-skip="" aria-hidden="true">
      <GlassLayer
        swell={false}
        blur={12}
        tint={0.61}
        except="main"
        optics={{
          bendMode: 'bezel',
          refraction: 1.55,
          rimShine: 0.88,
          frostEdge: 0.28,
          shadow: 0,
          dark: { tint: 0.68, tintColor: '#101b30' },
        }}
      />
    </div>
  )
}

function Archive({ posts }: { posts: Post[] }) {
  const [current, setCurrent] = useState('全部')
  const categories = ['全部', ...new Set(posts.map((post) => post.category))]
  useLayoutEffect(() => {
    if (history.state?.category) setCurrent(history.state.category)
  }, [])
  const groups = new Map<string, Post[]>()
  for (const post of posts) {
    if (current !== '全部' && post.category !== current) continue
    const year = post.date.slice(0, 4)
    if (!groups.has(year)) groups.set(year, [])
    groups.get(year)!.push(post)
  }
  return (
    <section className="paper archive">
      <PaperSurface />
      <h1>文章归档</h1>
      <div className="filters">
        <GlassTabs
          aria-label="文章分类"
          value={current}
          onValueChange={(category) => {
            setCurrent(category)
            history.replaceState({ ...history.state, category }, '')
          }}
          options={categories.map((label) => ({ label, value: label }))}
        />
      </div>
      <div aria-live="polite">
        {Array.from(groups, ([year, entries]) => (
          <section key={year}>
            <h2>
              {year}
              <small>{entries.length} 篇</small>
            </h2>
            {entries.map((post) => (
              <a key={post.path} className="entry" href={post.path}>
                <time dateTime={post.date}>{post.date.slice(5).replace('-', '.')}</time>
                <strong>{post.title}</strong>
                <ChevronRight aria-hidden="true" />
              </a>
            ))}
          </section>
        ))}
      </div>
    </section>
  )
}

function Portrait({ name, avatar }: { name: string; avatar: string }) {
  const [failed, setFailed] = useState(false)
  return (
    <span className="portrait">
      {failed ? (
        name[0]
      ) : (
        <img
          src={avatar.replace('http://q.qlogo.cn', 'https://q.qlogo.cn')}
          alt=""
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setFailed(true)}
        />
      )}
    </span>
  )
}

function CopyAction({
  label,
  text,
  tinted = false,
}: {
  label: string
  text: () => string
  tinted?: boolean
}) {
  return (
    <GlassActionButton
      material={tinted ? 'tinted' : 'clear'}
      className={tinted ? 'bg-blue-600 text-white' : ''}
      tint={0.58}
      icon={<Link2 />}
      pendingLabel="复制中"
      successLabel="已复制"
      errorLabel="复制失败"
      sweep={bloom}
      resetAfter={2200}
      onAction={() => navigator.clipboard.writeText(text())}
    >
      {label}
    </GlassActionButton>
  )
}

function Special({ page }: { page: Page }) {
  return (
    <article className={page.path === '/about/' ? 'paper info about' : 'paper info'}>
      <PaperSurface />
      <h1>{page.title}</h1>
      {page.path === '/about/' && (
        <img className="banner" src="/images/Murasame-Banner.jpg" alt="樱花下的丛雨" />
      )}
      {page.path === '/friends/' &&
        friends.map((group) => (
          <section key={group.title}>
            <h2>{group.title}</h2>
            <div className="people">
              {group.links.map((friend) => (
                <a key={friend.url} href={friend.url} target="_blank" rel="noreferrer">
                  <Portrait {...friend} />
                  <span>
                    <b>{friend.name}</b>
                    <small>{friend.description}</small>
                  </span>
                  <ArrowUpRight aria-hidden="true" />
                </a>
              ))}
            </div>
          </section>
        ))}
      <div className="prose" dangerouslySetInnerHTML={{ __html: page.html! }} />
      {page.path === '/friends/' && (
        <CopyAction
          tinted
          label="复制本站信息"
          text={() => document.querySelector('.info .prose pre')!.textContent!}
        />
      )}
      {page.path === '/donate/' && (
        <section>
          <h2>感谢赞助</h2>
          <div className="people">
            {donors.map((d) => (
              <div key={d.name}>
                <Portrait {...d} />
                <b>{d.name}</b>
                <span>{d.number}</span>
              </div>
            ))}
          </div>
        </section>
      )}
    </article>
  )
}

function Contents({ chapters }: { chapters: Heading[] }) {
  const [active, setActive] = useState(chapters[0]?.id)
  const [progress, setProgress] = useState(0)
  useEffect(() => {
    const sections = chapters.map(({ id }) => document.getElementById(id)!)
    const article = document.querySelector('.reader')!
    function update() {
      const rect = article.getBoundingClientRect()
      const fraction = -rect.top / Math.max(1, rect.height - window.innerHeight)
      const atEnd = rect.bottom <= window.innerHeight + 1
      const section = atEnd ? sections.at(-1) : sections.findLast((h) => h.getBoundingClientRect().top <= 100)
      setActive(section?.id ?? chapters[0]?.id)
      setProgress(atEnd ? 100 : Math.max(0, Math.round(fraction * 100)))
    }
    const resize = new ResizeObserver(update)
    resize.observe(article)
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    update()
    return () => {
      resize.disconnect()
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [chapters])
  useEffect(() => {
    const item = document.querySelector<HTMLElement>('.toc-list [aria-current]')
    const box = item?.parentElement
    if (!item || !box) return
    if (
      item.offsetTop < box.scrollTop ||
      item.offsetTop + item.offsetHeight > box.scrollTop + box.clientHeight
    )
      box.scrollTop = item.offsetTop - box.clientHeight / 3
  }, [active])
  if (!chapters.length) return null
  return (
    <aside className="toc" aria-label="文章目录">
      <DirectorySurface />
      <h2>
        <ListTree aria-hidden="true" />
        文章目录<span>{progress}%</span>
      </h2>
      <progress aria-label="阅读进度" value={progress} max={100} />
      <div className="toc-list">
        {chapters.map((h) => (
          <a
            className={'depth-' + h.level}
            key={h.id}
            href={'#' + h.id}
            aria-current={active === h.id ? 'location' : undefined}
          >
            {h.title}
          </a>
        ))}
      </div>
    </aside>
  )
}

function Reader({ page, post }: { page: Page; post: Post }) {
  const index = page.posts.indexOf(post)
  const chapters = useMemo(() => page.headings?.filter((h) => h.level <= 3) ?? [], [page.headings])
  const [size, setSize] = useState(17)
  useLayoutEffect(() => {
    try {
      const saved = Number(localStorage.getItem('reader-size'))
      if (saved >= 14 && saved <= 24) setSize(saved)
    } catch {
      /* storage disabled */
    }
  }, [])
  function resize(value: number) {
    setSize(value)
    try {
      localStorage.setItem('reader-size', String(value))
    } catch {
      /* session only */
    }
  }
  return (
    <>
      <aside className="reading-tools" aria-label="阅读工具">
        <GlassButtonGroup material="clear" tint={0.62} aria-label="正文字号">
          <GlassButtonGroupItem
            aria-label="缩小字号"
            title="缩小字号"
            disabled={size <= 14}
            onClick={() => resize(size - 1)}
          >
            <Minus />
          </GlassButtonGroupItem>
          <GlassButtonGroupText className="px-2! max-[370px]:px-0!">
            <output aria-label="当前字号">{size} px</output>
          </GlassButtonGroupText>
          <GlassButtonGroupItem
            aria-label="放大字号"
            title="放大字号"
            disabled={size >= 24}
            onClick={() => resize(size + 1)}
          >
            <Plus />
          </GlassButtonGroupItem>
        </GlassButtonGroup>
        <CopyAction label="复制链接" text={() => new URL(post.path, location.origin).href} />
        <div className="jump">
          <GlassButton
            tint={0.56}
            className="w-10 !px-0"
            aria-label="回到顶部"
            title="回到顶部"
            onClick={() => window.scrollTo({ top: 0 })}
          >
            <ArrowUp />
          </GlassButton>
          <GlassButton
            tint={0.56}
            className="w-10 !px-0"
            aria-label="跳到文末"
            title="跳到文末"
            onClick={() => document.querySelector('.credit')?.scrollIntoView({ block: 'center' })}
          >
            <ArrowDown />
          </GlassButton>
        </div>
      </aside>
      <article className="paper reader" style={{ '--reading-size': size + 'px' } as CSSProperties}>
        <PaperSurface />
        <a className="return" href="/archive/">
          <ArrowLeft />
          文章归档
        </a>
        <h1>{post.title}</h1>
        <Meta post={post} />
        {chapters.length > 0 && (
          <div className="mobile-toc">
            <DirectorySurface />
            <details>
              <summary>文章目录</summary>
              {chapters.map((h) => (
                <a className={'depth-' + h.level} key={h.id} href={'#' + h.id}>
                  {h.title}
                </a>
              ))}
            </details>
          </div>
        )}
        <div className="prose" dangerouslySetInnerHTML={{ __html: page.html! }} />
        <div className="credit">
          Murasame · <a href={site.license}>CC BY-NC-SA 4.0</a>
        </div>
        <nav className="pager" aria-label="相邻文章">
          {[index - 1, index + 1].map((i) => {
            const next = page.posts[i]
            return (
              next && (
                <a key={i} href={next.path}>
                  <small>{i < index ? '较新文章' : '较早文章'}</small>
                  {next.title}
                </a>
              )
            )
          })}
        </nav>
      </article>
      <Contents chapters={chapters} />
    </>
  )
}

export function App({ page }: { page: Page }) {
  const post = page.posts.find((p) => p.path === page.path)
  return (
    <>
      <Header page={page} />
      <main
        id="content"
        tabIndex={-1}
        key={page.path}
        className={post ? 'inside reading' : page.path === '/' ? 'home' : 'inside'}
      >
        {post ? (
          <Reader page={page} post={post} />
        ) : page.path === '/' ? (
          <Home posts={page.posts} />
        ) : page.path === '/archive/' ? (
          <Archive posts={page.posts} />
        ) : page.path === '/404.html' ? (
          <section className="paper">
            <PaperSurface />
            <h1>404 · 页面未找到</h1>
            <a className="return" href="/">
              返回首页
            </a>
          </section>
        ) : (
          <Special page={page} />
        )}
      </main>
      <footer>
        <span>© 2025–{page.posts[0]?.date.slice(0, 4) || '2026'} Murasame</span>
        <a href="/contact/">联系</a>
        <a href="/rss.xml">RSS</a>
        <a href={site.license}>CC BY-NC-SA 4.0</a>
      </footer>
    </>
  )
}
