import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import {
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from 'framer-motion'

/**
 * Replicates Site 2 (Threatlane) `[data-split]` line-clip typography entrance,
 * upgraded with optional dual-font / dual-scale line contrast (`contrastSecondLine`).
 */
export function SplitHeading({
  text,
  as: Tag = 'h2',
  className = '',
  secondLineClassName = '',
  immediate = false,
}: {
  text: string
  as?: 'h1' | 'h2' | 'h3'
  className?: string
  secondLineClassName?: string
  immediate?: boolean
}) {
  const ref = useRef<HTMLHeadingElement>(null)
  const [visible, setVisible] = useState(immediate)

  useEffect(() => {
    if (immediate) {
      const id = requestAnimationFrame(() => setVisible(true))
      return () => cancelAnimationFrame(id)
    }
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true)
          io.disconnect()
        }
      },
      { rootMargin: '0px 0px -6% 0px', threshold: 0.1 }
    )
    io.observe(el)
    return () => io.disconnect()
  }, [immediate])

  const lines = text.split('|')
  const plainText = lines.join(' ')

  return (
    <Tag ref={ref} className={`${className} ${visible ? 'is-in' : ''}`}>
      <span className="sr-only">{plainText}</span>
      <span aria-hidden="true">
        {lines.map((line, i) => (
          <span
            key={`${line}-${i}`}
            className={`split-line ${i > 0 && secondLineClassName ? secondLineClassName : ''}`}
            style={{ '--i': i } as CSSProperties}
          >
            <span>{line.trim()}</span>
          </span>
        ))}
      </span>
    </Tag>
  )
}

/**
 * Replicates Site 2 (Threatlane) `[data-reveal]` blur-dissolve entrance.
 */
export function RevealBlock({
  children,
  index = 0,
  panel = false,
  className = '',
}: {
  children: ReactNode
  index?: number
  panel?: boolean
  className?: string
}) {
  const ref = useRef<HTMLDivElement>(null)
  const [inView, setInView] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true)
          io.disconnect()
        }
      },
      { rootMargin: '0px 0px 48px 0px', threshold: 0.02 }
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])

  return (
    <div
      ref={ref}
      style={{ '--i': index } as CSSProperties}
      className={`${panel ? 'frontier-panel-reveal' : 'frontier-reveal'} ${inView ? 'is-in' : ''} ${className}`}
    >
      {children}
    </div>
  )
}

/**
 * Replicates Site 2 (Threatlane) `[data-count]` quartic ease-out number counter (1600ms).
 */
export function CountUpNumber({
  target,
  decimals = 0,
}: {
  target: number
  decimals?: number
}) {
  const ref = useRef<HTMLSpanElement>(null)
  const [formatted, setFormatted] = useState(() =>
    (0).toLocaleString('en-US', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    })
  )

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let raf = 0

    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        io.disconnect()
        if (reduced) {
          setFormatted(
            target.toLocaleString('en-US', {
              minimumFractionDigits: decimals,
              maximumFractionDigits: decimals,
            })
          )
          return
        }
        const started = performance.now()
        const duration = 1600
        const step = (now: number) => {
          const p = Math.min((now - started) / duration, 1)
          const eased = 1 - Math.pow(1 - p, 4)
          const val = target * eased
          setFormatted(
            val.toLocaleString('en-US', {
              minimumFractionDigits: decimals,
              maximumFractionDigits: decimals,
            })
          )
          if (p < 1) raf = requestAnimationFrame(step)
        }
        raf = requestAnimationFrame(step)
      },
      { threshold: 0.35 }
    )

    io.observe(el)
    return () => {
      io.disconnect()
      cancelAnimationFrame(raf)
    }
  }, [target, decimals])

  return <span ref={ref}>{formatted}</span>
}

const FOCAL_KEYWORDS = /(公理|物理|哲学|伦理|边界|德尔塔|第一性)/

/**
 * Replicates Site 2 (Threatlane) `[data-scrub]` scroll-linked word illumination,
 * upgraded with mixed Editorial Serif + Weight focal emphasis on core philosophical anchors.
 */
