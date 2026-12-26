import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useSiteData } from '@/context/SiteDataContext'
import { WaveLaneCanvas } from '@/components/WaveLaneCanvas'
import { RevealBlock, SplitHeading } from '@/components/FrontierPrimitives'
import { ArrowUpRightIcon, InstituteGlyph, LockIcon } from '@/components/Icons'

type DivisionKindFilter = 'all' | 'institute' | 'division'

export function InstitutesPage() {
  const { data, getLeaderByInstituteSlug, getProjectsByInstituteSlug } = useSiteData()
  const [kindFilter, setKindFilter] = useState<DivisionKindFilter>('all')

  const totalFacilities = useMemo(
    () => data.institutes.reduce((sum, inst) => sum + inst.facilities.length, 0),
    [data.institutes]
  )

  const filteredInstitutes = useMemo(() => {
    if (kindFilter === 'all') return data.institutes
    return data.institutes.filter((inst) => inst.kind === kindFilter)
  }, [data.institutes, kindFilter])

  const instituteCount = useMemo(
    () => data.institutes.filter((inst) => inst.kind === 'institute').length,
    [data.institutes]
  )

  const divisionCount = useMemo(
    () => data.institutes.filter((inst) => inst.kind === 'division').length,
    [data.institutes]
  )

  return (
    <div className="min-h-screen pb-24">
      <section className="tl-page-hero">
        <WaveLaneCanvas quiet density={0.4} className="opacity-45" />

        <div className="tl-wrap relative z-10">
          <div className="mb-8 flex flex-wrap items-center justify-between gap-3 font-mono text-[10.5px] tracking-[0.16em] text-white/30">
            <div className="flex items-center gap-2">
              <Link to="/" className="transition-colors hover:text-white">
                首页
              </Link>
              <span>/</span>
              <span className="text-white/75">六大院所</span>
            </div>
            <span>06 DIVISIONS · SECTOR Δ01–Δ06</span>
          </div>

          <div className="tl-eyebrow">
            <span className="live-dot" />
            <span>SIX FRONTIER DIVISIONS · 院所总览</span>
          </div>

          <SplitHeading
            as="h1"
            immediate
            text="六大院所序列"
            className="tl-h1 mt-4 text-white"
          />

          <p className="tl-serif-sub mt-2">
            Five Foundational Institutes &amp; Armed Forces Division
          </p>

          <p className="tl-lede mt-5">{data.meta.centerIntroLead}</p>

          <div className="mt-10 grid grid-cols-2 gap-4 border-t border-white/[0.06] pt-8 sm:grid-cols-4">
            <div>
              <div className="font-expanded text-3xl font-bold tracking-tight text-white">
                {String(data.institutes.length).padStart(2, '0')}
              </div>
              <div className="mt-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-white/35">
                协同领域序列
              </div>
            </div>
            <div>
              <div className="font-expanded text-3xl font-bold tracking-tight text-white">
                {String(data.personnel.length).padStart(2, '0')}
              </div>
              <div className="mt-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-white/35">
                在编首席负责人
              </div>
            </div>
            <div>
              <div className="font-expanded text-3xl font-bold tracking-tight text-white">
                {String(data.projects.length).padStart(2, '0')}
              </div>
              <div className="mt-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-white/35">
                在研公开课题
              </div>
            </div>
            <div>
              <div className="font-expanded text-3xl font-bold tracking-tight text-white">
                {String(totalFacilities).padStart(2, '0')}
              </div>
              <div className="mt-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-white/35">
                深层设施平台
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="tl-wrap pt-14 sm:pt-16">
        <div className="tl-filters" role="tablist" aria-label="按序列类型筛选院所">
          <button
            type="button"
            role="tab"
            aria-selected={kindFilter === 'all'}
            onClick={() => setKindFilter('all')}
            className={`tl-filter ${kindFilter === 'all' ? 'is-active' : ''}`}
          >
            全部序列 ({data.institutes.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={kindFilter === 'institute'}
            onClick={() => setKindFilter('institute')}
            className={`tl-filter ${kindFilter === 'institute' ? 'is-active' : ''}`}
          >
            基础科学研究院 ({instituteCount})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={kindFilter === 'division'}
            onClick={() => setKindFilter('division')}
            className={`tl-filter ${kindFilter === 'division' ? 'is-active' : ''}`}
          >
            战略防务序列 ({divisionCount})
          </button>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {filteredInstitutes.map((inst, idx) => {
            const leader = getLeaderByInstituteSlug(inst.slug)
            const instProjects = getProjectsByInstituteSlug(inst.slug)

            return (
              <RevealBlock key={inst.id} index={idx % 2}>
                <article className="flex h-full flex-col overflow-hidden rounded-3xl bg-[#0D111C] ring-1 ring-white/[0.07]">
                  <div className="relative aspect-[16/9] overflow-hidden bg-[#06080E]">
                    <img
                      src={inst.image}
                      alt={inst.name}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0D111C] via-[#06080E]/30 to-transparent" />

                    <div className="absolute left-5 right-5 top-4 flex items-center justify-between gap-3">
                      <span className="rounded-full bg-[#06080E]/75 px-3 py-1 font-mono text-[10px] tracking-[0.14em] text-white/75 backdrop-blur-md">
                        {inst.code} · {inst.coordinates}
                      </span>
                      <span className="inline-flex items-center gap-2 rounded-full bg-[#002FA7] px-3 py-1 text-white shadow-klein-glow">
                        <InstituteGlyph icon={inst.icon} className="h-3.5 w-3.5" />
                        <span className="font-expanded text-xs font-bold">
                          0{inst.order}
                        </span>
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-6 sm:p-7">
                    <div>
                      <h2 className="font-serif text-2xl font-bold tracking-tight text-white sm:text-3xl">
                        {inst.name}
                      </h2>
                      <p className="mt-1 font-serif text-sm italic text-white/40">
                        {inst.nameEn}
                      </p>
                      <p className="mt-3 font-mono text-[11px] tracking-[0.12em] text-[#85A9FF]/80">
                        {inst.tagline}
                      </p>
                      <p className="mt-3 text-sm leading-relaxed text-white/60">
                        {inst.description}
                      </p>

                      <div className="mt-5 border-t border-white/[0.06] pt-4 font-mono text-[11px] text-white/40">
                        {inst.directives.length} 核心方向 · {inst.facilities.length} 实验设施 ·{' '}
                        {instProjects.length} 在研课题
                      </div>
                    </div>

                    <div className="mt-6 space-y-4">
                      {leader && (
                        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#06080E]/75 p-4 ring-1 ring-white/[0.05]">
                          <div className="flex min-w-0 items-center gap-3.5">
                            <img
                              src={leader.portrait}
                              alt={leader.name}
                              loading="lazy"
                              className="h-12 w-10 shrink-0 rounded-xl object-cover ring-1 ring-white/15"
                            />
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 font-serif text-base font-bold text-white">
                                {leader.isEncrypted && <LockIcon className="h-3.5 w-3.5 shrink-0 text-[#85A9FF]" />}
                                <span className="[overflow-wrap:anywhere]">{leader.name}</span>
                              </div>
                              <div className="text-xs text-white/45 [overflow-wrap:anywhere]">{leader.title}</div>
                            </div>
                          </div>

                          <Link
                            to={`/leader/${leader.slug}`}
                            className="tl-btn tl-btn--sm tl-btn--ghost"
                          >
                            <span>负责人档案</span>
                          </Link>
                        </div>
                      )}

                      <div className="flex items-center justify-end">
                        <Link
                          to={`/institute/${inst.slug}`}
                          className="tl-btn tl-btn--sm tl-btn--primary w-full sm:w-auto"
                        >
                          <span>进入{inst.name}</span>
                          <ArrowUpRightIcon className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    </div>
                  </div>
                </article>
              </RevealBlock>
            )
          })}
        </div>

        {/* Bottom Cross-Navigation */}
        <section
          aria-label="跨板块索引"
          className="mt-16 flex flex-wrap items-center justify-between gap-6 rounded-3xl bg-[#0D111C] p-7 ring-1 ring-white/[0.07] sm:p-9"
        >
          <div>
            <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-white/35">
              CONTINUE EXPLORATION · 跨板块延展
            </div>
            <h2 className="mt-2 font-serif text-2xl font-bold text-white">
              检视全部在研课题矩阵或中心治理架构
            </h2>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link to="/projects" className="tl-btn tl-btn--primary">
              <span>前往科研项目矩阵</span>
              <ArrowUpRightIcon className="h-4 w-4" />
            </Link>
            <Link to="/about" className="tl-btn tl-btn--ghost">
              <span>查阅中心介绍</span>
            </Link>
          </div>
        </section>
      </div>
    </div>
  )
}
