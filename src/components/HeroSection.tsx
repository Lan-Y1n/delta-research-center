import { useEffect, useRef, type CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { useSiteData } from '@/context/SiteDataContext'
import { SplitHeading } from './FrontierPrimitives'
import { WaveLaneCanvas } from './WaveLaneCanvas'
import { DirectorDeck3D } from './DirectorDeck3D'
import { ArrowUpRightIcon } from './Icons'

/**
 * 第一屏：桌面端 16:9 横向首屏（强化视觉重心版）
 * - 主视觉重心：左栏巨幅双字体混排标题（重磅无衬线主词 + 轻盈人文衬线副题） + 右栏聚光灯下的首张负责人通行证
 * - 非重心降噪：背景波导降为低明度环境纹理、说明段落缩窄减淡、次要操作弱化为幽灵链接
 */
export function HeroSection({
  onSelectInstitute,
  onScrollToSection,
}: {
  onSelectInstitute: (slug: string) => void
  onScrollToSection: (id: string) => void
}) {
  const { data } = useSiteData()
  const sectionRef = useRef<HTMLElement>(null)

  useEffect(() => {
    const section = sectionRef.current
    if (!section) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    let queued = false
    const updateScrollExit = () => {
      queued = false
      const rect = section.getBoundingClientRect()
      const raw = Math.max(0, Math.min(1, -rect.top / Math.max(1, window.innerHeight * 0.68)))
      const eased = raw * raw * (3 - 2 * raw)
      section.style.setProperty('--title-exit', eased.toFixed(4))
    }

    const onScroll = () => {
      if (!queued) {
        queued = true
        requestAnimationFrame(updateScrollExit)
      }
    }

    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll, { passive: true })
    updateScrollExit()

    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [])

  return (
    <section
      ref={sectionRef}
      id="hero-top"
      aria-label="首屏：德尔塔未来科研院所"
      className="hero-16x9"
      style={{ '--title-exit': 0 } as CSSProperties}
    >
      {/* Attenuated Ambient Telemetry Backdrop */}
      <WaveLaneCanvas quiet density={0.62} className="opacity-50" />
      <div aria-hidden="true" className="hero-16x9__veil" />

      <div className="hero-16x9__frame relative z-10">
        {/* Left Column: Dramatic Multi-Font Focal Hierarchy */}
        <div className="hero-16x9__copy flex flex-col justify-center">
          {/* Whisper-quiet eyebrow */}
          <div className="tl-eyebrow">
            <span className="live-dot" />
            <span>{data.meta.heroSubtitleEn}</span>
          </div>

          {/* Dominant H1: Line 1 Heavy BDOGrotesk + Line 2 Light Editorial Serif */}
          <div className="mt-5">
            <SplitHeading
              as="h1"
              immediate
              text={data.meta.heroSplitTitle}
              className="tl-display text-white"
              secondLineClassName="mt-2 font-serif text-[0.62em] font-light tracking-[-0.02em] text-[#D4E0F8]/[0.82]"
            />
            <div className="mt-3 font-serif text-xl italic tracking-wide text-[#85A9FF]/55 sm:text-2xl">
              Axiomatic Order &amp; Frontier Sciences
            </div>
          </div>

          {/* Receded narrow lede — supports without competing */}
          <p className="tl-lede mt-6">{data.meta.heroLead}</p>

          {/* Unmistakable single primary CTA + quiet secondary actions */}
          <div className="mt-9 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => onScrollToSection('screen-projects')}
              className="tl-btn tl-btn--primary px-7"
            >
              <span>浏览在研课题</span>
              <ArrowUpRightIcon className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => onScrollToSection('screen-center-intro')}
              className="tl-btn tl-btn--ghost"
            >
              <span>六大院所概览</span>
            </button>

            <Link to="/cooperation" className="tl-link ml-1">
              <span>合作与联络</span>
              <ArrowUpRightIcon className="h-3.5 w-3.5" />
            </Link>
          </div>

          {/* Quiet hairline footnote with ArchivoExpanded focal numerals */}
          <div className="mt-11 flex flex-wrap items-center gap-x-8 gap-y-3 border-t border-white/[0.06] pt-6">
            <div className="flex items-baseline gap-2.5">
              <span className="font-expanded text-2xl font-bold tracking-tight text-white">
                0{data.institutes.length}
              </span>
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-white/30">
                核心领域
              </span>
            </div>

            <div className="h-4 w-px bg-white/[0.07]" aria-hidden="true" />

            <div className="flex items-baseline gap-2.5">
              <span className="font-expanded text-2xl font-bold tracking-tight text-white">
                0{data.projects.length}
              </span>
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-white/30">
                在研槽位
              </span>
            </div>

            <div className="h-4 w-px bg-white/[0.07] hidden sm:block" aria-hidden="true" />

            <span className="text-xs text-white/35">
              点击右侧聚光照片直达对应研究院所 →
            </span>
          </div>
        </div>

        {/* Right Column: Spotlight 3D Curved 6-Leader Pass Carousel */}
        <DirectorDeck3D onSelectInstitute={onSelectInstitute} />
      </div>
    </section>
  )
}
