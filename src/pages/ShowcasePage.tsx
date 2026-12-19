import { Link } from 'react-router-dom'
import { useSiteData } from '@/context/SiteDataContext'
import { WaveLaneCanvas } from '@/components/WaveLaneCanvas'
import { PlaceholderShowcaseStage } from '@/components/PlaceholderShowcaseStage'
import { RevealBlock, SplitHeading } from '@/components/FrontierPrimitives'
import { ArrowUpRightIcon } from '@/components/Icons'

export function ShowcasePage() {
  const { data, getInstituteBySlug } = useSiteData()
  const slots = data.showcasePlaceholders

  return (
    <div className="min-h-screen pb-24">
      <section className="tl-page-hero">
        <WaveLaneCanvas quiet density={0.4} className="opacity-45" />

        <div className="tl-wrap relative z-10">
          <div className="mb-8 flex flex-wrap items-center justify-between gap-3 font-mono text-[10.5px] tracking-[0.16em] text-white/30">
            <div className="flex items-center gap-2">
              <Link to="/" className="transition-colors hover:text-white">
                首页
              </Link>
              <span>/</span>
              <span className="text-white/75">课题展位</span>
            </div>
            <span>MODULAR SHOWCASE · 0{slots.length} ACTIVE SLOTS</span>
          </div>

          <div className="tl-eyebrow">
            <span className="live-dot" />
            <span>EDITABLE EXPERIMENTAL STAGE · 模块化展台</span>
          </div>

          <SplitHeading
            as="h1"
            immediate
            text="模块化科研课题展位"
            className="tl-h1 mt-4 text-white"
          />

          <p className="tl-serif-sub mt-2">Interactive Four-Stage Research Pipeline</p>

          <p className="tl-lede mt-5">
            为个人重点科研作品、核心论文与跨院联合实验预留的四阶段动态展位，可按占位数据结构随时替换为正式发布内容。
          </p>

          <div className="mt-10 grid grid-cols-3 gap-4 border-t border-white/[0.06] pt-8 sm:max-w-xl">
            <div>
              <div className="font-expanded text-3xl font-bold tracking-tight text-white">
                0{slots.length}
              </div>
              <div className="mt-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-white/35">
                预留重点展位
              </div>
            </div>
            <div>
              <div className="font-expanded text-3xl font-bold tracking-tight text-white">
                04
              </div>
              <div className="mt-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-white/35">
                阶段推演管线
              </div>
            </div>
            <div>
              <div className="font-expanded text-3xl font-bold tracking-tight text-white">
                0{data.projects.length}
              </div>
              <div className="mt-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-white/35">
                拓展槽位索引
              </div>
            </div>
          </div>
        </div>
      </section>

      <PlaceholderShowcaseStage standalone />

      {/* Visual Placeholder & Topology Specification */}
      <section aria-label="预留展位画幅与结构说明" className="tl-wrap pt-20">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-white/[0.06] pb-5">
          <div>
            <div className="tl-eyebrow">
              <span className="h-1.5 w-1.5 rounded-full bg-[#3B6EFF]" />
              <span>SLOT BLUEPRINTS · 占位结构说明</span>
            </div>
            <h2 className="mt-2 font-serif text-2xl font-bold text-white sm:text-3xl">
              预留展位画幅与拓扑规格（占位内容）
            </h2>
          </div>
          <span className="rounded-full bg-white/[0.06] px-3 py-1 font-mono text-[10px] tracking-[0.14em] text-white/55">
            PLACEHOLDER · 可直接替换内容
          </span>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          {slots.map((slot, idx) => {
            const inst = getInstituteBySlug(slot.instituteSlug)
            return (
              <RevealBlock key={slot.id} index={idx % 2}>
                <article className="flex h-full flex-col justify-between rounded-3xl bg-[#0D111C] p-6 ring-1 ring-white/[0.07] sm:p-8">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-[10.5px] tracking-[0.16em] text-[#85A9FF]">
                        {slot.slotCode}
                      </span>
                      <span className="rounded-full bg-[#002FA7]/45 px-3 py-1 font-mono text-[10px] text-[#B8CEFF]">
                        占位可改
                      </span>
                    </div>

                    <p className="mt-2 font-mono text-[10.5px] text-white/35">{slot.badge}</p>

                    {/* Framed 16:10 Visual Placeholder Slot */}
                    <div className="mt-5 flex aspect-[16/10] flex-col items-center justify-center rounded-2xl border border-dashed border-[#3B6EFF]/45 bg-[#06080E]/80 p-6 text-center">
                      <span className="rounded-full bg-[#002FA7]/35 px-3 py-1 font-mono text-[10px] tracking-[0.14em] text-[#85A9FF]">
                        占位画幅 · 可替换主视觉
                      </span>
                      <p className="mt-3 max-w-sm font-mono text-xs leading-relaxed text-white/60">
                        {slot.visualPlaceholderLabel}
                      </p>
                    </div>

                    <h3 className="mt-6 font-serif text-2xl font-bold text-white">{slot.title}</h3>
                    <p className="mt-1 font-serif text-xs italic text-white/40">{slot.titleEn}</p>
                    <p className="mt-3 text-sm leading-relaxed text-white/60">{slot.summary}</p>
                  </div>

                  <div className="mt-6 space-y-4 border-t border-white/[0.06] pt-5">
                    <div className="rounded-2xl bg-[#06080E]/70 px-4 py-3 font-mono text-[11px] text-white/60">
                      <span className="text-white/35">TOPOLOGY · </span>
                      <span>
                        {slot.sourceNode} → {slot.chamberNode} → {slot.vaultNode}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-3">
                      {inst ? (
                        <Link
                          to={`/institute/${inst.slug}`}
                          className="tl-link"
                        >
                          <span>归属：{inst.name}</span>
                          <ArrowUpRightIcon className="h-3.5 w-3.5" />
                        </Link>
                      ) : (
                        <span />
                      )}
                      <span className="font-mono text-[10.5px] text-white/35">
                        {slot.steps.length} STAGES READY
                      </span>
                    </div>
                  </div>
                </article>
              </RevealBlock>
            )
          })}
        </div>

        {/* Bottom Cross-Navigation */}
        <section
          aria-label="跨板块索引"
          className="mt-16 flex flex-wrap items-center justify-between gap-6 rounded-3xl bg-[#0D111C] p-7 ring-1 ring-white/[0.07] sm:p-9"
        >
          <div>
            <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-white/35">
              CONTINUE EXPLORATION · 关联页面
            </div>
            <h2 className="mt-2 font-serif text-2xl font-bold text-white">
              返回全矩阵科研项目或联系网站所有者
            </h2>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link to="/projects" className="tl-btn tl-btn--primary">
              <span>前往科研项目</span>
              <ArrowUpRightIcon className="h-4 w-4" />
            </Link>
            <Link to="/cooperation" className="tl-btn tl-btn--ghost">
              <span>合作与联络</span>
            </Link>
          </div>
        </section>
      </section>
    </div>
  )
}
