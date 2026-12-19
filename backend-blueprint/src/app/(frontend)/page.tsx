import { institutesSeed } from '@/seed/institutes'
import { personnelSeed } from '@/seed/personnel'
import { searchProjectsArchive } from '@/lib/search'

export default async function PhaseOneStatusPage() {
  const projects = await searchProjectsArchive()

  return (
    <main className="mx-auto max-w-6xl px-6 py-16">
      <header className="mb-12 border-b border-klein/30 pb-8">
        <p className="font-mono text-xs tracking-[0.24em] text-klein-vivid">
          DELTA RESEARCH CENTER // SYSTEM ARCHITECTURE PHASE 01
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-5xl">
          德尔塔研究中心
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-surface-muted">
          Next.js 15 App Router + Payload CMS v3 + PostgreSQL (PGroonga / ILIKE) 基础架构已就绪。
          公开前端零登录入口；后台管理系统已隐藏挂载至受保护路由。
        </p>
      </header>

      <section className="mb-12">
        <h2 className="mb-4 font-mono text-xs uppercase tracking-[0.2em] text-surface-muted">
          01 // SIX CORE INSTITUTES (六大院所种子快照)
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {institutesSeed.map((inst) => {
            const leader = personnelSeed.find((p) => p.instituteSlug === inst.slug)
            return (
              <div key={inst.slug} className="liquid-glass liquid-glass-interactive rounded-2xl p-5">
                <div className="flex items-center justify-between font-mono text-xs text-klein-vivid">
                  <span>{inst.code}</span>
                  <span>/{inst.slug}</span>
                </div>
                <h3 className="mt-2 text-lg font-medium">{inst.name}</h3>
                <p className="font-mono text-[11px] tracking-wider text-surface-muted">
                  {inst.nameEn}
                </p>
                <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-surface-muted">
                  {inst.description}
                </p>
                <div className="mt-4 border-t border-klein/20 pt-3 font-mono text-xs">
                  <span className="text-surface-muted">LEADER: </span>
                  <span className={leader?.isEncrypted ? 'text-amber-400' : 'text-surface-fg'}>
                    {leader?.name}
                  </span>
                </div>
              </div>
            )
          })}
        </div>
      </section>

      <section>
        <h2 className="mb-4 font-mono text-xs uppercase tracking-[0.2em] text-surface-muted">
          02 // SEEDED RESEARCH ARCHIVE ({projects.length} ENTRIES)
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {projects.map((prj) => (
            <div key={prj.projectCode} className="liquid-glass rounded-2xl p-5">
              <div className="flex items-center justify-between font-mono text-xs">
                <span className="text-klein-vivid">{prj.projectCode}</span>
                <span className="rounded-full border border-klein/40 bg-klein/15 px-2.5 py-0.5 text-[11px]">
                  {prj.status} · {prj.progress}%
                </span>
              </div>
              <h3 className="mt-2 text-base font-medium">{prj.name}</h3>
              <p className="mt-1 text-xs text-surface-muted">{prj.instituteName}</p>
              <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-klein/20">
                <div
                  className="h-full rounded-full bg-klein shadow-klein-glow"
                  style={{ width: `${prj.progress}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </section>
    </main>
  )
}
