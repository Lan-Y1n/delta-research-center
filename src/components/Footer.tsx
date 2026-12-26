import { Link, useLocation } from 'react-router-dom'
import { useSiteData } from '@/context/SiteDataContext'
import { ArrowUpRightIcon, DeltaLogo } from './Icons'

export function Footer() {
  const { data, replayBoot } = useSiteData()
  const { pathname } = useLocation()

  if (pathname === '/') {
    return (
      <footer className="home-footer">
        <div className="tl-wrap">
          <section aria-label="合作联络引导" className="home-heading">
            <div>
              <h2>合作与联络</h2>
              <a className="tl-link mt-3" href={`mailto:${data.contact.primaryEmail}`}>
                {data.contact.primaryEmail}
              </a>
            </div>
            <Link to="/cooperation" className="tl-btn tl-btn--primary">
              联系我们 <ArrowUpRightIcon />
            </Link>
          </section>
          <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4 border-t border-white/10 py-7 text-sm text-[#9faac1]">
            <span className="inline-flex items-center gap-2.5">
              <DeltaLogo className="h-5 w-5" /> © 2026 {data.meta.brandZh}
            </span>
            <div className="flex gap-6">
              <Link to="/about" className="hover:text-white">中心介绍与科研宪章</Link>
              <button type="button" onClick={replayBoot} className="hover:text-white">重播开屏</button>
            </div>
          </div>
        </div>
      </footer>
    )
  }

  return (
    <footer className="relative overflow-hidden border-t border-white/[0.06] bg-[#06080E] pt-20 pb-8 text-white">
      <div className="tl-wrap">
        <div className="grid gap-12 pb-16 md:grid-cols-12">
          <div className="md:col-span-5">
            <Link to="/" className="inline-flex items-center gap-3">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[#002FA7] text-white">
                <DeltaLogo className="h-4 w-4" />
              </span>
              <div>
                <span className="block font-display text-lg font-semibold tracking-tight text-white">
                  {data.meta.brandZh}
                </span>
                <span className="block font-serif text-xs italic text-white/40">
                  {data.meta.brandEn}
                </span>
              </div>
            </Link>

            <p className="mt-4 max-w-sm text-[13.5px] leading-relaxed text-white/40">
              {data.meta.heroLead}
            </p>

            <button
              type="button"
              onClick={replayBoot}
              className="tl-btn tl-btn--sm tl-btn--ghost mt-6"
            >
              <span>↻ 重播系统登录载入</span>
            </button>
          </div>

          <div className="md:col-span-4">
            <h4 className="font-mono text-[10px] uppercase tracking-[0.18em] text-white/30">
              六大主要领域
            </h4>
            <ul className="mt-4 grid grid-cols-2 gap-y-2.5 gap-x-4 text-[13.5px] text-white/50">
              {data.institutes.map((inst) => (
                <li key={inst.id}>
                  <Link
                    to={`/institute/${inst.slug}`}
                    className="transition-colors hover:text-white"
                  >
                    {inst.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="md:col-span-3">
            <h4 className="font-mono text-[10px] uppercase tracking-[0.18em] text-white/30">
              联络与索引
            </h4>
            <ul className="mt-4 space-y-2.5 text-[13.5px] text-white/50">
              <li>
                <Link to="/" className="transition-colors hover:text-white">
                  首页 · 负责人轮播
                </Link>
              </li>
              <li>
                <Link to="/cooperation" className="transition-colors hover:text-white">
                  合作与个人联系
                </Link>
              </li>
              <li>
                <a
                  href={`mailto:${data.contact.primaryEmail}`}
                  className="font-mono text-xs text-white/40 transition-colors [overflow-wrap:anywhere] hover:text-white"
                >
                  {data.contact.primaryEmail}
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/[0.06] pt-6 font-mono text-[11px] text-white/30">
          <div className="inline-flex items-center gap-2.5">
            <span className="live-dot" />
            <span>ALL SIX DIVISIONS ONLINE · #002FA7</span>
          </div>
          <div>© 2026 {data.meta.brandEn}</div>
        </div>

        {/* Monumental ArchivoExpanded Architectural Wordmark */}
        <div
          aria-hidden="true"
          className="pointer-events-none mt-10 select-none text-center font-expanded text-[clamp(36px,11.5vw,168px)] font-extrabold leading-[1.08] tracking-[-0.04em] text-white/[0.032]"
        >
          DELTA INSTITUTE
        </div>
      </div>
    </footer>
  )
}
