import { Link } from 'react-router-dom'
import { useSiteData } from '@/context/SiteDataContext'
import { WaveLaneCanvas } from '@/components/WaveLaneCanvas'
import { SplitHeading, TelemetryRibbon } from '@/components/FrontierPrimitives'
import { CenterIntroSections } from '@/components/CenterIntroSections'

export function AboutPage() {
  const { data } = useSiteData()

  return (
    <div className="min-h-screen">
      <section className="tl-page-hero">
        <WaveLaneCanvas quiet density={0.4} className="opacity-45" />

        <div className="tl-wrap relative z-10">
          <div className="mb-8 flex flex-wrap items-center justify-between gap-3 font-mono text-[10.5px] tracking-[0.16em] text-white/30">
            <div className="flex items-center gap-2">
              <Link to="/" className="transition-colors hover:text-white">
                首页
              </Link>
              <span>/</span>
              <span className="text-white/75">中心介绍</span>
            </div>
            <span>{data.meta.brandEn}</span>
          </div>

          <div className="tl-eyebrow">
            <span className="live-dot" />
            <span>INSTITUTE PROFILE · 研究中心介绍</span>
          </div>

          <SplitHeading
            as="h1"
            immediate
            text="关于德尔塔研究中心"
            className="tl-h1 mt-4 text-white"
          />

          <p className="tl-serif-sub mt-2">
            Six Frontier Divisions · Unified Axiomatic Order
          </p>

          <p className="tl-lede mt-5">{data.meta.heroLead}</p>

          <div className="mt-10 grid grid-cols-3 gap-4 border-t border-white/[0.06] pt-8 sm:max-w-xl">
            <div>
              <div className="font-expanded text-3xl font-bold tracking-tight text-white">
                0{data.institutes.length}
              </div>
              <div className="mt-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-white/35">
                协同领域
              </div>
            </div>
            <div>
              <div className="font-expanded text-3xl font-bold tracking-tight text-white">
                0{data.axioms.length}
              </div>
              <div className="mt-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-white/35">
                治院公理
              </div>
            </div>
            <div>
              <div className="font-expanded text-3xl font-bold tracking-tight text-white">
                0{data.faqs.length}
              </div>
              <div className="mt-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-white/35">
                规范问答
              </div>
            </div>
          </div>
        </div>
      </section>

      <TelemetryRibbon items={data.meta.ribbonItems} />

      <CenterIntroSections pinnedManifesto />
    </div>
  )
}
