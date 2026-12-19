import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import type { ProjectStatus } from '@/data'
import { useSiteData } from '@/context/SiteDataContext'
import { RevealBlock, SplitHeading } from './FrontierPrimitives'
import { ArrowUpRightIcon } from './Icons'

/**
 * 首页第二屏：科研项目卡片式展示（12 栏主次分明 Bento 版）
 * - 首行：`span 7` 旗舰视觉锚点主卡（高明度影像 + 大号衬线/无衬线标题 + 克莱因徽章） + `span 5` 次级重点卡
 * - 次行：4 张 `span 3` 领域支撑卡（默认降暗收敛，悬停时提亮聚光），零孤行、零平铺均质化
 */
export function ProjectsCardSection({
  standalone = false,
}: {
  standalone?: boolean
} = {}) {
  const { data, getInstituteBySlug, getLeaderBySlug } = useSiteData()
  const [activeFilter, setActiveFilter] = useState<string>('all')
  const [statusFilter, setStatusFilter] = useState<'all' | ProjectStatus>('all')

  const availableStatuses = useMemo(
    () => Array.from(new Set(data.projects.map((p) => p.status))),
    [data.projects]
  )

  const filteredProjects = useMemo(() => {
    return data.projects.filter((p) => {
      const matchesInstitute = activeFilter === 'all' || p.instituteSlug === activeFilter
      const matchesStatus = !standalone || statusFilter === 'all' || p.status === statusFilter
      return matchesInstitute && matchesStatus
    })
  }, [data.projects, activeFilter, standalone, statusFilter])

  return (
    <section
      id={standalone ? undefined : 'screen-projects'}
      aria-label={standalone ? '科研项目筛选与矩阵展示' : '第二屏：科研项目卡片式展示'}
      className={standalone ? 'pt-14 pb-16 sm:pt-16' : 'tl-section'}
    >
      <div className="tl-wrap">
        {/* Dual-Font Section Header */}
        {!standalone && (
          <div className="tl-head">
            <div>
              <div className="tl-eyebrow mb-4">
                <span className="h-1.5 w-1.5 rounded-full bg-[#3B6EFF]" />
                <span>RESEARCH MATRIX · 02</span>
              </div>
              <SplitHeading text="在研课题矩阵" className="tl-h2 text-white" />
              <p className="tl-serif-sub mt-2">Breakthrough Research Portfolio</p>
            </div>
            <p className="tl-lede">
              以主次分明的画幅权重呈现六大领域核心课题。首卡承载旗舰课题重心，全部占位条目均支持后台实时编辑。
            </p>
          </div>
        )}

        {/* Quiet Filter Pills */}
        <div className="tl-filters" role="tablist" aria-label="按院所筛选科研课题">
          <button
            type="button"
            role="tab"
            aria-selected={activeFilter === 'all'}
            onClick={() => setActiveFilter('all')}
            className={`tl-filter ${activeFilter === 'all' ? 'is-active' : ''}`}
          >
            全部领域 ({data.projects.length})
          </button>
          {data.institutes.map((inst) => (
            <button
              key={inst.id}
              type="button"
              role="tab"
              aria-selected={activeFilter === inst.slug}
              onClick={() => setActiveFilter(inst.slug)}
              className={`tl-filter ${activeFilter === inst.slug ? 'is-active' : ''}`}
            >
              {inst.name}
            </button>
          ))}
        </div>

        {standalone && (
          <div
            className="mb-10 -mt-5 flex flex-wrap items-center gap-2"
            role="tablist"
            aria-label="按课题状态筛选"
          >
            <span className="mr-1 font-mono text-[10px] uppercase tracking-[0.16em] text-white/35">
              STATUS
            </span>
            <button
              type="button"
              role="tab"
              aria-selected={statusFilter === 'all'}
              onClick={() => setStatusFilter('all')}
              className={`tl-filter ${statusFilter === 'all' ? 'is-active' : ''}`}
            >
              全部状态
            </button>
            {availableStatuses.map((status) => (
              <button
                key={status}
                type="button"
                role="tab"
                aria-selected={statusFilter === status}
                onClick={() => setStatusFilter(status)}
                className={`tl-filter ${statusFilter === status ? 'is-active' : ''}`}
              >
                {status}
              </button>
            ))}
          </div>
        )}

        {/* 12-Column Asymmetric Focal Bento Grid: Row 1 (7 + 5), Row 2 (3 + 3 + 3 + 3) */}
        {filteredProjects.length > 0 ? (
          <div className="tl-pcards">
            {filteredProjects.map((project, idx) => {
              const inst = getInstituteBySlug(project.instituteSlug)
              const lead = getLeaderBySlug(project.leadSlug)
              const isAll =
                activeFilter === 'all' &&
                (!standalone || statusFilter === 'all') &&
                filteredProjects.length >= 5
              const isHero = isAll && idx === 0
              const isSecondary = isAll && idx === 1
              const spanClass = isAll
                ? isHero
                  ? 'tl-pcard tl-pcard--hero'
                  : isSecondary
                    ? 'tl-pcard tl-pcard--secondary'
                    : 'tl-pcard'
                : 'tl-pcard tl-pcard--filtered'

            return (
              <RevealBlock key={project.id} index={idx % 4} className={spanClass}>
                <Link
                  to={`/project/${project.id}`}
                  className="block h-full w-full"
                  aria-label={`查看课题：${project.name}`}
                >
                  {inst?.image && (
                    <img
                      src={inst.image}
                      alt={project.coverLabel}
                      loading="lazy"
                      className="tl-pcard__img"
                    />
                  )}
                  <div className="tl-pcard__scrim" />

                  {/* Top subtle badges — compact single badge on narrow supporting cards */}
                  <div className="tl-pcard__top">
                    <span
                      className={`tl-pcard__tag whitespace-nowrap ${
                        isHero ? 'tl-pcard__tag--accent' : ''
                      }`}
                    >
                      {isHero
                        ? `FLAGSHIP · ${inst?.name ?? ''}`
                        : isSecondary
                          ? `${inst?.name ?? ''} · ${project.status}`
                          : inst?.name ?? project.status}
                    </span>
                    {project.isPlaceholder && (isHero || isSecondary) && (
                      <span className="tl-pcard__tag whitespace-nowrap">占位可改</span>
                    )}
                  </div>

                  {/* Frosted Bottom Capsule — Scaled by Focal Importance */}
                  <div className="tl-pcard__body">
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="font-mono text-[10px] tracking-[0.14em] text-white/35">
                        {project.id}
                      </span>
                      <span
                        className={`font-expanded font-bold tabular-nums ${
                          isHero
                            ? 'text-xl text-white'
                            : isSecondary
                              ? 'text-base text-white/90'
                              : 'text-xs text-white/60'
                        }`}
                      >
                        {project.progress}%
                      </span>
                    </div>

                    <h3
                      className={`mt-2 tracking-[-0.022em] text-white ${
                        isHero
                          ? 'font-serif text-2xl font-bold leading-snug sm:text-[30px]'
                          : isSecondary
                            ? 'font-display text-xl font-semibold sm:text-2xl'
                            : 'line-clamp-1 font-display text-[17px] font-medium text-white/90'
                      }`}
                    >
                      {project.name}
                    </h3>

                    <p
                      className={`mt-2 leading-relaxed ${
                        isHero
                          ? 'line-clamp-2 max-w-xl text-sm text-white/70'
                          : 'line-clamp-2 text-xs text-white/45'
                      }`}
                    >
                      {project.abstract}
                    </p>

                    <div className="mt-4 h-[1.5px] w-full overflow-hidden rounded-full bg-white/[0.08]">
                      <div
                        style={{ width: `${Math.max(4, project.progress)}%` }}
                        className={`h-full ${isHero ? 'bg-[#3B6EFF] shadow-klein-bar' : 'bg-[#3B6EFF]/75'}`}
                      />
                    </div>

                    <div className="mt-3 flex items-center justify-between text-[11.5px]">
                      <span className="text-white/40">
                        {lead?.name ?? project.leadSlug}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 font-medium ${
                          isHero ? 'text-[#85A9FF]' : 'text-white/65'
                        }`}
                      >
                        <span>{isHero ? '检视旗舰课题' : '详情'}</span>
                        <ArrowUpRightIcon className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  </div>
                </Link>
              </RevealBlock>
            )
          })}
          </div>
        ) : (
          <div className="rounded-3xl bg-[#0D111C] p-10 text-center ring-1 ring-white/[0.07]">
            <p className="font-mono text-[11px] tracking-[0.16em] text-white/35">
              NO MATCHING PROJECTS
            </p>
            <p className="mt-2 font-serif text-xl font-bold text-white">
              当前筛选条件下暂无匹配课题
            </p>
            <p className="mt-2 text-sm text-white/50">
              可重置院所与状态筛选，查看全部公开在研课题矩阵。
            </p>
            <button
              type="button"
              onClick={() => {
                setActiveFilter('all')
                setStatusFilter('all')
              }}
              className="tl-btn tl-btn--sm tl-btn--primary mt-6"
            >
              重置筛选
            </button>
          </div>
        )}
      </div>
    </section>
  )
}