export function ScrubStatement({ text, className = '' }: { text: string; className?: string }) {
  const containerRef = useRef<HTMLParagraphElement>(null)
  const tokens = text.trim().split(/\s+/)

  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const spans = Array.from(el.querySelectorAll<HTMLSpanElement>('[data-scrub-token]'))
    let frame: number | null = null

    const paint = () => {
      frame = null
      if (motion.matches) {
        spans.forEach(span => { span.style.opacity = span.dataset.focal === 'true' ? '1' : '0.68' })
        return
      }
      const rect = el.getBoundingClientRect()
      const progress =
        Math.min(
          Math.max((window.innerHeight * 0.86 - rect.top) / (window.innerHeight * 0.56), 0),
          1
        ) * spans.length
      spans.forEach((span, idx) => {
        const isFocal = span.dataset.focal === 'true'
        const lit = Math.min(Math.max(progress - idx, 0), 1)
        const baseAlpha = 0.1
        const peakAlpha = isFocal ? 1 : 0.68
        const alpha = baseAlpha + (peakAlpha - baseAlpha) * lit
        span.style.opacity = alpha.toFixed(3)
      })
    }

    const onScroll = () => {
      if (!motion.matches && frame === null) frame = requestAnimationFrame(paint)
    }
    const syncMotion = () => {
      if (frame !== null) cancelAnimationFrame(frame)
      paint()
    }

    motion.addEventListener('change', syncMotion)
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll, { passive: true })
    paint()

    return () => {
      if (frame !== null) cancelAnimationFrame(frame)
      motion.removeEventListener('change', syncMotion)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [text])

  return (
    <p ref={containerRef} aria-label={text} className={`tl-statement ${className}`}>
      {tokens.map((token, idx) => {
        const isFocal = FOCAL_KEYWORDS.test(token)
        return (
          <span
            key={`${token}-${idx}`}
            data-scrub-token
            data-focal={isFocal ? 'true' : 'false'}
            aria-hidden="true"
            style={{ opacity: 0.11, transition: 'opacity 0.2s linear' }}
            className={`mr-[0.28em] inline-block sm:whitespace-nowrap ${
              isFocal
                ? 'font-serif text-[1.12em] font-bold text-white decoration-[#3B6EFF]/70 underline decoration-2 underline-offset-[8px]'
                : 'font-light text-white/90'
            }`}
          >
            {token}
          </span>
        )
      })}
    </p>
  )
}

function ManifestoLine({
  line,
  index,
  total,
  progress,
  reducedMotion,
}: {
  line: string
  index: number
  total: number
  progress: MotionValue<number>
  reducedMotion: boolean
}) {
  const isFocal = FOCAL_KEYWORDS.test(line)
  const slice = 0.82 / Math.max(1, total)
  const start = 0.04 + index * slice
  const end = Math.min(0.9, start + slice * 0.88)
  const underlineStart = start + (end - start) * 0.35

  const rawOpacity = useTransform(progress, [start, end], [0.07, isFocal ? 1 : 0.86])
  const rawY = useTransform(progress, [start, end], [26, 0])
  const rawIndexOpacity = useTransform(progress, [start, end], [0.2, 0.9])
  const rawUnderlineScaleX = useTransform(progress, [underlineStart, end], [0, 1])

  return (
    <motion.div
      data-manifesto-line={index}
      style={reducedMotion ? undefined : { opacity: rawOpacity, y: rawY }}
      className="flex items-baseline gap-4 sm:gap-6"
    >
      <motion.span
        aria-hidden="true"
        style={reducedMotion ? undefined : { opacity: rawIndexOpacity }}
        className="shrink-0 font-expanded text-xs font-bold tracking-wider text-[#85A9FF] sm:text-sm"
      >
        {String(index + 1).padStart(2, '0')}
      </motion.span>

      <div className="relative inline-block">
        <span
          className={
            isFocal
              ? 'font-serif text-[clamp(22px,3.2vw,48px)] font-bold leading-[1.34] tracking-[-0.025em] text-white'
              : 'font-display text-[clamp(19px,2.7vw,40px)] font-light leading-[1.38] tracking-[-0.028em] text-white/90'
          }
        >
          {line}
        </span>

        {isFocal && (
          <motion.span
            aria-hidden="true"
            style={
              reducedMotion
                ? { transformOrigin: 'left center', scaleX: 1 }
                : { transformOrigin: 'left center', scaleX: rawUnderlineScaleX }
            }
            className="mt-1 block h-[2px] w-full rounded-full bg-gradient-to-r from-[#3B6EFF] via-[#85A9FF] to-transparent"
          />
        )}
      </div>
    </motion.div>
  )
}

/**
 * Scroll-pinned manifesto with viscous spring resistance for AboutPage Screen 2:
 * stays pinned in the viewport while scroll distance drives line-by-line illumination,
 * then releases cleanly into Screen 3 once all lines are revealed.
 */
