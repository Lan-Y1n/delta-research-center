import { useEffect, useRef, useState, type MouseEvent as ReactMouseEvent } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useSiteData } from '@/context/SiteDataContext'
import { DeltaLogo } from './Icons'

/**
 * 严格复用 Site 2 (Threatlane) `.nav` 三栏极简顶栏结构：
 * 左：品牌标识 · 中：胶囊导航组 · 右：纯正克莱因蓝主行动按钮
 * 安全准则：公开 DOM 零管理后台入口（隐蔽后台通过 /delta-vault 或 Ctrl+Shift+Alt+D 访问）。
 */
export function Navbar() {
  const { data } = useSiteData()
  const location = useLocation()
  const [scrolled, setScrolled] = useState(false)
  const [domainMenuOpen, setDomainMenuOpen] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)
  const headerRef = useRef<HTMLElement>(null)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16)
    window.addEventListener('scroll', onScroll, { passive: true })
    onScroll()
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    setDomainMenuOpen(false)
    setMobileOpen(false)
  }, [location.pathname, location.hash])

  useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node
      if (dropdownRef.current && !dropdownRef.current.contains(target)) {
        setDomainMenuOpen(false)
      }
      if (headerRef.current && !headerRef.current.contains(target)) {
        setMobileOpen(false)
      }
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setDomainMenuOpen(false)
        setMobileOpen(false)
      }
    }
    document.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [])

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 921px)')
    const onChange = (ev: MediaQueryListEvent) => {
      if (ev.matches) setMobileOpen(false)
      else setDomainMenuOpen(false)
    }
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  const normalizedPath =
    location.pathname.length > 1
      ? location.pathname.replace(/\/+$/, '')
      : location.pathname

  const isHomeActive = normalizedPath === '/'
  const isDomainActive =
    normalizedPath === '/institutes' ||
    normalizedPath.startsWith('/institute/') ||
    normalizedPath.startsWith('/leader/')
  const isProjectsActive =
    normalizedPath === '/projects' || normalizedPath.startsWith('/project/')
  const isShowcaseActive = normalizedPath === '/showcase'
  const isAboutActive = normalizedPath === '/about'
  const isCooperationActive = normalizedPath === '/cooperation'

  const handleNavClick = (
    e: ReactMouseEvent<HTMLAnchorElement>,
    targetPath: string
  ) => {
    setDomainMenuOpen(false)
    setMobileOpen(false)

    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return
    }

    const normalizedTarget =
      targetPath.length > 1 ? targetPath.replace(/\/+$/, '') : targetPath

    if (normalizedPath === normalizedTarget && !location.search && !location.hash) {
      e.preventDefault()
      const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' })
    }
  }

  return (
    <header
      ref={headerRef}
      className={`tl-nav ${scrolled || mobileOpen ? 'is-scrolled' : ''}`}
      onBlur={(e) => {
        if (e.relatedTarget instanceof Node && !e.currentTarget.contains(e.relatedTarget)) {
          setMobileOpen(false)
        }
      }}
    >
      <div className="tl-wrap tl-wrap--wide tl-nav__inner">
        {/* Left Brand */}
        <Link to="/" onClick={(e) => handleNavClick(e, '/')} className="tl-nav__brand">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#002FA7] text-white">
            <DeltaLogo className="h-4 w-4" />
          </span>
          <span className="tracking-tight text-[#F2F4F8]">{data.meta.brandZh}</span>
        </Link>

        {/* Center Capsule Links (Site 2 .nav__links) */}
        <nav aria-label="主导航" className="tl-nav__links">
          <Link
            to="/"
            aria-current={isHomeActive ? 'page' : undefined}
            onClick={(e) => handleNavClick(e, '/')}
            className={`tl-nav__pill ${isHomeActive ? 'is-active' : ''}`}
          >
            首页
          </Link>

          <div
            ref={dropdownRef}
            className="relative"
            onMouseEnter={() => setDomainMenuOpen(true)}
            onMouseLeave={() => setDomainMenuOpen(false)}
            onFocus={() => setDomainMenuOpen(true)}
            onBlur={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                setDomainMenuOpen(false)
              }
            }}
          >
            <Link
              to="/institutes"
              aria-expanded={domainMenuOpen}
              aria-current={normalizedPath === '/institutes' ? 'page' : undefined}
              onClick={(e) => handleNavClick(e, '/institutes')}
              className={`tl-nav__pill inline-flex items-center gap-1.5 ${
                isDomainActive || domainMenuOpen ? 'is-active' : ''
              }`}
            >
              <span>六大院所</span>
              <span
                aria-hidden="true"
                className={`text-[10px] opacity-60 transition-transform duration-200 ${
                  domainMenuOpen ? 'rotate-180' : ''
                }`}
              >
                ▾
              </span>
            </Link>

            {domainMenuOpen && (
              <div className="absolute left-1/2 top-full w-72 -translate-x-1/2 pt-2.5">
                <div
                  style={{ transformOrigin: 'top center' }}
                  className="rounded-2xl border border-white/[0.08] bg-[#101420]/95 p-2 shadow-2xl backdrop-blur-xl"
                >
                  {data.institutes.map((inst, idx) => {
                    const instPath = `/institute/${inst.slug}`
                    const isInstActive = normalizedPath === instPath
                    return (
                      <Link
                        key={inst.id}
                        to={instPath}
                        aria-current={isInstActive ? 'page' : undefined}
                        onClick={(e) => handleNavClick(e, instPath)}
                        className={`flex items-center justify-between rounded-xl px-3.5 py-2.5 text-[13.5px] transition-colors ${
                          isInstActive
                            ? 'bg-white/[0.08] text-white'
                            : 'text-white/75 hover:bg-white/[0.06] hover:text-white'
                        }`}
                      >
                        <span className="inline-flex items-center gap-3">
                          <span className="font-mono text-[11px] text-white/40">0{idx + 1}</span>
                          <span className="font-medium text-[#F2F4F8]">{inst.name}</span>
                        </span>
                        <span className="text-xs text-white/35">→</span>
                      </Link>
                    )
                  })}
                </div>
              </div>
            )}
          </div>

          <Link
            to="/projects"
            aria-current={isProjectsActive ? 'page' : undefined}
            onClick={(e) => handleNavClick(e, '/projects')}
            className={`tl-nav__pill ${isProjectsActive ? 'is-active' : ''}`}
          >
            科研项目
          </Link>

          <Link
            to="/showcase"
            aria-current={isShowcaseActive ? 'page' : undefined}
            onClick={(e) => handleNavClick(e, '/showcase')}
            className={`tl-nav__pill ${isShowcaseActive ? 'is-active' : ''}`}
          >
            课题展位
          </Link>

          <Link
            to="/about"
            aria-current={isAboutActive ? 'page' : undefined}
            onClick={(e) => handleNavClick(e, '/about')}
            className={`tl-nav__pill ${isAboutActive ? 'is-active' : ''}`}
          >
            中心介绍
          </Link>
        </nav>

        {/* Right Primary CTA + Mobile Menu Button */}
        <div className="tl-nav__end">
          <Link
            to="/cooperation"
            aria-current={isCooperationActive ? 'page' : undefined}
            onClick={(e) => handleNavClick(e, '/cooperation')}
            className="tl-btn tl-btn--sm tl-btn--primary"
          >
            合作与联络
          </Link>

          <button
            type="button"
            aria-label={mobileOpen ? '关闭菜单' : '打开菜单'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((o) => !o)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/[0.05] text-xs text-white min-[921px]:hidden"
          >
            {mobileOpen ? '✕' : '☰'}
          </button>
        </div>
      </div>

      {/* Minimal Mobile Menu */}
      {mobileOpen && (
        <nav
          aria-label="移动端主导航"
          className="tl-nav__mobile overflow-y-auto overscroll-contain border-t border-white/[0.08] bg-[#080A10]/[0.96] px-6 py-6 backdrop-blur-xl min-[921px]:hidden"
        >
          <div className="flex flex-col gap-1">
            <Link
              to="/"
              aria-current={isHomeActive ? 'page' : undefined}
              onClick={(e) => handleNavClick(e, '/')}
              className={`rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                isHomeActive
                  ? 'bg-white/[0.08] text-white'
                  : 'text-[#F2F4F8] hover:bg-white/[0.06]'
              }`}
            >
              首页
            </Link>
            <Link
              to="/institutes"
              aria-current={normalizedPath === '/institutes' ? 'page' : undefined}
              onClick={(e) => handleNavClick(e, '/institutes')}
              className={`rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                isDomainActive
                  ? 'bg-white/[0.08] text-white'
                  : 'text-[#F2F4F8] hover:bg-white/[0.06]'
              }`}
            >
              六大院所
            </Link>
            <Link
              to="/projects"
              aria-current={isProjectsActive ? 'page' : undefined}
              onClick={(e) => handleNavClick(e, '/projects')}
              className={`rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                isProjectsActive
                  ? 'bg-white/[0.08] text-white'
                  : 'text-[#F2F4F8] hover:bg-white/[0.06]'
              }`}
            >
              科研项目
            </Link>
            <Link
              to="/showcase"
              aria-current={isShowcaseActive ? 'page' : undefined}
              onClick={(e) => handleNavClick(e, '/showcase')}
              className={`rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                isShowcaseActive
                  ? 'bg-white/[0.08] text-white'
                  : 'text-[#F2F4F8] hover:bg-white/[0.06]'
              }`}
            >
              模块化课题展位
            </Link>
            <Link
              to="/about"
              aria-current={isAboutActive ? 'page' : undefined}
              onClick={(e) => handleNavClick(e, '/about')}
              className={`rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                isAboutActive
                  ? 'bg-white/[0.08] text-white'
                  : 'text-[#F2F4F8] hover:bg-white/[0.06]'
              }`}
            >
              中心介绍
            </Link>
            <Link
              to="/cooperation"
              aria-current={isCooperationActive ? 'page' : undefined}
              onClick={(e) => handleNavClick(e, '/cooperation')}
              className={`rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                isCooperationActive
                  ? 'bg-white/[0.08] text-white'
                  : 'text-[#F2F4F8] hover:bg-white/[0.06]'
              }`}
            >
              合作与联络
            </Link>
          </div>

          <div className="mt-4 border-t border-white/[0.08] pt-4">
            <div className="mb-2.5 px-3 font-mono text-[11px] tracking-[0.14em] text-white/40">
              06 DIVISIONS
            </div>
            <div className="grid grid-cols-2 gap-2">
              {data.institutes.map((inst, idx) => {
                const instPath = `/institute/${inst.slug}`
                const isInstActive = normalizedPath === instPath
                return (
                  <Link
                    key={inst.id}
                    to={instPath}
                    aria-current={isInstActive ? 'page' : undefined}
                    onClick={(e) => handleNavClick(e, instPath)}
                    className={`rounded-xl px-3.5 py-2.5 text-xs ${
                      isInstActive
                        ? 'bg-white/[0.12] font-medium text-white'
                        : 'bg-white/[0.04] text-white/85 hover:bg-white/[0.08]'
                    }`}
                  >
                    <span className="mr-2 font-mono text-[10px] text-white/40">0{idx + 1}</span>
                    {inst.name}
                  </Link>
                )
              })}
            </div>
          </div>
        </nav>
      )}
    </header>
  )
}
