import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useSiteData } from '@/context/SiteDataContext'
import {
  CountUpNumber,
  PinnedManifestoStatement,
  RevealBlock,
  ScrubStatement,
  SmoothFaqItem,
  SplitHeading,
} from './FrontierPrimitives'
import { WaveLaneCanvas } from './WaveLaneCanvas'
import { ArrowUpRightIcon } from './Icons'

const GALLERY_CURVE = [1, 0.78, 0.56, 0.44, 0.38, 0.34]

/**
 * 首页第三屏及后续：研究中心介绍（多字体排版与强聚光对比版）
 * - 宪章宣言：核心哲学术语以加粗人文衬线 + 克莱因蓝下划线突出，非重点词句轻字重退后
 * - 六院名录：悬停某一行时其余五行自动压暗至 28% 不透明度 (`has-hover`)，将被选院所推向绝对视觉中心
 * - 治院公理：白色展馆级海报叠印超大号 `ArchivoExpanded` 水印序号 + 衬线主标题
 * - 透视画廊与基准数字：中心画幅高明度聚光、边缘画幅压暗衰减；基准读数采用巨幅 `ArchivoExpanded`
 */
export function CenterIntroSections({
  pinnedManifesto = false,
}: {
  pinnedManifesto?: boolean
} = {}) {
  const { data } = useSiteData()

  // 1) Site 2 [data-circle] circular portal scroll clip
  const portalRef = useRef<HTMLElement>(null)
  useEffect(() => {
    const el = portalRef.current
    if (!el) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    let queued = false
    const updatePortal = () => {
      queued = false
      const rect = el.getBoundingClientRect()
      const vh = window.innerHeight
      const p = Math.min(Math.max((vh - rect.top) / (vh * 0.88), 0), 1)
      const eased = 1 - Math.pow(1 - p, 2.2)
      const radiusPct = 14 + eased * 146
      const maxDim = Math.hypot(rect.width, rect.height)
      const radiusPx = (radiusPct / 100) * maxDim
      const ringOpacity = p > 0.02 && p < 0.96 ? Math.sin(p * Math.PI) * 0.85 : 0

      el.style.setProperty('--portal-r', `${radiusPct.toFixed(2)}%`)
      el.style.setProperty('--portal-r-px', `${radiusPx.toFixed(1)}px`)
      el.style.setProperty('--portal-ring', ringOpacity.toFixed(3))
    }

    const onScroll = () => {
      if (!queued) {
        queued = true
        requestAnimationFrame(updatePortal)
      }
    }

    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll, { passive: true })
    updatePortal()

    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [])

  // 2) Site 1 spring cursor-chasing 4/5 portrait preview
  const previewRef = useRef<HTMLDivElement>(null)
  const [hoveredInstIdx, setHoveredInstIdx] = useState<number | null>(null)
  const cursorSpring = useRef({
    ty: 0,
    cy: 0,
    active: false,
  })

  useEffect(() => {
    const preview = previewRef.current
    if (!preview || hoveredInstIdx === null) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let raf = 0
    const tick = () => {
      const sp = cursorSpring.current
      sp.cy += (sp.ty - sp.cy) * (reduced ? 1 : 0.16)
      const limit = (preview.parentElement?.clientHeight ?? 0) - preview.offsetHeight
      const y = Math.max(0, Math.min(sp.cy - preview.offsetHeight / 2, limit))
      preview.style.transform = `translateY(${y}px)`
      raf = requestAnimationFrame(tick)
    }
    tick()
    return () => cancelAnimationFrame(raf)
  }, [hoveredInstIdx])

  // 3) Site 1 dimensional perspective gallery with center optical spotlight & peripheral dimming
  const galleryWindowRef = useRef<HTMLDivElement>(null)
  const galleryItemRefs = useRef<(HTMLDivElement | null)[]>([])
  const galleryItems = [...data.institutes, ...data.institutes]

  useEffect(() => {
    const win = galleryWindowRef.current
    if (!win || !galleryItems.length) return
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')

    let raf = 0
    let offset = 0
    let speed = 1
    let targetSpeed = 1
    let last = 0
    const baseW = 260
    const gap = 18
    const totalSpan = galleryItems.length * (baseW + gap)

    const onEnter = () => {
      targetSpeed = 0.4
    }
    const onLeave = () => {
      targetSpeed = 1
    }
    win.addEventListener('pointerenter', onEnter)
    win.addEventListener('pointerleave', onLeave)

    const sampleCurve = (normDist: number) => {
      const maxIdx = GALLERY_CURVE.length - 1
      const scaled = Math.min(maxIdx, Math.max(0, normDist * maxIdx))
      const i0 = Math.floor(scaled)
      const i1 = Math.min(maxIdx, i0 + 1)
      const frac = scaled - i0
      return GALLERY_CURVE[i0] + (GALLERY_CURVE[i1] - GALLERY_CURVE[i0]) * frac
    }

    const render = (now: number) => {
      const dt = last ? Math.min(40, now - last) : 16
      last = now
      speed += (targetSpeed - speed) * 0.08
      offset = (offset + dt * 0.04 * speed) % totalSpan

      const winW = win.clientWidth || 1200
      const winH = win.clientHeight || 300
      const center = winW * 0.5

      galleryItemRefs.current.forEach((itemEl, idx) => {
        if (!itemEl) return
        let x = idx * (baseW + gap) - offset
        if (x < -baseW - gap) x += totalSpan
        if (x > totalSpan - baseW - gap) x -= totalSpan

        const itemCenter = x + baseW * 0.5
        const distRatio = Math.min(1, Math.abs(itemCenter - center) / Math.max(1, winW * 0.54))
        const hScale = sampleCurve(distRatio)
        const h = Math.round(winH * (0.44 + hScale * 0.52))
        const bright = 1.05 - distRatio * 0.62
        const sat = 1.06 - distRatio * 0.5

        itemEl.style.width = `${baseW}px`
        itemEl.style.height = `${h}px`
        itemEl.style.transform = `translate3d(${x.toFixed(1)}px, -50%, 0)`
        itemEl.style.filter = `brightness(${bright.toFixed(2)}) saturate(${sat.toFixed(2)})`
      })

      raf = requestAnimationFrame(render)
    }

    const syncMotion = () => {
      cancelAnimationFrame(raf)
      if (motion.matches) {
        // 切换到静态布局时，清除画廊动画上一次写入的位置和尺寸。
        galleryItemRefs.current.forEach((item) => item?.removeAttribute('style'))
      } else {
        last = 0
        raf = requestAnimationFrame(render)
      }
    }
    syncMotion()
    motion.addEventListener('change', syncMotion)
    return () => {
      cancelAnimationFrame(raf)
      motion.removeEventListener('change', syncMotion)
      win.removeEventListener('pointerenter', onEnter)
      win.removeEventListener('pointerleave', onLeave)
    }
  }, [galleryItems.length])

  const hoveredInst = hoveredInstIdx !== null ? data.institutes[hoveredInstIdx] : null
  const hoveredLeader = hoveredInst
    ? data.personnel.find((p) => p.instituteSlug === hoveredInst.slug)
    : null

  return (
    <div id="screen-center-intro">
      {/* 3A: Mixed-Font Scroll-Scrubbed or Pinned Resistance Manifesto */}
      {pinnedManifesto ? (
        <PinnedManifestoStatement text={data.meta.manifestoScrub} />
      ) : (
        <section aria-label="德尔塔科研宪章宣言" className="tl-section">
          <div className="tl-wrap">
            <div className="tl-eyebrow mb-9">
              <span className="h-1.5 w-1.5 rounded-full bg-[#3B6EFF]" />
              <span>INSTITUTE MANIFESTO · 科研宪章</span>
            </div>
            <ScrubStatement text={data.meta.manifestoScrub} />
          </div>
        </section>
      )}

      {/* 3B: Circular Portal + .tl-app Live Telemetry Window */}
      <section
        ref={portalRef}
        aria-label="研究中心全域态势总览"
        className="portal-section tl-section"
      >
        <div className="portal-ring" aria-hidden="true" />

        <div className="tl-wrap relative z-10">
          <div className="mx-auto max-w-2xl text-center">
            <div className="tl-eyebrow justify-center">
              <span className="live-dot" />
              <span>UNIFIED ARCHITECTURE · 04</span>
            </div>
            <SplitHeading
              text={data.meta.centerIntroTitle}
              className="tl-h2 mt-4 text-white"
            />
            <p className="tl-serif-sub mt-2">Six Divisions Under One Axiom</p>
            <p className="tl-lede mx-auto mt-5">{data.meta.centerIntroLead}</p>
          </div>

          <RevealBlock panel className="mt-14">
            <div className="tl-app">
              <div className="tl-app__chrome">
                <div className="tl-app__dots" aria-hidden="true">
                  <i />
                  <i />
                  <i />
                </div>
                <span className="min-w-0 font-mono text-[11px] text-white/30 [overflow-wrap:anywhere]">
                  delta://observatory/six-divisions
                </span>
                <span className="ml-auto inline-flex shrink-0 items-center gap-2 font-mono text-[10px] tracking-[0.16em] text-[#85A9FF]">
                  <span className="live-dot" />
                  <span>LIVE SYNC</span>
                </span>
              </div>

              <div className="flex h-56 flex-col overflow-hidden border-b border-white/[0.06] bg-[#06080E]/75 sm:h-64">
                <div className="relative min-h-0 flex-1">
                  <WaveLaneCanvas density={0.95} />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 px-5 pb-4 font-mono text-[10px] tracking-[0.14em] text-white/30">
                  <span>WAVEFORM · 06 PARALLEL RESEARCH LANES</span>
                  <span>CONTAINMENT READY</span>
                </div>
              </div>

              <div className="grid divide-y divide-white/[0.05] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
                <div className="p-6 sm:p-7">
                  <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-white/30">
                    01 · 组织构成
                  </div>
                  <div className="mt-2 font-serif text-xl font-bold text-white">
                    五大基础院 + 直属武装力量
                  </div>
                </div>
                <div className="p-6 sm:p-7">
                  <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-white/30">
                    02 · 认识论制衡
                  </div>
                  <div className="mt-2 font-serif text-xl font-bold text-white">
                    数学公理核验 · 哲学伦理终审
                  </div>
                </div>
                <div className="p-6 sm:p-7">
                  <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-white/30">
                    03 · 保密基线
                  </div>
                  <div className="mt-2 font-serif text-xl font-bold text-white">
                    分级脱敏公开 · AES-256 归档
                  </div>
                </div>
              </div>
            </div>
          </RevealBlock>
        </div>
      </section>

      {/* 3C: Spotlight 6-Division Set-List (Dims non-hovered siblings!) */}
      <section aria-label="六大研究院与负责人直达名录" className="tl-section">
        <div className="tl-wrap">
          <div className="tl-head">
            <div>
              <div className="tl-eyebrow mb-4">
                <span className="h-1.5 w-1.5 rounded-full bg-[#3B6EFF]" />
                <span>SIX DIVISIONS · 05</span>
              </div>
              <SplitHeading text="院所与负责人序列" className="tl-h2 text-white" />
              <p className="tl-serif-sub mt-2">Institutes &amp; Chief Directors</p>
            </div>
            <p className="tl-lede">
              悬停任意领域即可聚焦提亮并预览肖像；每一领域均提供研究院主页与负责人独立介绍页双入口。
            </p>
          </div>

          <div
            onPointerMove={(e) => {
              if (e.pointerType === 'touch') return
              const rect = e.currentTarget.getBoundingClientRect()
              const y = e.clientY - rect.top
              if (!cursorSpring.current.active) {
                cursorSpring.current.cy = y
              }
              cursorSpring.current.ty = y
              cursorSpring.current.active = true
            }}
            onPointerLeave={() => {
              cursorSpring.current.active = false
              setHoveredInstIdx(null)
            }}
            className={`bs-setlist relative ${hoveredInstIdx !== null ? 'has-hover' : ''}`}
          >
            {data.institutes.map((inst, idx) => {
              const leader = data.personnel.find((p) => p.instituteSlug === inst.slug)

              return (
                <div
                  key={inst.id}
                  onPointerEnter={(e) => {
                    if (e.pointerType !== 'touch') setHoveredInstIdx(idx)
                  }}
                  className="bs-artist"
                >
                  <span className="font-expanded text-base font-bold text-[#85A9FF]/70">
                    0{idx + 1}
                  </span>

                  <div>
                    <Link
                      to={`/institute/${inst.slug}`}
                      className="font-serif text-2xl font-bold tracking-[-0.02em] text-white transition-colors hover:text-[#85A9FF] sm:text-[32px]"
                    >
                      {inst.name}
                    </Link>
                    <div className="mt-1 font-serif text-sm italic text-white/40">
                      {inst.nameEn}
                    </div>
                  </div>

                  <div className="bs-artist__tagline text-[13.5px] text-white/45">
                    <div>{inst.tagline}</div>
                    {leader && (
                      <div className="mt-1 font-mono text-[11px] text-white/30">
                        CHIEF · {leader.name}
                      </div>
                    )}
                  </div>

                  <div className="bs-artist__actions flex flex-wrap items-center gap-2">
                    <Link
                      to={`/institute/${inst.slug}`}
                      className="tl-btn tl-btn--sm tl-btn--primary"
                    >
                      <span>进入院所</span>
                      <ArrowUpRightIcon className="h-3.5 w-3.5" />
                    </Link>
                    {leader && (
                      <Link
                        to={`/leader/${leader.slug}`}
                        className="tl-btn tl-btn--sm tl-btn--ghost"
                      >
                        <span>负责人介绍</span>
                      </Link>
                    )}
                  </div>
                </div>
              )
            })}

            {/* Floating 4/5 Spring Preview Card */}
            <div
              ref={previewRef}
              aria-hidden="true"
              className={`bs-portrait-preview pointer-events-none absolute top-0 z-30 hidden overflow-hidden rounded-2xl bg-[#0D111C] p-2.5 shadow-2xl ring-1 ring-white/20 transition-opacity duration-200 lg:block ${
                hoveredInst ? 'opacity-100' : 'opacity-0'
              }`}
            >
              {hoveredInst && (
                <>
                  <div className="aspect-[4/4.6] overflow-hidden rounded-xl bg-[#06080E]">
                    <img
                      src={
                        hoveredLeader && !hoveredLeader.isEncrypted
                          ? hoveredLeader.portrait
                          : hoveredInst.image
                      }
                      alt=""
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="mt-2.5 px-1 pb-0.5">
                    <div className="font-mono text-[9.5px] tracking-widest text-[#85A9FF]">
                      {hoveredInst.code}
                    </div>
                    <div className="mt-0.5 font-serif text-sm font-bold text-white [overflow-wrap:anywhere] xl:text-base">
                      {hoveredLeader ? hoveredLeader.name : hoveredInst.name}
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 3D: Klein Blue Sticky-Left + Exhibition Axiom Posters */}
      <section aria-label="三大治院公理" className="tl-section tl-section--klein">
        <div className="tl-wrap">
          <div className="bs-activities">
            <div className="bs-activities__sticky">
              <div className="tl-eyebrow text-white/55">
                <span className="h-1.5 w-1.5 rounded-full bg-white" />
                <span>FOUNDATIONAL AXIOMS · 06</span>
              </div>
              <SplitHeading
                text="第一性原理|与最高伦理制衡"
                className="tl-h2 mt-5 text-white"
                secondLineClassName="mt-2 font-serif text-[0.76em] font-light text-white/85"
              />
              <p className="mt-3 font-serif text-xl italic text-white/55">
                First Principles, Containment &amp; Veto
              </p>
              <p className="tl-lede mt-6 text-white/70">
                一切跨院实验均在形式化公理底座、地下静默隔离与独立哲学伦理否决权三重宪章框架内推进。
              </p>
            </div>

            <div className="bs-poster-stack">
              {data.axioms.map((axiom, idx) => (
                <RevealBlock key={axiom.code} index={idx}>
                  <article className="bs-poster overflow-hidden">
                    {/* Oversized ArchivoExpanded background stamp */}
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute right-6 top-3 font-expanded text-5xl font-extrabold leading-none tracking-tighter text-[#002FA7]/[0.09] sm:text-7xl"
                    >
                      0{idx + 1}
                    </span>

                    <div className="relative z-10 flex flex-wrap items-center gap-x-3 gap-y-1 pr-24 font-mono text-[10.5px] tracking-[0.16em] text-[#002FA7] sm:pr-32">
                      <span>{axiom.code}</span>
                      <span className="opacity-35">·</span>
                      <span className="text-black/45">{axiom.tag}</span>
                    </div>

                    <div className="relative z-10 mt-4 aspect-[16/8.2] overflow-hidden rounded-2xl bg-[#0D111C]">
                      <img
                        src={axiom.image}
                        alt={axiom.title}
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    </div>

                    <h3 className="relative z-10 mt-5 font-serif text-2xl font-bold tracking-[-0.02em] text-[#06080E] sm:text-[28px]">
                      {axiom.title}
                    </h3>
                    <p className="relative z-10 mt-1 font-serif text-sm italic text-black/45">
                      {axiom.subtitle}
                    </p>
                    <p className="relative z-10 mt-3 text-[14.5px] leading-[1.7] text-black/65">
                      {axiom.body}
                    </p>
                  </article>
                </RevealBlock>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 3E: Center-Spotlight Perspective Gallery + Monumental ArchivoExpanded Figures */}
      <section aria-label="实验扇区影像与关键指标" className="tl-section">
        <div className="tl-wrap">
          <div className="tl-head">
            <div>
              <div className="tl-eyebrow mb-4">
                <span className="h-1.5 w-1.5 rounded-full bg-[#3B6EFF]" />
                <span>SECTOR ARCHIVE &amp; BENCHMARKS · 07</span>
              </div>
              <SplitHeading text="扇区纪实与运行基准" className="tl-h2 text-white" />
              <p className="tl-serif-sub mt-2">Subterranean Telemetry &amp; Key Figures</p>
            </div>
            <p className="tl-lede">
              画廊中央画幅自动提亮聚焦，四周边缘随透视比例压暗退远；下方呈现全中心公开核心基准。
            </p>
          </div>
        </div>

        <div ref={galleryWindowRef} className="bs-gallery-window mb-20">
          {galleryItems.map((inst, idx) => (
            <div
              key={`${inst.id}-${idx}`}
              aria-hidden={idx >= data.institutes.length || undefined}
              ref={(el) => {
                galleryItemRefs.current[idx] = el
              }}
              className="bs-gallery-item"
            >
              <img
                src={inst.image}
                alt={inst.name}
                loading="lazy"
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent p-4">
                <div className="font-mono text-[9.5px] tracking-[0.16em] text-white/50">
                  {inst.code}
                </div>
                <div className="mt-0.5 font-serif text-base font-bold text-white">{inst.name}</div>
              </div>
            </div>
          ))}
        </div>

        <div className="tl-wrap">
          <div className="tl-figures">
            {data.figures.map((fig, idx) => (
              <RevealBlock key={fig.label} index={idx} className="tl-figure">
                <div className="flex items-baseline gap-1.5">
                  <span className="tl-figure__num text-white">
                    <CountUpNumber target={fig.value} decimals={fig.decimals ?? 0} />
                  </span>
                  <span className="font-serif text-2xl italic text-[#85A9FF]">{fig.suffix}</span>
                </div>
                <p className="mt-4 text-[13px] leading-relaxed text-white/45">{fig.label}</p>
              </RevealBlock>
            ))}
          </div>
        </div>
      </section>

      {/* 3F: Crisp Paper Contrast FAQ Section */}
      <section aria-label="常见问答与维护指南" className="tl-section tl-section--paper">
        <div className="tl-wrap">
          <div className="grid gap-12 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <div className="tl-eyebrow text-black/40">
                <span className="h-1.5 w-1.5 rounded-full bg-[#002FA7]" />
                <span>ARCHIVE FAQ · 08</span>
              </div>
              <h2 className="mt-4 font-serif text-4xl font-bold tracking-[-0.03em] text-[#090D16] sm:text-5xl">
                站点规范与
                <br />
                常见问答
              </h2>
              <p className="mt-3 font-serif text-xl italic text-black/40">
                Governance &amp; Security Notes
              </p>
              <p className="mt-5 max-w-sm text-[14.5px] leading-relaxed text-[#090D16]/55">
                关于占位内容替换、负责人加密档案切换以及管理员后台安全机制的简要说明。
              </p>
            </div>

            <div className="border-t border-black/[0.08] lg:col-span-7">
              {data.faqs.map((faq, idx) => (
                <SmoothFaqItem
                  key={faq.question}
                  question={faq.question}
                  answer={faq.answer}
                  defaultOpen={idx === 0}
                />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 3G: Spotlight Converging Bézier Lanes CTA */}
      <section aria-label="合作联络引导" className="tl-section relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 h-[380px] w-[620px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#002FA7]/35 blur-[130px]"
        />
        <svg
          aria-hidden="true"
          viewBox="0 0 1200 320"
          preserveAspectRatio="none"
          className="cta-lanes pointer-events-none absolute inset-0 h-full w-full"
        >
          <path d="M0,40 C380,40 460,160 600,160 C740,160 820,40 1200,40" />
          <path d="M0,105 C380,105 460,160 600,160 C740,160 820,105 1200,105" />
          <path className="is-klein" d="M0,160 L1200,160" />
          <path d="M0,215 C380,215 460,160 600,160 C740,160 820,215 1200,215" />
          <path d="M0,280 C380,280 460,160 600,160 C740,160 820,280 1200,280" />
        </svg>

        <div className="tl-wrap relative z-10 text-center">
          <div className="mx-auto max-w-2xl rounded-[30px] bg-[#0D111C]/[0.92] px-6 py-14 shadow-2xl ring-1 ring-white/[0.08] backdrop-blur-xl sm:px-14 sm:py-[72px]">
            <div className="tl-eyebrow justify-center">
              <span className="live-dot" />
              <span>EXTERNAL LIAISON · 合作与联络</span>
            </div>
            <h2 className="mt-4 font-display text-3xl font-semibold tracking-[-0.038em] text-white sm:text-5xl">
              建立跨学科合作与联络
            </h2>
            <p className="mt-2 font-serif text-xl italic text-[#85A9FF]/65">
              Direct Encrypted Correspondence
            </p>
            <p className="tl-lede mx-auto mt-4">
              查阅网站所有者的直连加密邮箱、PGP 指纹及社交媒体矩阵，点击对应平台图标即可一键跳转。
            </p>
            <div className="mt-8 flex justify-center">
              <Link to="/cooperation" className="tl-btn tl-btn--primary px-8">
                <span>进入合作与联络界面</span>
                <ArrowUpRightIcon className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
