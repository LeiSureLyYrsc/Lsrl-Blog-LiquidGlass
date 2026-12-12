import { useEffect, useRef } from 'react'
import { GlassSlideToConfirm } from '@/components/liquid-glass'
import { sweepFrom, sweepPage } from '@/components/liquid-glass/glass-sweep'
import { bloom } from './Header'
import { site } from './model'

async function firstFrame() {
  const wallpaper = new Image()
  wallpaper.src = '/art/murasame.webp'
  // Do not block on below-the-fold covers or on images that failed to load.
  const visible = Array.from(document.images).filter((img) => {
    const r = img.getBoundingClientRect()
    return r.width && r.height && r.top < innerHeight && r.bottom > 0
  })
  await Promise.allSettled([document.fonts.ready, wallpaper.decode(), ...visible.map((img) => img.decode())])
  await new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done())))
}

export function Opening() {
  const track = useRef<HTMLDivElement>(null)
  const ready = useRef<Promise<void> | null>(null)

  useEffect(() => {
    ready.current = firstFrame()
    const slider = track.current!.querySelector('[role=slider]')!
    // Use the kit's native hold-to-glide gesture. It commits at the far end;
    // the event is local to this inert, decorative slider and never takes focus.
    const frame = requestAnimationFrame(() => {
      slider.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', cancelable: true }))
    })
    return () => cancelAnimationFrame(frame)
  }, [])

  async function confirm() {
    const work = ready.current!
    await work
    if (!track.current || !document.documentElement.hasAttribute('data-opening')) return
    const slider = track.current.querySelector('[role=slider]')!
    const reveal = () => document.dispatchEvent(new Event('journal:opened'))
    // Exclude the curtain from the blog's glass while it loads. Only Sweep
    // should see it, as the outgoing image, with the blog behind the wave.
    document.getElementById('opening')!.removeAttribute('data-glass-skip')
    const started = sweepPage({
      ...bloom,
      at: sweepFrom(slider, bloom.from).at,
      tune: { ...bloom.tune, beat: 360 },
      work,
      change: reveal,
    })
    if (!started) queueMicrotask(reveal)
  }

  return (
    <div className="welcome" role="status" aria-label="正在加载博客">
      <img src={site.avatar} width="88" height="88" alt="" />
      <strong>{site.title}</strong>
      <p>{site.greeting}</p>
      <div ref={track} inert className="welcome-slide">
        <GlassSlideToConfirm
          hint={false}
          size="lg"
          fillClassName="bg-sky-600 text-white"
          pendingLabel="正在准备首页"
          successLabel="加载完成"
          onConfirm={confirm}
        >
          正在加载博客
        </GlassSlideToConfirm>
      </div>
    </div>
  )
}