export function PinnedManifestoStatement({ text }: { text: string }) {
  const trackRef = useRef<HTMLElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const shouldReduceMotion = Boolean(useReducedMotion())
  const [fitsViewport, setFitsViewport] = useState(true)
  const lines = text.trim().split(/\s+/).filter(Boolean)

  // 横屏、缩放或字体载入后内容可能高于可用视口，此时按文档顺序阅读。
  useEffect(() => {
    const panel = panelRef.current
    if (!panel) return
    const measure = () => setFitsViewport(panel.offsetHeight <= window.innerHeight)
    const observer = new ResizeObserver(measure)
    observer.observe(panel)
    window.addEventListener('resize', measure)
    measure()
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', measure)
    }
  }, [shouldReduceMotion])

  const { scrollYProgress } = useScroll({
    target: trackRef,
    offset: ['start start', 'end end'],
  })

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 30,
    mass: 0.35,
    restDelta: 0.0005,
  })

  const glowOpacity = useTransform(smoothProgress, [0, 1], [0.25, 0.85])
  const [revealedCount, setRevealedCount] = useState(() =>
    shouldReduceMotion ? lines.length : 0
  )

  useEffect(() => {
    if (shouldReduceMotion) {
      setRevealedCount(lines.length)
    }
  }, [shouldReduceMotion, lines.length])

  useMotionValueEvent(scrollYProgress, 'change', (latest) => {
    if (shouldReduceMotion) return
    const slice = 0.82 / Math.max(1, lines.length)
    const next =
      latest >= 0.88
        ? lines.length
        : lines.filter((_, i) => latest >= 0.04 + i * slice + slice * 0.45).length
    setRevealedCount((prev) => (prev === next ? prev : next))
  })

  const runwayVh = 100 + Math.max(160, lines.length * 46 + 30)

  if (shouldReduceMotion) {
    return (
      <section ref={trackRef} aria-label="德尔塔科研宪章宣言" className="tl-section">
        <div className="tl-wrap">
          <div className="mb-9 flex flex-wrap items-center justify-between gap-4">
            <div className="tl-eyebrow">
              <span className="h-1.5 w-1.5 rounded-full bg-[#3B6EFF]" />
              <span>INSTITUTE MANIFESTO · 科研宪章</span>
            </div>
            <span className="font-mono text-[11px] text-[#85A9FF]/80">
              {String(lines.length).padStart(2, '0')} / {String(lines.length).padStart(2, '0')}
            </span>
          </div>
          <div className="space-y-4">
            {lines.map((line, idx) => (
              <ManifestoLine
                key={`${line}-${idx}`}
                line={line}
                index={idx}
                total={lines.length}
                progress={smoothProgress}
                reducedMotion
              />
            ))}
          </div>
        </div>
      </section>
    )
  }

  return (
    <section
      ref={trackRef}
      aria-label="德尔塔科研宪章宣言"
      style={fitsViewport ? { minHeight: `${runwayVh}vh` } : undefined}
      className="relative"
    >
      <div
        ref={panelRef}
        data-manifesto-sticky
        className={`${fitsViewport ? 'sticky top-0' : 'relative'} flex min-h-[100svh] flex-col justify-center overflow-hidden pt-[calc(var(--nav-h)+24px)] pb-10`}
      >
        <motion.div
          aria-hidden="true"
          style={{ opacity: glowOpacity }}
          className="pointer-events-none absolute left-1/2 top-1/2 h-[420px] w-[640px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#002FA7]/25 blur-[140px]"
        />

        <div className="tl-wrap relative z-10">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="tl-eyebrow">
              <span className="h-1.5 w-1.5 rounded-full bg-[#3B6EFF]" />
              <span>INSTITUTE MANIFESTO · 科研宪章</span>
            </div>
            <span
              data-manifesto-counter
              className="font-mono text-[11px] tabular-nums text-[#85A9FF]/80"
            >
              {String(fitsViewport ? revealedCount : lines.length).padStart(2, '0')} / {String(lines.length).padStart(2, '0')}
            </span>
          </div>

          <div className="mt-7 space-y-3.5 sm:mt-9 sm:space-y-4">
            {lines.map((line, idx) => (
              <ManifestoLine
                key={`${line}-${idx}`}
                line={line}
                index={idx}
                total={lines.length}
                progress={smoothProgress}
                reducedMotion={!fitsViewport}
              />
            ))}
          </div>

          <div className="mt-9 sm:mt-11">
            <div className="h-[2px] w-full max-w-md overflow-hidden rounded-full bg-white/[0.08]">
              <motion.div
                style={{ scaleX: fitsViewport ? smoothProgress : 1, transformOrigin: 'left center' }}
                className="h-full w-full bg-[#3B6EFF]"
              />
            </div>
            <p className="mt-3 font-mono text-[10.5px] tracking-[0.14em] text-white/40">
              {fitsViewport && revealedCount < lines.length
                ? '向下滚动 · 宪章逐行显现'
                : '宪章显现完毕 · 继续向下进入全域架构 ↓'}
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}

