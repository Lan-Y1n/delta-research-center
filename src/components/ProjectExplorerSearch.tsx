import { useEffect, useRef, useState, type MouseEvent } from 'react'
import { Link } from 'react-router-dom'
import type { Project, ProjectStatus } from '@/data'
import { useSiteData } from '@/context/SiteDataContext'
import { ArrowUpRightIcon } from './Icons'

const STATUS_BADGE_CLASSES: Record<ProjectStatus, string> = {
  研发中: 'bg-[#002FA7]/45 text-[#B8CEFF] ring-1 ring-inset ring-[#3B6EFF]/45',
  验证中: 'bg-emerald-500/15 text-emerald-300 ring-1 ring-inset ring-emerald-400/35',
  绝密: 'bg-amber-500/15 text-amber-300 ring-1 ring-inset ring-amber-400/35',
  已归档: 'bg-white/[0.08] text-white/60 ring-1 ring-inset ring-white/[0.12]',
  待立项: 'bg-violet-500/15 text-violet-300 ring-1 ring-inset ring-violet-400/35',
}

function getStatusBadgeClass(status: ProjectStatus): string {
  return (
    STATUS_BADGE_CLASSES[status] ??
    'bg-white/[0.08] text-white/70 ring-1 ring-inset ring-white/[0.12]'
  )
}

function showInViewport(element: HTMLElement | null) {
  if (!element) return
  element.focus({ preventScroll: true })
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  element.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' })
}

interface ProjectExplorerProps {
  query: string
  onQueryChange: (value: string) => void
  filteredProjects: Project[]
  filterLabel: string
  onReset: () => void
}

