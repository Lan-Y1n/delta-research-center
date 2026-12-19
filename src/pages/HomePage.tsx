import { useNavigate } from 'react-router-dom'
import { useSiteData } from '@/context/SiteDataContext'
import { HeroSection } from '@/components/HeroSection'
import { TelemetryRibbon } from '@/components/FrontierPrimitives'
import { ProjectsCardSection } from '@/components/ProjectsCardSection'
import { PlaceholderShowcaseStage } from '@/components/PlaceholderShowcaseStage'
import { CenterIntroSections } from '@/components/CenterIntroSections'

export function HomePage({
  onScrollToSection,
}: {
  onScrollToSection: (id: string) => void
}) {
  const { data } = useSiteData()
  const navigate = useNavigate()

  return (
    <div>
      {/* 第一屏：16:9 横向首屏 + 右侧六位负责人照片轮播（点击照片直达对应研究院所） */}
      <HeroSection
        onSelectInstitute={(slug) => navigate(`/institute/${slug}`)}
        onScrollToSection={onScrollToSection}
      />

      {/* 克莱因蓝无缝滚动遥测缎带 */}
      <TelemetryRibbon items={data.meta.ribbonItems} />

      {/* 第二屏：科研项目卡片式布局 */}
      <ProjectsCardSection />

      {/* 第三屏：模块化科研项目占位符展台（易于修改） */}
      <PlaceholderShowcaseStage />

      {/* 第三屏及后续：研究中心全方位介绍 + 底部合作引导 */}
      <CenterIntroSections />
    </div>
  )
}
