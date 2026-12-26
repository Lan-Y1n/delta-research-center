import { Link, Navigate, useParams } from 'react-router-dom'
import { useSiteData } from '@/context/SiteDataContext'
import { WaveLaneCanvas } from '@/components/WaveLaneCanvas'
import { RevealBlock, SplitHeading } from '@/components/FrontierPrimitives'
import { ArrowUpRightIcon, LockIcon } from '@/components/Icons'

export function LeaderDossierPage() {
  const { id } = useParams<{ id: string }>()
  const {
    data,
    getLeaderBySlug,
    getInstituteBySlug,
    getProjectsByLeaderSlug,
  } = useSiteData()

  const leader = getLeaderBySlug(id)
  if (!leader) {
    return <Navigate to="/" replace />
  }

  const institute = getInstituteBySlug(leader.instituteSlug)
  const ledProjects = getProjectsByLeaderSlug(leader.slug)

  return (
    <div className="min-h-screen pb-24">
      <section className="tl-page-hero">
        <WaveLaneCanvas quiet density={0.35} className="opacity-40" />

        <div className="tl-wrap relative z-10">
          <div className="mb-8 flex flex-wrap items-center justify-between gap-3 font-mono text-[10.5px] tracking-[0.16em] text-white/30">
            <div className="flex items-center gap-2">
              <Link to="/" className="transition-colors hover:text-white">
                首页
              </Link>
              <span>/</span>
              {institute && (
                <>
                  <Link
                    to={`/institute/${institute.slug}`}
                    className="transition-colors hover:text-white"
                  >
                    {institute.name}
                  </Link>
                  <span>/</span>
                </>
              )}
              <span className="text-white/75">负责人个人介绍</span>
            </div>
            <span>
              {leader.personnelCode} · LEVEL-{leader.clearanceLevel}
            </span>
          </div>

          <div className="grid gap-12 lg:grid-cols-12 lg:items-start">
            {/* Portrait Anchor Column */}
            <div className="lg:col-span-4">
              <div className="relative aspect-[4/5] overflow-hidden rounded-3xl bg-[#0D111C] shadow-2xl ring-1 ring-white/10">
                <img
                  src={leader.portrait}
                  alt={leader.name}
                  className="h-full w-full object-cover"
                />
                {leader.isEncrypted && (
                  <div className="absolute bottom-3 left-3 right-3 flex items-center justify-center gap-1.5 rounded-xl bg-[#06080E]/85 py-2 font-mono text-[10.5px] text-[#85A9FF] backdrop-blur-md">
                    <LockIcon className="h-3.5 w-3.5" />
                    <span>身份脱敏保护 · 后台可解锁替换</span>
                  </div>
                )}
              </div>

              <div className="mt-4 rounded-2xl bg-[#0D111C] p-5 text-xs">
                <div className="flex items-center justify-between py-1.5">
                  <span className="font-mono text-[10px] tracking-wider text-white/30">
                    SERIAL
                  </span>
                  <span className="font-mono text-white/75">{leader.personnelCode}</span>
                </div>
                <div className="mt-1 flex items-center justify-between border-t border-white/[0.05] pt-2.5">
                  <span className="font-mono text-[10px] tracking-wider text-white/30">
                    DIVISION
                  </span>
                  {institute ? (
                    <Link
                      to={`/institute/${institute.slug}`}
                      className="font-medium text-[#85A9FF] hover:text-white"
                    >
                      {institute.name} →
                    </Link>
                  ) : (
                    <span>—</span>
                  )}
                </div>
                <div className="mt-1 flex items-center justify-between border-t border-white/[0.05] pt-2.5">
                  <span className="font-mono text-[10px] tracking-wider text-white/30">
                    CLEARANCE
                  </span>
                  <span className="font-expanded text-[11px] font-bold text-white">
                    {leader.clearanceLevel}
                  </span>
                </div>
              </div>
            </div>

            {/* Editorial Biography Column */}
            <div className="lg:col-span-8">
              <div className="tl-eyebrow">
                <span className="h-1.5 w-1.5 rounded-full bg-[#3B6EFF]" />
                <span>CHIEF DIRECTOR DOSSIER · 0{leader.order}</span>
              </div>

              <SplitHeading
                as="h1"
                immediate
                text={leader.name}
                className="mt-4 font-serif text-[clamp(44px,5.6vw,82px)] font-bold leading-[1.18] tracking-[-0.03em] text-white [overflow-wrap:anywhere]"
              />

              <p className="tl-serif-sub mt-2">{leader.nameEn}</p>
              <p className="mt-2 text-base text-white/50">{leader.title}</p>

              {/* Focal Dossier Lead */}
              <p className="mt-8 border-l-2 border-[#3B6EFF] pl-6 text-[17.5px] leading-[1.75] text-white/85">
                {leader.dossier}
              </p>

              {/* Research Focus Tags */}
              <div className="mt-8 flex flex-wrap gap-2">
                {leader.researchFocus.map((topic) => (
                  <span
                    key={topic}
                    className="rounded-full bg-[#0D111C] px-4 py-2 text-xs text-white/70 ring-1 ring-white/[0.06]"
                  >
                    {topic}
                  </span>
                ))}
              </div>

              {/* Supporting Academic & Milestone Cards */}
              <div className="mt-10 grid gap-5 sm:grid-cols-2">
                <div className="rounded-3xl bg-[#0D111C] p-6 sm:p-7">
                  <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-white/30">
                    学术与履历背景
                  </div>
                  <ul className="mt-4 space-y-3 text-sm leading-relaxed text-white/65">
                    {leader.academicBackground.map((bg, i) => (
                      <li key={`${bg}-${i}`} className="flex items-start gap-2.5">
                        <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[#3B6EFF]" />
                        <span>{bg}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-3xl bg-[#0D111C] p-6 sm:p-7">
                  <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-white/30">
                    代表性成果与里程碑
                  </div>
                  <ul className="mt-4 space-y-3 text-sm leading-relaxed text-white/65">
                    {leader.achievements.map((ach, i) => (
                      <li key={`${ach}-${i}`} className="flex items-start gap-2.5">
                        <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[#3B6EFF]" />
                        <span>{ach}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Receded Security Audit Footnote */}
              <div className="mt-5 rounded-3xl bg-[#0D111C]/70 p-5">
                <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-white/30">
                  安全与审计记录
                </div>
                <div className="mt-3 grid gap-2 font-mono text-[11.5px] text-white/45 sm:grid-cols-2">
                  {leader.securityNotes.map((note, i) => (
                    <div key={`${note}-${i}`} className="rounded-xl bg-[#06080E]/60 px-4 py-2.5">
                      {note}
                    </div>
                  ))}
                </div>
              </div>

              {institute && (
                <div className="mt-9">
                  <Link to={`/institute/${institute.slug}`} className="tl-btn tl-btn--primary">
                    <span>返回{institute.name}主页</span>
                    <ArrowUpRightIcon className="h-4 w-4" />
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      <div className="tl-wrap pt-16 sm:pt-20">
        {ledProjects.length > 0 && (
          <section className="mb-20">
            <h2 className="font-serif text-2xl font-bold text-white">
              督导在研课题 ({ledProjects.length})
            </h2>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              {ledProjects.map((project, idx) => (
                <RevealBlock key={project.id} index={idx}>
                  <Link
                    to={`/project/${project.id}`}
                    className="flex items-center justify-between rounded-2xl bg-[#0D111C] p-6 transition-colors hover:bg-[#141A2B]"
                  >
                    <div>
                      <div className="font-mono text-[10.5px] text-white/35">
                        {project.id} · {project.status}
                      </div>
                      <div className="mt-1.5 font-serif text-lg font-bold text-white">
                        {project.name}
                      </div>
                    </div>
                    <ArrowUpRightIcon className="h-4 w-4 shrink-0 text-[#85A9FF]" />
                  </Link>
                </RevealBlock>
              ))}
            </div>
          </section>
        )}

        {/* Spotlight 6-Director Switcher (Non-current portraits dimmed until hover) */}
        <section aria-label="六大领域负责人档案索引" className="border-t border-white/[0.06] pt-14">
          <div className="mb-8">
            <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-white/30">
              ALL DIRECTORS · 六位负责人独立档案
            </div>
            <h2 className="mt-2 font-serif text-2xl font-bold text-white">
              切换查阅其他领域负责人
            </h2>
          </div>

          <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-6">
            {data.personnel.map((person) => {
              const isCurrent = person.slug === leader.slug
              const pInst = getInstituteBySlug(person.instituteSlug)
              return (
                <Link key={person.id} to={`/leader/${person.slug}`} className="group block">
                  <div
                    className={`aspect-[4/5] overflow-hidden rounded-2xl bg-[#0D111C] transition-all duration-300 ${
                      isCurrent
                        ? 'ring-2 ring-[#3B6EFF] shadow-klein-glow'
                        : 'opacity-45 brightness-75 group-hover:opacity-100 group-hover:brightness-100'
                    }`}
                  >
                    <img
                      src={person.portrait}
                      alt={person.name}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>
                  <div className="mt-3">
                    <div
                      className={`font-serif text-base font-bold [overflow-wrap:anywhere] ${
                        isCurrent ? 'text-white' : 'text-white/55 group-hover:text-white'
                      }`}
                    >
                      {person.name}
                    </div>
                    <div className="truncate font-mono text-[11px] text-white/30">
                      {pInst?.name}
                    </div>
                  </div>
                </Link>
              )
            })}
          </div>
        </section>
      </div>
    </div>
  )
}