export function ProjectExplorerSearch({
  query,
  onQueryChange,
  filteredProjects,
  filterLabel,
  onReset,
}: ProjectExplorerProps) {
  const { data, getInstituteBySlug, getLeaderBySlug } = useSiteData()
  const searchRef = useRef<HTMLInputElement>(null)
  const selectedRowRef = useRef<HTMLButtonElement>(null)
  const detailRef = useRef<HTMLDivElement>(null)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [expanded, setExpanded] = useState(false)

  const trimmedQuery = query.trim()
  const hasResults = filteredProjects.length > 0
  const selectedProject = filteredProjects.find((project) => project.id === selectedId)
  const leftHidden = expanded && !!selectedProject

  const filterKey = `${query}\0${filterLabel}`
  const prevFilterKeyRef = useRef(filterKey)

  // 仅在搜索词或院所/状态筛选条件实际变化时恢复左栏，避免后台数据刷新意外折叠全宽详情。
  useEffect(() => {
    if (prevFilterKeyRef.current !== filterKey) {
      prevFilterKeyRef.current = filterKey
      setExpanded(false)
    }
  }, [filterKey])

  // 仅当选中项目已从数据源中被删除时清除选中态，临时搜索无匹配时保留原选中项。
  useEffect(() => {
    if (selectedId !== null && !data.projects.some((project) => project.id === selectedId)) {
      setSelectedId(null)
      setExpanded(false)
    }
  }, [data.projects, selectedId])

  const selectedInstitute = selectedProject
    ? getInstituteBySlug(selectedProject.instituteSlug)
    : undefined
  const selectedLeader = selectedProject
    ? getLeaderBySlug(selectedProject.leadSlug)
    : undefined

  useEffect(() => {
    if (!leftHidden) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setExpanded(false)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [leftHidden])

  const resetSearch = () => {
    setExpanded(false)
    onReset()
    searchRef.current?.focus()
  }

  const handleDetailPaneClick = (e: MouseEvent<HTMLDivElement>) => {
    if (!selectedProject || leftHidden || !window.matchMedia('(min-width: 1024px)').matches) return

    const selection = window.getSelection()
    if (selection && !selection.isCollapsed && selection.toString().trim().length > 0) {
      return
    }

    const target = e.target as HTMLElement | null
    if (
      target?.closest(
        'a, button, input, textarea, select, summary, [role="button"], [data-no-collapse="true"]'
      )
    ) {
      return
    }

    setExpanded(true)
  }

  return (
    <section
      id="project-explorer"
      aria-label="项目详细信息检索工作台"
      className="tl-wrap pt-14 pb-4 sm:pt-16"
    >
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-white/[0.06] pb-5">
        <div>
          <div className="tl-eyebrow">
            <span className="h-1.5 w-1.5 rounded-full bg-[#3B6EFF]" />
            <span>PROJECT EXPLORER · 详细信息检索</span>
          </div>
          <h2 className="mt-2 font-serif text-2xl font-bold text-white sm:text-3xl">
            科研项目<span className="hidden lg:inline">双栏</span>检视台
          </h2>
        </div>
        <p className="font-mono text-[11px] tracking-[0.1em] text-white/40">
          支持按名称、英文名与编号实时筛选
        </p>
      </div>

      <div className="overflow-hidden rounded-3xl bg-[#0D111C] ring-1 ring-white/[0.08]">
        {/* Top Explorer Search Toolbar (always visible) */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.07] bg-[#090D17] px-4 py-3.5 sm:px-6">
          <div className="relative w-full min-w-0 sm:max-w-xl sm:flex-1">
            <svg
              viewBox="0 0 20 20"
              fill="none"
              aria-hidden="true"
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40"
            >
              <circle cx="9" cy="9" r="5.5" stroke="currentColor" strokeWidth="1.6" />
              <path
                d="M13.2 13.2L17 17"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            </svg>
            <input
              ref={searchRef}
              type="text"
              value={query}
              onChange={(e) => {
                setExpanded(false)
                onQueryChange(e.target.value)
              }}
              aria-label="搜索科研项目"
              placeholder="项目名称、英文名或编号"
              className={`h-11 w-full rounded-xl border border-white/[0.1] bg-[#06080E] pl-10 text-base text-white placeholder:text-white/45 transition-colors focus:border-[#3B6EFF] focus:outline-none focus:ring-1 focus:ring-[#3B6EFF]/60 sm:h-10 sm:text-sm ${query ? 'pr-16' : 'pr-3'}`}
            />
            {query.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setExpanded(false)
                  onQueryChange('')
                  searchRef.current?.focus()
                }}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-md px-3 py-2 font-mono text-xs text-white/65 transition-colors hover:bg-white/[0.08] hover:text-white"
              >
                清空
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <span role="status" className="font-mono text-[11px] tabular-nums text-white/60">
              匹配 {filteredProjects.length} / {data.projects.length} 项
            </span>
            {hasResults && (
              <span
                className={`rounded-full px-2.5 py-1 font-mono text-[10px] tracking-[0.1em] ${
                  leftHidden
                    ? 'bg-[#002FA7]/45 text-[#B8CEFF] ring-1 ring-inset ring-[#3B6EFF]/45'
                    : 'hidden bg-white/[0.06] text-white/55 ring-1 ring-inset ring-white/[0.1] lg:inline'
                }`}
              >
                {leftHidden ? '全宽详情' : '双栏视图'}
              </span>
            )}
          </div>
          {filterLabel && (
            <div className="flex w-full items-center gap-3 text-xs text-white/60">
              <span className="min-w-0 [overflow-wrap:anywhere]">已筛选 · {filterLabel}</span>
              {hasResults && (
                <button type="button" onClick={resetSearch} className="shrink-0 text-[#85A9FF] hover:text-white">
                  重置全部
                </button>
              )}
            </div>
          )}
        </div>

        {/* Split-Pane Body */}
        <div
          data-explorer-split
          className={
            leftHidden || !hasResults
              ? 'grid grid-cols-1'
              : 'grid grid-cols-1 lg:grid-cols-[minmax(360px,42%)_minmax(0,1fr)]'
          }
        >
          {/* Left Pane: Windows Explorer "Details" List */}
          {!leftHidden && (
            <aside
              data-explorer-pane="list"
              aria-label="项目列表"
              className="flex min-w-0 flex-col border-b border-white/[0.07] bg-[#080B14] lg:border-b-0 lg:border-r lg:border-white/[0.07]"
            >
              {/* Column Header Row */}
              <div
                aria-hidden="true"
                className={`hidden ${hasResults ? 'sm:grid' : ''} grid-cols-[minmax(0,1fr)_6.75rem_4.5rem] items-center gap-3 border-b border-white/[0.08] bg-[#06080E]/85 px-4 py-2.5 font-mono text-[10.5px] uppercase tracking-[0.14em] text-white/45`}
              >
                <div className="truncate border-r border-white/[0.06] pr-2">名称</div>
                <div className="truncate border-r border-white/[0.06] pr-2">编号</div>
                <div className="truncate text-right sm:text-left">状态</div>
              </div>

              {/* Project Rows or Empty Search State */}
              {hasResults ? (
                <div
                  role="listbox"
                  aria-label="项目详细信息列表"
                  className="divide-y divide-white/[0.05] lg:max-h-[760px] lg:overflow-y-auto"
                >
                  {filteredProjects.map((project) => {
                    const isSelected = project.id === selectedId
                    return (
                      <button
                        key={project.id}
                        ref={isSelected ? selectedRowRef : undefined}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        data-project-id={project.id}
                        onClick={() => {
                          setSelectedId(project.id)
                          if (!window.matchMedia('(min-width: 1024px)').matches) {
                            showInViewport(detailRef.current)
                          }
                        }}
                        className={`grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 border-l-2 px-4 py-3 text-left transition-colors sm:grid-cols-[minmax(0,1fr)_6.75rem_4.5rem] sm:py-2.5 ${
                          isSelected
                            ? 'border-l-[#3B6EFF] bg-[#002FA7]/35 text-white ring-1 ring-inset ring-[#3B6EFF]/75'
                            : 'border-l-transparent text-white/80 hover:bg-white/[0.04]'
                        }`}
                      >
                        <div className="col-span-2 min-w-0 [overflow-wrap:anywhere] sm:col-span-1 sm:pr-1">
                          <div
                            title={project.name}
                            className={`text-sm font-medium sm:text-[13.5px] ${
                              isSelected ? 'text-white' : 'text-white/90'
                            }`}
                          >
                            {project.name}
                          </div>
                          <div
                            title={project.nameEn}
                            className={`mt-0.5 font-mono text-[10px] ${
                              isSelected ? 'text-[#B8CEFF]/80' : 'text-white/50'
                            }`}
                          >
                            {project.nameEn}
                          </div>
                        </div>

                        <div
                          className={`truncate font-mono text-[11px] tabular-nums ${
                            isSelected ? 'text-white/90' : 'text-white/55'
                          }`}
                        >
                          {project.id}
                        </div>

                        <div className="flex justify-end sm:justify-start">
                          <span
                            className={`inline-flex whitespace-nowrap rounded-md px-1.5 py-0.5 font-mono text-[10px] leading-none ${getStatusBadgeClass(
                              project.status
                            )}`}
                          >
                            {project.status}
                          </span>
                        </div>
                      </button>
                    )
                  })}
                </div>
              ) : (
                <div className="flex min-h-[260px] min-w-0 flex-col items-center justify-center px-5 py-12 text-center sm:px-6">
                  <p className="font-mono text-[10.5px] tracking-[0.16em] text-white/35">
                    NO MATCHING PROJECTS
                  </p>
                  <p className="mt-2 max-w-full font-serif text-lg font-bold text-white [overflow-wrap:anywhere]">
                    {trimmedQuery ? `未找到包含「${trimmedQuery}」的项目` : '当前筛选条件下暂无项目'}
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-white/55">
                    {filterLabel ? '请切换院所或状态，或重置全部条件。' : '请尝试其他项目名称、英文名或编号。'}
                  </p>
                  {(trimmedQuery || filterLabel) && (
                    <button
                      type="button"
                      onClick={resetSearch}
                      className="tl-btn tl-btn--sm tl-btn--ghost mt-5"
                    >
                      {filterLabel ? '重置全部条件' : '清空搜索词'}
                    </button>
                  )}
                </div>
              )}
            </aside>
          )}

          {/* Right Pane: Selected Project Full Detail View */}
          {hasResults && (
            <div
              ref={detailRef}
              data-explorer-pane="detail"
              tabIndex={-1}
              role="region"
              aria-label="项目详情"
              onClick={handleDetailPaneClick}
              className="flex min-w-0 flex-col bg-[#0D111C] [overflow-wrap:anywhere]"
            >
              {/* Right Pane Action Bar */}
              <div
                data-no-collapse="true"
                className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.06] bg-[#0A0E19]/70 px-6 py-3 sm:px-8"
              >
                {leftHidden ? (
                  <button
                    type="button"
                    onClick={() => setExpanded(false)}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#002FA7] px-3.5 py-1.5 text-xs font-medium text-white shadow-sm ring-1 ring-[#3B6EFF]/60 transition-colors hover:bg-[#1644C4]"
                  >
                    <svg
                      viewBox="0 0 20 20"
                      fill="none"
                      aria-hidden="true"
                      className="h-3.5 w-3.5"
                    >
                      <path
                        d="M3.5 5h13M3.5 10h13M3.5 15h13"
                        stroke="currentColor"
                        strokeWidth="1.6"
                        strokeLinecap="round"
                      />
                    </svg>
                    <span>显示项目列表</span>
                    <kbd className="rounded bg-black/30 px-1.5 py-0.5 font-mono text-[9.5px] tracking-wider text-white/80">
                      ESC
                    </kbd>
                  </button>
                ) : (
                  <span className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-white/40">
                    <span className="hidden sm:inline">DETAIL PREVIEW · </span>项目详情
                  </span>
                )}

                {selectedProject && !leftHidden && (
                  <>
                    <button
                      type="button"
                      className="py-1 text-xs text-[#85A9FF] lg:hidden"
                      onClick={() => showInViewport(selectedRowRef.current)}
                    >
                      返回项目列表
                    </button>
                    <span className="hidden font-mono text-[10.5px] text-white/45 lg:inline">
                      点击详情空白处可收起项目列表
                    </span>
                  </>
                )}
                {selectedProject && leftHidden && (
                  <span className="font-mono text-[10.5px] text-white/40">
                    当前已展开全宽：{selectedProject.id}
                  </span>
                )}
              </div>

              {selectedProject ? (
                <div className="p-6 sm:p-8 lg:p-10">
                  {/* Breadcrumb */}
                  <div className="mb-5 flex flex-wrap items-center gap-2 font-mono text-[10.5px] tracking-[0.16em] text-white/30">
                    <Link to="/" className="hover:text-white">
                      首页
                    </Link>
                    <span>/</span>
                    {selectedInstitute && (
                      <>
                        <Link
                          to={`/institute/${selectedInstitute.slug}`}
                          className="hover:text-white"
                        >
                          {selectedInstitute.name}
                        </Link>
                        <span>/</span>
                      </>
                    )}
                    <span className="text-white/75">{selectedProject.id}</span>
                  </div>

                  {/* Badges */}
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="rounded-full bg-[#002FA7] px-3.5 py-1 font-mono text-[10.5px] tracking-wider text-white">
                      {selectedInstitute?.name
                        ? `${selectedInstitute.name} · ${selectedProject.status}`
                        : selectedProject.status}
                    </span>
                    {selectedProject.isPlaceholder && (
                      <span className="rounded-full bg-white/[0.05] px-3 py-1 font-mono text-[10.5px] text-white/45">
                        示例占位课题 · 支持实时编辑
                      </span>
                    )}
                  </div>

                  {/* Titles */}
                  <h3 className="mt-5 text-balance font-serif text-2xl font-bold leading-tight tracking-[-0.025em] text-white sm:text-4xl">
                    {selectedProject.name}
                  </h3>
                  <p className="mt-2 font-serif text-base italic text-white/40 sm:text-lg">
                    {selectedProject.nameEn}
                  </p>

                  {/* 21:9 Cover Image & Monumental Progress Overlay */}
                  <div className="relative mt-8 aspect-[21/9] min-h-36 w-full overflow-hidden rounded-2xl bg-[#06080E] ring-1 ring-white/10">
                    {selectedInstitute?.image && (
                      <img
                        src={selectedInstitute.image}
                        alt={selectedProject.coverLabel}
                        className="h-full w-full object-cover"
                      />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-[#06080E]/90 via-[#06080E]/20 to-transparent" />
                    <div className="absolute bottom-4 left-5 right-5 flex flex-wrap items-end justify-between gap-4 sm:bottom-6 sm:left-7 sm:right-7">
                      <span className="font-mono text-[11px] tracking-[0.14em] text-white/55">
                        {selectedProject.coverLabel}
                      </span>
                      <div className="font-expanded text-3xl font-bold leading-none text-white sm:text-5xl">
                        {selectedProject.progress}
                        <span className="ml-1 font-serif text-xl italic text-[#85A9FF] sm:text-2xl">
                          %
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Abstract & Telemetry Log */}
                  <article className="mt-8 space-y-8">
                    <div>
                      <h4 className="font-mono text-[10px] uppercase tracking-[0.18em] text-white/30">
                        PROJECT ABSTRACT · 课题立项摘要
                      </h4>
                      <p className="mt-3 text-[16.5px] leading-[1.78] text-white/85 sm:text-[18px]">
                        {selectedProject.abstract}
                      </p>
                    </div>

                    <div>
                      <h4 className="font-mono text-[10px] uppercase tracking-[0.18em] text-white/30">
                        PHASE LOG · 阶段推进记录
                      </h4>
                      <div className="mt-4 space-y-2.5">
                        {selectedProject.telemetryLog.map((entry, idx) => (
                          <div
                            key={`${entry}-${idx}`}
                            className="rounded-2xl bg-[#06080E]/80 px-5 py-4 font-mono text-xs leading-relaxed text-white/65 ring-1 ring-white/[0.05]"
                          >
                            {entry}
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Bottom Navigation Links */}
                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.06] pt-6">
                      <div className="flex flex-wrap items-center gap-3">
                        {selectedInstitute && (
                          <Link
                            to={`/institute/${selectedInstitute.slug}`}
                            className="tl-btn tl-btn--sm tl-btn--ghost"
                          >
                            <span>所属：{selectedInstitute.name}</span>
                            <ArrowUpRightIcon className="h-3.5 w-3.5" />
                          </Link>
                        )}

                        {selectedLeader && (
                          <Link
                            to={`/leader/${selectedLeader.slug}`}
                            className="tl-btn tl-btn--sm tl-btn--primary tl-btn--wrap"
                          >
                            <span>负责人介绍：{selectedLeader.name}</span>
                            <ArrowUpRightIcon className="h-3.5 w-3.5" />
                          </Link>
                        )}
                      </div>

                      <Link
                        to={`/project/${selectedProject.id}`}
                        className="tl-btn tl-btn--sm tl-btn--ghost"
                      >
                        <span>独立详情页</span>
                        <ArrowUpRightIcon className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </article>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center px-6 py-8 text-center lg:min-h-[460px] lg:py-16">
                  <p className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-white/35">
                    NO PROJECT SELECTED · 尚未选中项目
                  </p>
                  <h3 className="mt-3 font-serif text-xl font-bold text-white sm:text-2xl">
                    请从列表中选择一个项目
                  </h3>
                  <p className="mt-3 max-w-md text-sm leading-relaxed text-white/50">
                    选择项目后可查看课题摘要、研究进度与阶段记录。
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
