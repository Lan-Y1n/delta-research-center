import { Link, Navigate, useParams } from 'react-router-dom'
import { useSiteData } from '@/context/SiteDataContext'
import { SplitHeading } from '@/components/FrontierPrimitives'
import { ArrowUpRightIcon } from '@/components/Icons'

export function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>()
  const { contentReady, getProjectById, getInstituteBySlug, getLeaderBySlug } = useSiteData()

  const project = getProjectById(id)
  if (!project) {
    if (!contentReady) {
      return <div className="tl-wrap min-h-screen pt-32" role="status">正在读取课题资料…</div>
    }
    return <Navigate to="/" replace />
  }

  const institute = getInstituteBySlug(project.instituteSlug)
  const leader = getLeaderBySlug(project.leadSlug)

  return (
    <div className="min-h-screen pt-[calc(var(--nav-h)+56px)] pb-24">
      <div className="tl-wrap">
        <div className="mx-auto max-w-3xl">
          <div className="mb-6 flex flex-wrap items-center gap-2 font-mono text-[10.5px] tracking-[0.16em] text-white/30">
            <Link to="/" className="hover:text-white">
              首页
            </Link>
            <span>/</span>
            {institute && (
              <>
                <Link to={`/institute/${institute.slug}`} className="hover:text-white">
                  {institute.name}
                </Link>
                <span>/</span>
              </>
            )}
            <span className="text-white/75">{project.id}</span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <span className="rounded-full bg-[#002FA7] px-3.5 py-1 font-mono text-[10.5px] tracking-wider text-white">
              {institute?.name} · {project.status}
            </span>
            {project.isPlaceholder && (
              <span className="rounded-full bg-white/[0.05] px-3 py-1 font-mono text-[10.5px] text-white/45">
                示例占位课题 · 支持实时编辑
              </span>
            )}
          </div>

          <SplitHeading
            as="h1"
            immediate
            text={project.name}
            className="mt-5 font-serif text-3xl font-bold leading-tight tracking-[-0.025em] text-white sm:text-5xl"
          />

          <p className="mt-2 font-serif text-lg italic text-white/40">{project.nameEn}</p>
        </div>

        {/* 21:9 Full-Bleed Cover with Monumental Progress Overlay */}
        <div className="relative mt-10 aspect-[21/9] overflow-hidden rounded-3xl bg-[#0D111C] shadow-2xl ring-1 ring-white/10">
          {institute?.image && (
            <img
              src={institute.image}
              alt={project.coverLabel}
              className="h-full w-full object-cover"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#06080E]/90 via-[#06080E]/20 to-transparent" />
          <div className="absolute bottom-6 left-7 right-7 flex flex-wrap items-end justify-between gap-4">
            <span className="font-mono text-[11px] tracking-[0.14em] text-white/50">
              {project.coverLabel}
            </span>
            <div className="font-expanded text-4xl font-bold leading-none text-white sm:text-6xl">
              {project.progress}
              <span className="ml-1 font-serif text-2xl italic text-[#85A9FF]">%</span>
            </div>
          </div>
        </div>

        <article className="mx-auto mt-12 max-w-3xl space-y-10">
          <div>
            <h2 className="font-mono text-[10px] uppercase tracking-[0.18em] text-white/30">
              PROJECT ABSTRACT · 课题立项摘要
            </h2>
            <p className="mt-3 text-[18px] leading-[1.76] text-white/85">{project.abstract}</p>
          </div>

          <div>
            <h2 className="font-mono text-[10px] uppercase tracking-[0.18em] text-white/30">
              PHASE LOG · 阶段推进记录
            </h2>
            <div className="mt-4 space-y-2.5">
              {project.telemetryLog.map((entry, idx) => (
                <div
                  key={`${entry}-${idx}`}
                  className="rounded-2xl bg-[#0D111C] px-5 py-4 font-mono text-xs leading-relaxed text-white/60"
                >
                  {entry}
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/[0.06] pt-8">
            {institute && (
              <Link to={`/institute/${institute.slug}`} className="tl-btn tl-btn--ghost">
                <span>所属：{institute.name}</span>
                <ArrowUpRightIcon className="h-3.5 w-3.5" />
              </Link>
            )}

            {leader && (
              <Link to={`/leader/${leader.slug}`} className="tl-btn tl-btn--primary tl-btn--wrap">
                <span>负责人介绍：{leader.name}</span>
                <ArrowUpRightIcon className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>
        </article>
      </div>
    </div>
  )
}
