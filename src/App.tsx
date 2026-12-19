import { useEffect } from 'react'
import {
  BrowserRouter,
  Link,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from 'react-router-dom'
import { SiteDataProvider } from '@/context/SiteDataContext'
import { BootSplash } from '@/components/BootSplash'
import { Navbar } from '@/components/Navbar'
import { Footer } from '@/components/Footer'
import { HomePage } from '@/pages/HomePage'
import { InstitutesPage } from '@/pages/InstitutesPage'
import { InstitutePage } from '@/pages/InstitutePage'
import { LeaderDossierPage } from '@/pages/LeaderDossierPage'
import { ProjectsPage } from '@/pages/ProjectsPage'
import { ProjectDetailPage } from '@/pages/ProjectDetailPage'
import { ShowcasePage } from '@/pages/ShowcasePage'
import { AboutPage } from '@/pages/AboutPage'
import { CooperationPage } from '@/pages/CooperationPage'
import { AdminVaultPage } from '@/pages/AdminVaultPage'

function NotFoundPage() {
  return (
    <div className="mx-auto flex min-h-[75vh] max-w-xl flex-col items-center justify-center px-6 pt-24 text-center">
      <p className="font-mono text-xs tracking-[0.2em] text-white/45">
        404 · SECTOR UNMAPPED
      </p>
      <h1 className="tl-h2 mt-3 text-[#F2F4F8]">未授权或不存在的路径</h1>
      <p className="mt-4 text-sm leading-relaxed text-white/60">
        您访问的坐标未在公开科研索引中登记，或处于隔离保护状态。
      </p>
      <Link to="/" className="tl-btn tl-btn--primary mt-8">
        返回德尔塔研究中心首页
      </Link>
    </div>
  )
}

function AppShell() {
  const location = useLocation()
  const navigate = useNavigate()

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [location.pathname])

  // Secret owner shortcut: Ctrl + Shift + Alt + D opens /delta-vault without any public DOM link
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.shiftKey && e.altKey && e.key.toLowerCase() === 'd') {
        e.preventDefault()
        navigate('/delta-vault')
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [navigate])

  const handleScrollToSection = (sectionId: string) => {
    if (location.pathname !== '/') {
      navigate('/')
      window.setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' })
      }, 90)
      return
    }
    document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <div className="min-h-screen bg-[#080A10] text-[#F2F4F8]">
      <BootSplash />
      <Navbar />

      <main>
        <Routes>
          <Route
            path="/"
            element={<HomePage onScrollToSection={handleScrollToSection} />}
          />
          <Route path="/institutes" element={<InstitutesPage />} />
          <Route path="/institute/:slug" element={<InstitutePage />} />
          <Route path="/leader/:id" element={<LeaderDossierPage />} />
          <Route path="/projects" element={<ProjectsPage />} />
          <Route path="/project/:id" element={<ProjectDetailPage />} />
          <Route path="/showcase" element={<ShowcasePage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/cooperation" element={<CooperationPage />} />
          <Route path="/contact" element={<Navigate to="/cooperation" replace />} />
          <Route path="/delta-vault" element={<AdminVaultPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>

      <Footer />
    </div>
  )
}

export function App() {
  return (
    <SiteDataProvider>
      <BrowserRouter>
        <AppShell />
      </BrowserRouter>
    </SiteDataProvider>
  )
}