/**
 * Replicates Site 1 (Bandstand) `festival-ribbon` ResizeObserver seamless marquee loop in #002FA7.
 */
export function TelemetryRibbon({ items }: { items: string[] }) {
  const ribbonRef = useRef<HTMLDivElement>(null)
  const phraseRef = useRef<HTMLDivElement>(null)
  const [copies, setCopies] = useState(3)
  const [periodPx, setPeriodPx] = useState(0)

  useEffect(() => {
    const ribbon = ribbonRef.current
    const phrase = phraseRef.current
    if (!ribbon || !phrase) return

    const update = () => {
      const period = phrase.getBoundingClientRect().width
      if (!period) return
      const needed = Math.max(2, Math.ceil(ribbon.clientWidth / period) + 2)
      setCopies(needed)
      setPeriodPx(period)
    }

    const ro = new ResizeObserver(update)
    ro.observe(ribbon)
    ro.observe(phrase)
    update()
    return () => ro.disconnect()
  }, [items])

  return (
    <div ref={ribbonRef} className="bs-ribbon">
      <div
        className="bs-ribbon__track"
        style={
          periodPx > 0
            ? ({
                '--ribbon-period': `${periodPx}px`,
                '--ribbon-duration': `${Math.max(22, periodPx / 34)}s`,
              } as CSSProperties)
            : undefined
        }
      >
        {Array.from({ length: copies }).map((_, copyIdx) => (
          <div
            key={copyIdx}
            ref={copyIdx === 0 ? phraseRef : undefined}
            aria-hidden={copyIdx > 0 ? 'true' : undefined}
            className="flex shrink-0 items-center gap-8 pr-8 font-mono text-[11px] font-medium uppercase tracking-[0.2em] text-white/85"
          >
            {items.map((item, i) => (
              <span key={`${item}-${i}`} className="inline-flex items-center gap-4 whitespace-nowrap">
                <span className="opacity-35">·</span>
                <span>{item}</span>
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}

/**
 * Direct port of Site 1 (`site.js`) WAAPI smooth `<details>` accordion,
 * with strong active/inactive typographic contrast.
 */
export function SmoothFaqItem({
  question,
  answer,
  defaultOpen = false,
}: {
  question: string
  answer: string
  defaultOpen?: boolean
}) {
  const detailsRef = useRef<HTMLDetailsElement>(null)
  const animRef = useRef<Animation | null>(null)
  const [open, setOpen] = useState(defaultOpen)

  const handleToggle = (e: React.MouseEvent<HTMLElement>) => {
    e.preventDefault()
    const el = detailsRef.current
    if (!el) return
    const summary = el.querySelector('summary')
    if (!summary) return

    const startH = el.offsetHeight
    // 收起动画结束前原生 open 仍为 true，连续点击应反转用户上一次的目标状态。
    const next = !open
    animRef.current?.cancel()
    animRef.current = null
    setOpen(next)
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      el.open = next
      el.style.overflow = ''
      return
    }

    el.open = true
    const endH = next ? el.offsetHeight : summary.offsetHeight
    el.style.overflow = 'hidden'
    const anim = el.animate(
      [{ height: `${startH}px` }, { height: `${endH}px` }],
      { duration: next ? 320 : 280, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
    )
    animRef.current = anim
    anim.onfinish = () => {
      if (animRef.current !== anim) return
      el.open = next
      el.style.overflow = ''
      animRef.current = null
    }
  }

  return (
    <details
      ref={detailsRef}
      open={defaultOpen}
      className="border-b border-black/[0.08] transition-colors"
    >
      <summary
        onClick={handleToggle}
        className={`flex cursor-pointer list-none items-center justify-between gap-6 py-6 text-left transition-all [&::-webkit-details-marker]:hidden ${
          open
            ? 'font-serif text-xl font-bold tracking-[-0.015em] text-[#090D16] sm:text-2xl'
            : 'font-sans text-base font-normal text-[#090D16]/[0.52] hover:text-[#090D16]/85 sm:text-lg'
        }`}
      >
        <span>{question}</span>
        <span
          aria-hidden="true"
          className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-mono text-base transition-all duration-300 ${
            open ? 'rotate-45 bg-[#002FA7] text-white shadow-md' : 'bg-black/[0.04] text-black/40'
          }`}
        >
          +
        </span>
      </summary>
      <div className="pb-7 pr-10 text-[15px] leading-[1.72] text-[#090D16]/[0.68]">{answer}</div>
    </details>
  )
}
