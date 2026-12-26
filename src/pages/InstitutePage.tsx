import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { useSiteData } from '@/context/SiteDataContext'
import { WaveLaneCanvas } from '@/components/WaveLaneCanvas'
import { RevealBlock, SplitHeading } from '@/components/FrontierPrimitives'
import { ArrowUpRightIcon, LockIcon } from '@/components/Icons'

export function InstitutePage() {
  const { slug } = useParams<{ slug: string }>()
  const {
    data,
    getInstituteBySlug,
    getLeaderByInstituteSlug,
    getProjectsByInstituteSlug,
  } = useSiteData()

  const institute = getInstituteBySlug(slug)
  const leader = institute ? getLeaderByInstituteSlug(institute.slug) : undefined
  const isArmedForces =
    institute?.slug === 'armed-forces' || institute?.id === 'inst-armed-forces'
  const hasLeader = Boolean(leader)
  const heroImgRef = useRef<HTMLImageElement>(null)
  const [activeAnchor, setActiveAnchor] = useState('area-directives')

  useEffect(() => {
    const img = heroImgRef.current
    if (!img) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let queued = false
    const onScroll = () => {
      if (queued) return
      queued = true
      requestAnimationFrame(() => {
        queued = false
        const rect = img.getBoundingClientRect()
        const offset = (rect.top + rect.height / 2 - window.innerHeight / 2) * -0.05
        img.style.transform = `translate3d(0, ${offset.toFixed(1)}px, 0) scale(1.06)`
      })
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    onScroll()
    return () => window.removeEventListener('scroll', onScroll)
  }, [slug])

  useEffect(() => {
    const sections = Array.from(document.querySelectorAll<HTMLElement>('.tl-areas section[id]'))
    if (!sections.length) return
    // 在导航栏下沿按阅读顺序判定，避免同屏出现多节时高亮跳到下一节。
    const marker = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) + 1
    let frame = 0
    const update = () => {
      frame = 0
      let current = sections[0]
      for (const section of sections) {
        if (section.getBoundingClientRect().top > marker) break
        current = section
      }
      setActiveAnchor(current.id)
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    return () => {
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      cancelAnimationFrame(frame)
    }
  }, [slug, isArmedForces, hasLeader])

  if (!institute) {
    return <Navigate to="/" replace />
  }

  const instProjects = getProjectsByInstituteSlug(institute.slug)

  const orderedSections = [
    { id: 'area-directives', navLabel: '核心研究方向', eyebrowEn: 'CORE DIRECTIVES' },
    ...(leader
      ? [{ id: 'area-director', navLabel: '院所负责人介绍', eyebrowEn: 'CHIEF DIRECTOR' }]
      : []),
    ...(isArmedForces
      ? [{ id: 'area-facilities', navLabel: '实验与防卫设施', eyebrowEn: 'KEY FACILITIES' }]
      : []),
    { id: 'area-projects', navLabel: '所内在研课题', eyebrowEn: 'AFFILIATED PROJECTS' },
  ].map((item, idx) => ({
    ...item,
    num: String(idx + 1).padStart(2, '0'),
  }))

  const sectionNumbers = Object.fromEntries(orderedSections.map((s) => [s.id, s.num])) as Record<
    string,
    string
  >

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
              <span className="text-white/75">{institute.name}</span>
            </div>
            <span>
              {institute.code} · {institute.coordinates}
            </span>
          </div>

          <div className="grid gap-10 lg:grid-cols-12 lg:items-end">
            <div className="relative lg:col-span-7">
              <span
                aria-hidden="true"
                className="pointer-events-none block font-expanded text-6xl font-extrabold leading-none tracking-tighter text-white/[0.06] sm:text-8xl"
              >
                0{institute.order}
              </span>

              <SplitHeading
                as="h1"
                immediate
                text={institute.name}
                className="tl-h1 mt-2 text-white"
              />

              <p className="tl-serif-sub mt-2">{institute.nameEn}</p>

              <p className="mt-4 font-mono text-[11px] tracking-[0.16em] text-[#85A9FF]/80">
                {institute.tagline}
              </p>

              <p className="tl-lede mt-6">{institute.description}</p>
            </div>

            <div className="lg:col-span-5">
              <div className="relative aspect-[16/10] overflow-hidden rounded-3xl bg-[#0D111C] shadow-2xl ring-1 ring-white/10">
                <img
                  ref={heroImgRef}
                  src={institute.image}
                  alt={institute.name}
                  className="h-full w-full object-cover"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#06080E]/75 via-transparent to-transparent" />
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="tl-wrap pt-16 sm:pt-24">
        <div className="tl-areas">
          <nav aria-label="院所页面导航" className="tl-areas__nav">
            {orderedSections.map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                aria-current={activeAnchor === item.id ? 'location' : undefined}
                onClick={() => setActiveAnchor(item.id)}
                className={`tl-areas__link ${activeAnchor === item.id ? 'is-active' : ''}`}
              >
                {item.num} · {item.navLabel}
              </a>
            ))}
          </nav>

          <div className="space-y-8">
            {/* 01 Core Directives */}
            <section id="area-directives">
              <RevealBlock className="tl-area">
                <div className="tl-eyebrow">
                  <span>{sectionNumbers['area-directives']} · CORE DIRECTIVES</span>
                </div>
                <h2 className="mt-2 font-serif text-2xl font-bold text-white sm:text-3xl">
                  核心研究与行动方向
                </h2>

                <div className="mt-7 divide-y divide-white/[0.06] border-t border-white/[0.06]">
                  {institute.directives.map((dir, i) => {
                    const [zh, en] = dir.split('·')
                    return (
                      <div
                        key={`${dir}-${i}`}
                        className="flex flex-wrap items-baseline justify-between gap-4 py-4"
                      >
                        <div className="flex items-baseline gap-5">
                          <span className="font-expanded text-xs font-bold text-[#85A9FF]">
                            0{i + 1}
                          </span>
                          <span className="text-[15.5px] font-medium text-white">{zh.trim()}</span>
                        </div>
                        {en && (
                          <span className="font-serif text-sm italic text-white/35">
                            {en.trim()}
                          </span>
                        )}
                      </div>
                    )
                  })}
                </div>
              </RevealBlock>
            </section>

            {/* 02 Prominent Spotlight Banner -> Leader's Independent Personal Profile Page */}
            {leader && (
              <section id="area-director" aria-label="院所负责人专席入口">
                <RevealBlock
                  panel
                  className="tl-section--klein rounded-[28px] p-7 shadow-klein-glow sm:p-10"
                >
                  <div className="grid items-center gap-6 sm:grid-cols-[auto_minmax(0,1fr)] xl:grid-cols-[auto_minmax(0,1fr)_auto]">
                    <div className="relative h-28 w-24 overflow-hidden rounded-2xl bg-[#06080E]/50 shadow-xl ring-1 ring-white/25 sm:row-span-2 sm:h-32 sm:w-28 xl:row-span-1">
                      <img
                        src={leader.portrait}
                        alt={leader.name}
                        className="h-full w-full object-cover"
                      />
                    </div>

                    <div className="min-w-0 [overflow-wrap:anywhere]">
                      <div className="inline-flex items-center gap-2 font-mono text-[10px] tracking-[0.18em] text-white/70">
                        {leader.isEncrypted && <LockIcon className="h-3 w-3" />}
                        <span>{leader.personnelCode} · CHIEF DIRECTOR</span>
                      </div>
                      <h2 className="mt-2 font-serif text-3xl font-bold tracking-tight text-white sm:text-4xl">
                        {leader.name}
                      </h2>
                      <p className="mt-1 font-serif text-base italic text-white/70">
                        {leader.title}
                      </p>
                      <p className="mt-3 max-w-xl text-[13.5px] leading-relaxed text-white/75">
                        {leader.summary}
                      </p>
                    </div>
                    <Link
                      to={`/leader/${leader.slug}`}
                      className="tl-btn tl-btn--paper sm:justify-self-start"
                    >
                      <span>查看负责人档案</span>
                      <ArrowUpRightIcon className="h-4 w-4" />
                    </Link>
                  </div>
                </RevealBlock>
              </section>
            )}

            {/* 03 Facilities (Armed Forces Division only) */}
            {isArmedForces && (
              <section id="area-facilities">
                <RevealBlock className="tl-area">
                  <div className="tl-eyebrow">
                    <span>{sectionNumbers['area-facilities']} · KEY FACILITIES</span>
                  </div>
                  <h2 className="mt-2 font-serif text-2xl font-bold text-white sm:text-3xl">
                    核心实验与基础设施平台
                  </h2>

                  <div className="mt-7 grid gap-4 sm:grid-cols-2">
                    {institute.facilities.map((fac, i) => {
                      const [zh, en] = fac.split('·')
                      return (
                        <div key={`${fac}-${i}`} className="rounded-2xl bg-[#06080E]/65 p-5">
                          <div className="font-mono text-[10px] tracking-[0.16em] text-white/30">
                            FACILITY 0{i + 1}
                          </div>
                          <div className="mt-2 text-base font-medium text-white">{zh.trim()}</div>
                          {en && (
                            <div className="mt-1 font-serif text-sm italic text-white/40">
                              {en.trim()}
                            </div>
                          )}
                        </div>
                      )
                    })}
                  </div>
                </RevealBlock>
              </section>
            )}

            {/* Affiliated Projects */}
            <section id="area-projects">
              <RevealBlock className="tl-area">
                <div className="tl-eyebrow">
                  <span>{sectionNumbers['area-projects']} · AFFILIATED PROJECTS</span>
                </div>
                <h2 className="mt-2 font-serif text-2xl font-bold text-white sm:text-3xl">
                  所内在研课题 ({instProjects.length})
                </h2>

                {instProjects.length > 0 ? (
                  <div className="mt-7 grid gap-4 sm:grid-cols-2">
                    {instProjects.map((project) => (
                      <Link
                        key={project.id}
                        to={`/project/${project.id}`}
                        className="group flex flex-col justify-between rounded-2xl bg-[#06080E]/70 p-6 transition-colors hover:bg-[#141A2B]"
                      >
                        <div>
                          <div className="flex items-center justify-between font-mono text-[10.5px] text-white/35">
                            <span>{project.id}</span>
                            <span className="text-[#85A9FF]">{project.status}</span>
                          </div>
                          <h3 className="mt-3 font-serif text-xl font-bold text-white">
                            {project.name}
                          </h3>
                          <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-white/45">
                            {project.abstract}
                          </p>
                        </div>

                        <div className="mt-6">
                          <div className="h-[1.5px] w-full overflow-hidden rounded-full bg-white/[0.08]">
                            <div
                              style={{ width: `${project.progress}%` }}
                              className="h-full bg-[#3B6EFF]"
                            />
                          </div>
                          <div className="mt-3 flex items-center justify-between text-xs">
                            <span className="font-expanded font-bold text-white/80">
                              {project.progress}%
                            </span>
                            <span className="inline-flex items-center gap-1 text-[#85A9FF]">
                              <span>课题详情</span>
                              <ArrowUpRightIcon className="h-3.5 w-3.5" />
                            </span>
                          </div>
                        </div>
                      </Link>
                    ))}
                  </div>
                ) : (
                  <p className="mt-6 text-sm text-white/45">
                    当前领域暂无公开立项，可在管理后台实时新增。
                  </p>
                )}
              </RevealBlock>
            </section>
          </div>
        </div>

        {/* Bottom Receded 6-Division Switcher */}
        <section aria-label="切换其他主要领域" className="mt-20 border-t border-white/[0.06] pt-12">
          <div className="mb-5 font-mono text-[10px] uppercase tracking-[0.18em] text-white/30">
            ALL SIX DIVISIONS · 切换其他研究院所
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {data.institutes.map((item, idx) => {
              const current = item.slug === institute.slug
              return (
                <Link
                  key={item.id}
                  to={`/institute/${item.slug}`}
                  className={`rounded-2xl p-4 text-sm transition-all ${
                    current
                      ? 'bg-[#002FA7] text-white shadow-klein-glow'
                      : 'bg-[#0D111C] text-white/45 hover:bg-[#141A2B] hover:text-white'
                  }`}
                >
                  <div className="font-expanded text-[11px] font-bold opacity-55">
                    0{idx + 1}
                  </div>
                  <div className="mt-1.5 font-medium">{item.name}</div>
                </Link>
              )
            })}
          </div>
        </section>
      </div>
    </div>
  )
}
