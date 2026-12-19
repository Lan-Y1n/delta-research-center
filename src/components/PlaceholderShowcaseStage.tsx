import { useEffect, useState, type CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { useSiteData } from '@/context/SiteDataContext'
import { RevealBlock, SplitHeading } from './FrontierPrimitives'
import { ArrowUpRightIcon } from './Icons'

/**
 * 首页第三屏：模块化科研项目占位展台（强视觉重心版）
 * - 视觉重心：右侧中央实心克莱因蓝核心节点 + 超大号 ArchivoExpanded 阶段核心指标读数 (`clamp(48px,5.6vw,78px)`)
 * - 非重心退让：未选中的左侧阶段标签压低至 36% 不透明度并隐藏次要描述，底部横向槽位轨退为低对比归档索引
 */
export function PlaceholderShowcaseStage({
  standalone = false,
}: {
  standalone?: boolean
} = {}) {
  const { data, getInstituteBySlug } = useSiteData()
  const slots = data.showcasePlaceholders
  const [slotIndex, setSlotIndex] = useState(0)
  const [stepIndex, setStepIndex] = useState(0)
  const [paused, setPaused] = useState(false)

  const currentSlot = slots[slotIndex] ?? slots[0]
  const currentStep = currentSlot?.steps[stepIndex] ?? currentSlot?.steps[0]
  const slotInstitute = currentSlot ? getInstituteBySlug(currentSlot.instituteSlug) : undefined

  useEffect(() => {
    setStepIndex(0)
  }, [slotIndex])

  useEffect(() => {
    if (!currentSlot || paused) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const id = window.setInterval(() => {
      setStepIndex((s) => (s + 1) % 4)
    }, 3800)
    return () => window.clearInterval(id)
  }, [currentSlot, paused])

  if (!currentSlot || !currentStep) return null

  return (
    <section
      id={standalone ? undefined : 'screen-placeholder-showcase'}
      aria-label={standalone ? '模块化科研项目四阶段推演展台' : '第三屏：模块化科研项目占位展示'}
      className={standalone ? 'bg-[#0D111C] py-14 sm:py-20' : 'tl-section tl-section--moss'}
    >
      <div className="tl-wrap">
        {/* Dual-Font Header */}
        {!standalone && (
          <div className="tl-head">
            <div>
              <div className="tl-eyebrow mb-4">
                <span className="h-1.5 w-1.5 rounded-full bg-[#3B6EFF]" />
                <span>MODULAR SHOWCASE · 03</span>
              </div>
              <SplitHeading text="重点课题展位" className="tl-h2 text-white" />
              <p className="tl-serif-sub mt-2">Editable Experimental Stage</p>
            </div>
            <p className="tl-lede">
              专为后续个人代表作、核心论文或开源工程预留的模块化展台，可随时通过数据源或加密后台一键替换。
            </p>
          </div>
        )}

        {/* Slot Switcher */}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap gap-2">
            {slots.map((slot, idx) => (
              <button
                key={slot.id}
                type="button"
                onClick={() => setSlotIndex(idx)}
                className={`tl-filter ${idx === slotIndex ? 'is-active' : ''}`}
              >
                0{idx + 1} · {slot.title.replace(/^【.*?】/, '')}
              </button>
            ))}
          </div>

          {slotInstitute && (
            <Link to={`/institute/${slotInstitute.slug}`} className="tl-link">
              <span>归属：{slotInstitute.name}</span>
              <ArrowUpRightIcon className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>

        {/* Interactive Pipeline Stage */}
        <RevealBlock panel>
          <div
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            className="tl-cboard"
          >
            {/* Left: Strongly Differentiated Active vs Receded Step Tabs */}
            <div className="tl-cboard__tabs" role="tablist" aria-label="课题四阶段推演">
              {currentSlot.steps.map((st, idx) => {
                const active = idx === stepIndex
                return (
                  <button
                    key={st.stepNumber}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setStepIndex(idx)}
                    className={`tl-cboard__tab ${active ? 'is-active' : ''}`}
                  >
                    <span
                      className={`font-expanded text-sm font-bold ${
                        active ? 'text-[#85A9FF]' : 'text-white/50'
                      }`}
                    >
                      {st.stepNumber}
                    </span>
                    <div>
                      <h3
                        className={`tracking-[-0.02em] ${
                          active
                            ? 'font-serif text-xl font-bold text-white'
                            : 'font-sans text-base font-normal text-white/80'
                        }`}
                      >
                        {st.title}
                      </h3>
                      {active && (
                        <p className="mt-2 text-[13.5px] leading-relaxed text-white/60">
                          {st.summary}
                        </p>
                      )}
                    </div>
                  </button>
                )
              })}
            </div>

            {/* Right: Focal Flow Stage + Monumental Metric Readout */}
            <div className="tl-cboard__stage" data-step={String(stepIndex)}>
              <div>
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/[0.06] pb-5">
                  <div>
                    <div className="font-mono text-[10px] tracking-[0.18em] text-white/30">
                      {currentSlot.slotCode}
                    </div>
                    <h3 className="mt-1.5 font-serif text-2xl font-bold tracking-tight text-white sm:text-[28px]">
                      {currentSlot.title}
                    </h3>
                  </div>
                  <span className="rounded-full bg-[#002FA7]/45 px-3 py-1 font-mono text-[10px] tracking-[0.14em] text-[#B8CEFF]">
                    {currentStep.statusBadge}
                  </span>
                </div>

                {/* 3-Node Animated Flow Pipe */}
                <div className="tl-cboard__flow mt-7">
                  <div className="tl-cboard__node">{currentSlot.sourceNode}</div>

                  <div className="tl-cboard__pipe" aria-hidden="true">
                    <span className="pkt-dot" style={{ '--d': '0s' } as CSSProperties} />
                    <span className="pkt-dot" style={{ '--d': '0.62s' } as CSSProperties} />
                    <span className="pkt-dot" style={{ '--d': '1.24s' } as CSSProperties} />
                  </div>

                  <div className="tl-cboard__node is-klein">{currentSlot.chamberNode}</div>

                  <div className="tl-cboard__pipe tl-cboard__pipe--gated" aria-hidden="true">
                    <span className="pkt-dot" style={{ '--d': '0.3s' } as CSSProperties} />
                    <span className="containment-gate" />
                  </div>

                  <div className="tl-cboard__node">{currentSlot.vaultNode}</div>
                </div>
              </div>

              {/* Monumental ArchivoExpanded Metric Anchor + Quiet Details */}
              <div className="rounded-2xl bg-[#06080E]/[0.68] p-6 sm:p-7">
                <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/[0.06] pb-5">
                  <div>
                    <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-white/35">
                      {currentStep.metricLabel}
                    </div>
                    <div className="mt-2 font-expanded text-[clamp(42px,5.2vw,74px)] font-bold leading-none tracking-[-0.04em] text-white">
                      {currentStep.metricValue}
                    </div>
                  </div>
                  <div className="font-serif text-base italic text-[#85A9FF]/70">
                    Stage {currentStep.stepNumber} of 04
                  </div>
                </div>

                <ul className="mt-4 space-y-2 text-[13.5px] text-white/55">
                  {currentStep.details.map((line, i) => (
                    <li key={i} className="flex items-start gap-2.5">
                      <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[#3B6EFF]" />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </RevealBlock>

        {/* Quiet Supporting Horizontal Rail */}
        <div className="mt-12">
          <div className="mb-3.5 flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-white/30">
              ARCHIVE SLOTS · 预留拓展槽位索引
            </span>
            <span className="font-mono text-[10.5px] text-white/30">SCROLL →</span>
          </div>

          <div className="bs-rail">
            {data.projects.map((prj, i) => {
              const inst = getInstituteBySlug(prj.instituteSlug)
              return (
                <Link key={prj.id} to={`/project/${prj.id}`} className="bs-rail__card">
                  <div>
                    <div className="flex items-center justify-between font-mono text-[10px] text-white/35">
                      <span>0{i + 1}</span>
                      <span>{inst?.name}</span>
                    </div>
                    <h4 className="mt-2.5 font-display text-base font-medium tracking-[-0.018em] text-white">
                      {prj.name}
                    </h4>
                    <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-white/45">
                      {prj.abstract}
                    </p>
                  </div>

                  <div className="flex items-center justify-between border-t border-white/[0.05] pt-2.5 text-[11px] text-white/40">
                    <span className="font-mono">{prj.status}</span>
                    <span className="inline-flex items-center gap-1 text-[#85A9FF]">
                      <span>打开</span>
                      <ArrowUpRightIcon className="h-3 w-3" />
                    </span>
                  </div>
                </Link>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}
