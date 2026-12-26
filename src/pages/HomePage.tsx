import { Link, useNavigate } from 'react-router-dom'
import { useSiteData } from '@/context/SiteDataContext'
import { HeroSection } from '@/components/HeroSection'
import { ArrowUpRightIcon, InstituteGlyph } from '@/components/Icons'
import { ProjectsCardSection } from '@/components/ProjectsCardSection'
import { PlaceholderShowcaseStage } from '@/components/PlaceholderShowcaseStage'

export function HomePage({
  onScrollToSection,
}: {
  onScrollToSection: (id: string) => void
}) {
  const { data } = useSiteData()
  const navigate = useNavigate()

  return (
    <div className="home">
      <HeroSection
        onSelectInstitute={(slug) => navigate(`/institute/${slug}`)}
        onScrollToSection={onScrollToSection}
      />
      <ProjectsCardSection />

      {/* 保留原来的深链接，首屏按钮直接定位到院所标题。 */}
      <section id="screen-center-intro" className="tl-wrap home-section" aria-labelledby="institute-overview">
        <div className="home-heading">
          <h2 id="institute-overview" tabIndex={-1}>六大院所概览</h2>
          <Link to="/institutes" className="tl-link">
            院所与负责人 <ArrowUpRightIcon />
          </Link>
        </div>
        <ul className="institute-index">
          {data.institutes.map((inst) => (
            <li key={inst.id}>
              <Link to={`/institute/${inst.slug}`}>
                <InstituteGlyph icon={inst.icon} className="institute-index__icon" />
                <span className="institute-index__name">{inst.name}</span>
                <span className="institute-index__topic">{inst.tagline || inst.description}</span>
                <ArrowUpRightIcon className="institute-index__arrow" />
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <PlaceholderShowcaseStage />
    </div>
  )
}
