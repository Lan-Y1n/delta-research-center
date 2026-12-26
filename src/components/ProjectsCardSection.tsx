import { useMemo, useRef } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import type { ProjectStatus } from '@/data'
import { useSiteData } from '@/context/SiteDataContext'
import { RevealBlock } from './FrontierPrimitives'
import { ArrowUpRightIcon } from './Icons'
import { ProjectExplorerSearch } from './ProjectExplorerSearch'

function FeaturedProjects() {
  const { data, getInstituteBySlug } = useSiteData()
  const projects = [...data.projects]
    .sort((a, b) => Number(b.featured) - Number(a.featured))
    .slice(0, 3)

  return (
    <section aria-labelledby="screen-projects" className="tl-wrap home-section">
      <div className="home-heading">
        <h2 id="screen-projects" tabIndex={-1}>在研课题</h2>
        <Link to="/projects" className="tl-link">
          全部项目（{data.projects.length}）<ArrowUpRightIcon />
        </Link>
      </div>
      <div className="project-preview">
        {projects.map((project) => {
          const institute = getInstituteBySlug(project.instituteSlug)
          const name = project.isPlaceholder ? project.name.replace(/^课题占位\s*\d+\s*·\s*/, '') : project.name
          return (
            <Link key={project.id} to={`/project/${project.id}`} className="group min-w-0">
              <div className="project-preview__cover">
                {institute?.image && <img src={institute.image} alt="" loading="lazy" />}
              </div>
              <div className="mt-4 flex items-center gap-2 text-[13px] text-[#a4b3cc]">
                {institute?.name}
                <span className="h-1 w-1 rounded-full bg-[#638dff]" />
                {project.status}
              </div>
              <h3 className="mt-1.5 flex items-baseline justify-between gap-2 text-lg font-medium text-white">
                {name}
                <ArrowUpRightIcon className="h-4 w-4 shrink-0 text-[#85a9ff] transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </h3>
            </Link>
          )
        })}
      </div>
      {!projects.length && <p className="text-white/60">暂无在研课题</p>}
    </section>
  )
}

export function ProjectsCardSection({ standalone = false }: { standalone?: boolean } = {}) {
  return standalone ? <ProjectDirectory /> : <FeaturedProjects />
}

interface ProjectFilters {
  query: string
  activeFilter: string
  statusFilter: 'all' | ProjectStatus
}

const emptyFilters: ProjectFilters = { query: '', activeFilter: 'all', statusFilter: 'all' }

function ProjectDirectory() {
  const { data, getInstituteBySlug, getLeaderBySlug } = useSiteData()
  const location = useLocation()
  const navigate = useNavigate()
  const filters: ProjectFilters = location.state?.projectFilters ?? emptyFilters
  const { query, activeFilter, statusFilter } = filters
  // 返回详情前的检索结果，每次输入都复用当前历史记录。
  const updateFilters = (patch: Partial<ProjectFilters>) => {
    navigate(location, {
      replace: true,
      state: { ...location.state, projectFilters: { ...filters, ...patch } },
    })
  }
  const allInstitutesRef = useRef<HTMLButtonElement>(null)

  const availableStatuses = useMemo(
    () => Array.from(new Set(data.projects.map((p) => p.status))),
    [data.projects]
  )

  // 检索列表、详情与卡片共享同一组结果。
  const keyword = query.trim().toLowerCase()
  const projectsAcrossInstitutes = useMemo(() => {
    if (!keyword && statusFilter === 'all') return data.projects
    return data.projects.filter((p) => {
      if (statusFilter !== 'all' && p.status !== statusFilter) return false
      return !keyword || [p.name, p.nameEn, p.id].some((field) => field.toLowerCase().includes(keyword))
    })
  }, [data.projects, statusFilter, keyword])

  const filteredProjects = useMemo(
    () =>
      activeFilter === 'all'
        ? projectsAcrossInstitutes
        : projectsAcrossInstitutes.filter((p) => p.instituteSlug === activeFilter),
    [activeFilter, projectsAcrossInstitutes]
  )

  const filterLabel = [
    activeFilter === 'all' ? '' : getInstituteBySlug(activeFilter)?.name ?? activeFilter,
    statusFilter === 'all' ? '' : statusFilter,
  ].filter(Boolean).join(' · ')

  const resetFilters = () => updateFilters(emptyFilters)

  return (
    <section aria-label="科研项目筛选与矩阵展示" className="pb-16">
      <ProjectExplorerSearch
        query={query}
        onQueryChange={(query) => updateFilters({ query })}
        filteredProjects={filteredProjects}
        filterLabel={filterLabel}
        onReset={resetFilters}
      />
      <div className="tl-wrap pt-14 sm:pt-16">
        {/* Quiet Filter Pills */}
        <div className="tl-filters" role="tablist" aria-label="按院所筛选科研课题">
          <button
            ref={allInstitutesRef}
            type="button"
            role="tab"
            aria-selected={activeFilter === 'all'}
            onClick={() => updateFilters({ activeFilter: 'all' })}
            className={`tl-filter ${activeFilter === 'all' ? 'is-active' : ''}`}
          >
            全部领域 ({projectsAcrossInstitutes.length})
          </button>
          {data.institutes.map((inst) => (
            <button
              key={inst.id}
              type="button"
              role="tab"
              aria-selected={activeFilter === inst.slug}
              onClick={() => updateFilters({ activeFilter: inst.slug })}
              className={`tl-filter ${activeFilter === inst.slug ? 'is-active' : ''}`}
            >
              {inst.name}
            </button>
          ))}
        </div>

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
            onClick={() => updateFilters({ statusFilter: 'all' })}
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
              onClick={() => updateFilters({ statusFilter: status })}
              className={`tl-filter ${statusFilter === status ? 'is-active' : ''}`}
            >
              {status}
            </button>
          ))}
        </div>

        {(keyword || filterLabel) && (
          <div className="-mt-5 mb-6 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-white/65">
            {keyword && <span className="min-w-0 [overflow-wrap:anywhere]">搜索「{query.trim()}」</span>}
            <span>{filteredProjects.length ? `匹配 ${filteredProjects.length} 项` : '暂无匹配课题'}</span>
            <button
              type="button"
              onClick={() => {
                resetFilters()
                allInstitutesRef.current?.focus({ preventScroll: true })
              }}
              className="shrink-0 py-1 text-[#85A9FF] hover:text-white"
            >
              重置筛选
            </button>
          </div>
        )}

        {/* 12-Column Asymmetric Focal Bento Grid: Row 1 (7 + 5), Row 2 (3 + 3 + 3 + 3) */}
        {filteredProjects.length > 0 && (
          <div className="tl-pcards">
            {filteredProjects.map((project, idx) => {
              const inst = getInstituteBySlug(project.instituteSlug)
              const lead = getLeaderBySlug(project.leadSlug)
              const isAll =
                activeFilter === 'all' &&
                statusFilter === 'all' &&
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
        )}
      </div>
    </section>
  )
}
