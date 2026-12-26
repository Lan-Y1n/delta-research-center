import { useEffect, useRef, type CSSProperties } from 'react'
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
      <WaveLaneCanvas quiet density={0.48} className="opacity-35" />
      <div aria-hidden="true" className="hero-16x9__veil" />

      <div className="hero-16x9__frame relative z-10">
        {/* Left Column: Dramatic Multi-Font Focal Hierarchy */}
        <div className="hero-16x9__copy flex flex-col justify-center">
          {/* Whisper-quiet eyebrow */}
          <div className="tl-eyebrow" title={data.meta.heroBadge}>
            <span className="live-dot" role="img" aria-label={data.meta.heroBadge} />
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
          </div>

          {/* Receded narrow lede — supports without competing */}
          <p className="tl-lede">{data.meta.heroLead}</p>

          {/* Unmistakable single primary CTA + quiet secondary actions */}
          <div className="hero-16x9__actions">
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
              onClick={() => onScrollToSection('institute-overview')}
              className="tl-btn tl-btn--ghost"
            >
              <span>六大院所概览</span>
            </button>
          </div>
        </div>

        {/* Right Column: Spotlight 3D Curved 6-Leader Pass Carousel */}
        <DirectorDeck3D onSelectInstitute={onSelectInstitute} />
      </div>
    </section>
  )
}
