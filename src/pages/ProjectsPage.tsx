import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useSiteData } from '@/context/SiteDataContext'
import { WaveLaneCanvas } from '@/components/WaveLaneCanvas'
import { ProjectsCardSection } from '@/components/ProjectsCardSection'
import { RevealBlock, SplitHeading } from '@/components/FrontierPrimitives'
import { ArrowUpRightIcon } from '@/components/Icons'

export function ProjectsPage() {
  const { data, getInstituteBySlug, getLeaderBySlug } = useSiteData()

  const stats = useMemo(() => {
    const total = data.projects.length
    const avgProgress =
      total > 0
        ? Math.round(
            data.projects.reduce((sum, p) => sum + p.progress, 0) / total
          )
        : 0
    const archived = data.projects.filter((p) => p.status === '已归档').length
    const active = total - archived
    return { total, avgProgress, active, archived }
  }, [data.projects])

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
              <span className="text-white/75">科研项目</span>
            </div>
            <span>RESEARCH MATRIX · {data.projects.length} TRACKED</span>
          </div>

          <div className="tl-eyebrow">
            <span className="live-dot" />
            <span>RESEARCH PORTFOLIO · 科研项目矩阵</span>
          </div>

          <SplitHeading
            as="h1"
            immediate
            text="在研课题与科研矩阵"
            className="tl-h1 mt-4 text-white"
          />

          <p className="tl-serif-sub mt-2">Breakthrough Research Portfolio</p>

          <p className="tl-lede mt-5">
            汇总德尔塔研究中心六大领域的公开立项与占位课题，支持按研究院所与阶段状态筛选检视。
          </p>

          <div className="mt-10 grid grid-cols-2 gap-4 border-t border-white/[0.06] pt-8 sm:grid-cols-4">
            <div>
              <div className="font-expanded text-3xl font-bold tracking-tight text-white">
                {String(stats.total).padStart(2, '0')}
              </div>
              <div className="mt-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-white/35">
                立项课题总数
              </div>
            </div>
            <div>
              <div className="font-expanded text-3xl font-bold tracking-tight text-white">
                {stats.avgProgress}%
              </div>
              <div className="mt-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-white/35">
                全矩阵平均进度
              </div>
            </div>
            <div>
              <div className="font-expanded text-3xl font-bold tracking-tight text-white">
                {String(stats.active).padStart(2, '0')}
              </div>
              <div className="mt-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-white/35">
                在研与验证中
              </div>
            </div>
            <div>
              <div className="font-expanded text-3xl font-bold tracking-tight text-white">
                {String(stats.archived).padStart(2, '0')}
              </div>
              <div className="mt-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-white/35">
                战备归档课题
              </div>
            </div>
          </div>
        </div>
      </section>

      <ProjectsCardSection standalone />

      {/* Structured Project Ledger */}
      <section aria-label="课题进度与遥测索引" className="tl-wrap pt-6">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-white/[0.06] pb-5">
          <div>
            <div className="tl-eyebrow">
              <span className="h-1.5 w-1.5 rounded-full bg-[#3B6EFF]" />
              <span>TELEMETRY LEDGER · 课题台账</span>
            </div>
            <h2 className="mt-2 font-serif text-2xl font-bold text-white sm:text-3xl">
              课题进度与遥测索引
            </h2>
          </div>
          <span className="font-mono text-[11px] text-white/35">
            TOTAL {data.projects.length} RECORDS
          </span>
        </div>

        <div className="divide-y divide-white/[0.06] border-b border-white/[0.06]">
          {data.projects.map((project, idx) => {
            const inst = getInstituteBySlug(project.instituteSlug)
            const lead = getLeaderBySlug(project.leadSlug)
            const latestLog = project.telemetryLog[project.telemetryLog.length - 1]

            return (
              <RevealBlock key={project.id} index={idx % 3}>
                <div className="grid gap-5 py-6 lg:grid-cols-12 lg:items-center">
                  <div className="lg:col-span-5">
                    <div className="flex flex-wrap items-center gap-2 font-mono text-[10.5px] tracking-[0.14em] text-white/40">
                      <span>{project.id}</span>
                      {project.isPlaceholder && (
                        <span className="rounded-full bg-white/[0.06] px-2.5 py-0.5 text-[10px] text-white/55">
                          占位可改
                        </span>
                      )}
                    </div>
                    <Link
                      to={`/project/${project.id}`}
                      className="mt-1.5 block font-serif text-xl font-bold text-white transition-colors hover:text-[#85A9FF]"
                    >
                      {project.name}
                    </Link>
                    <p className="mt-0.5 font-serif text-xs italic text-white/40">
                      {project.nameEn}
                    </p>
                  </div>

                  <div className="space-y-1.5 text-xs text-white/55 lg:col-span-3">
                    <div className="flex flex-wrap items-center gap-2">
                      {inst && (
                        <Link
                          to={`/institute/${inst.slug}`}
                          className="text-[#85A9FF] hover:text-white"
                        >
                          {inst.name}
                        </Link>
                      )}
                      <span className="text-white/25">·</span>
                      {lead && (
                        <Link
                          to={`/leader/${lead.slug}`}
                          className="text-white/65 hover:text-white"
                        >
                          {lead.name}
                        </Link>
                      )}
                    </div>
                    {latestLog && (
                      <p className="truncate font-mono text-[11px] text-white/35">{latestLog}</p>
                    )}
                  </div>

                  <div className="lg:col-span-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono text-[#85A9FF]">{project.status}</span>
                      <span className="font-expanded font-bold text-white">
                        {project.progress}%
                      </span>
                    </div>
                    <div className="mt-2 h-[2px] w-full overflow-hidden rounded-full bg-white/[0.08]">
                      <div
                        style={{ width: `${Math.max(4, project.progress)}%` }}
                        className="h-full bg-[#3B6EFF]"
                      />
                    </div>
                  </div>

                  <div className="flex lg:col-span-2 lg:justify-end">
                    <Link
                      to={`/project/${project.id}`}
                      className="tl-btn tl-btn--sm tl-btn--ghost"
                    >
                      <span>查看详情</span>
                      <ArrowUpRightIcon className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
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
              NEXT SECTOR · 延展预览
            </div>
            <h2 className="mt-2 font-serif text-2xl font-bold text-white">
              体验交互式四阶段课题展位或发起科研合作
            </h2>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link to="/showcase" className="tl-btn tl-btn--primary">
              <span>前往课题展位</span>
              <ArrowUpRightIcon className="h-4 w-4" />
            </Link>
            <Link to="/cooperation" className="tl-btn tl-btn--ghost">
              <span>合作与联络</span>
            </Link>
          </div>
        </section>
      </section>
    </div>
  )
}
