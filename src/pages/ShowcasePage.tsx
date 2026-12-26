import { Link } from 'react-router-dom'
import { PlaceholderShowcaseStage } from '@/components/PlaceholderShowcaseStage'
import { ArrowUpRightIcon } from '@/components/Icons'

export function ShowcasePage() {
  return (
    <div className="showcase-page min-h-screen">
      <div className="tl-wrap">
        <nav aria-label="面包屑" className="mb-5 flex items-center gap-3 text-sm text-white/55">
          <Link to="/" className="hover:text-white">首页</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">课题展位</span>
        </nav>
        <h1 className="text-4xl font-semibold tracking-tight text-white sm:text-5xl">课题展位</h1>
      </div>
      <PlaceholderShowcaseStage standalone />
      <div className="tl-wrap mt-10 flex flex-wrap gap-6">
        <Link to="/projects" className="tl-link">全部科研项目 <ArrowUpRightIcon /></Link>
        <Link to="/cooperation" className="tl-link">合作与联络 <ArrowUpRightIcon /></Link>
      </div>
    </div>
  )
}
