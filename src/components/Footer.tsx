import { Link } from 'react-router-dom'
import { useSiteData } from '@/context/SiteDataContext'
import { DeltaLogo } from './Icons'

export function Footer() {
  const { data, replayBoot } = useSiteData()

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
                  className="font-mono text-xs text-white/40 transition-colors hover:text-white"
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
          className="pointer-events-none mt-10 select-none overflow-hidden text-center font-expanded text-[clamp(44px,11.5vw,168px)] font-extrabold leading-[0.84] tracking-[-0.04em] text-white/[0.032]"
        >
          DELTA INSTITUTE
        </div>
      </div>
    </footer>
  )
}
