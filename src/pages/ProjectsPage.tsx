import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useSiteData } from '@/context/SiteDataContext'
import { WaveLaneCanvas } from '@/components/WaveLaneCanvas'
import { ProjectsCardSection } from '@/components/ProjectsCardSection'
import { SplitHeading } from '@/components/FrontierPrimitives'
import { ArrowUpRightIcon } from '@/components/Icons'

export function ProjectsPage() {
  const { data } = useSiteData()

  const stats = useMemo(() => {
    const total = data.projects.length
    const avgProgress =
      total > 0
        ? Math.round(
            data.projects.reduce((sum, p) => sum + p.progress, 0) / total
          )
        : 0
    const archived = data.projects.filter((p) => p.status === '已归档').length
    const active = data.projects.filter((p) => p.status === '研发中' || p.status === '验证中').length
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

      {/* Bottom Cross-Navigation */}
      <section aria-label="跨板块索引" className="tl-wrap pt-6">
        <div className="flex flex-wrap items-center justify-between gap-6 rounded-3xl bg-[#0D111C] p-7 ring-1 ring-white/[0.07] sm:p-9">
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
        </div>
      </section>
    </div>
  )
}
