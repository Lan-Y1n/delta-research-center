import { useCallback, useEffect, useRef, useState } from 'react'
import { useInView, useReducedMotion } from 'framer-motion'
import { Link, useSearchParams } from 'react-router-dom'
import { useSiteData } from '@/context/SiteDataContext'
import type { ShowcaseStep } from '@/data'
import { ArrowUpRightIcon } from './Icons'

const STEP_DURATION = 10_000

/** 仅对吞吐量做演示采样，不改动原始数据和其他指标。 */
function StageMetric({ step, badge = '', running }: { step: ShowcaseStep; badge: string; running: boolean }) {
  const { metricLabel, metricValue } = step
  const match = metricLabel.includes('吞吐') && metricValue.match(/^(\d+(?:\.\d{1,3})?)\s*(TB\/s)$/i)
  const base = match ? Number(match[1]) : 0
  const unit = match ? match[2] : ''
  const precision = match ? match[1].split('.')[1]?.length || 1 : 1
  const [sample, setSample] = useState(metricValue)

  useEffect(() => {
    setSample(metricValue)
    if (!running || !base) return
    const scale = 10 ** precision
    const radius = Math.max(1, Math.round(base * scale * 0.04))
    let offset = 0
    const timer = window.setInterval(() => {
      // 从上次读数之外的离散值中取样，避免连续两次显示相同数字。
      const next = Math.floor(Math.random() * 2 * radius) - radius
      offset = next >= offset ? next + 1 : next
      setSample(`${(base + offset / scale).toFixed(precision)} ${unit}`)
    }, 1600)
    return () => window.clearInterval(timer)
  }, [running, base, precision, unit, metricValue])

  return (
    <div className="showcase-metric">
      <span>
        {metricLabel}
        {badge && ` · ${badge}`}
        {base > 0 && !badge.includes('模拟') && ' · 模拟'}
      </span>
      <strong>{sample}</strong>
    </div>
  )
}

export function PlaceholderShowcaseStage({ standalone = false }: { standalone?: boolean }) {
  const { data, getInstituteBySlug } = useSiteData()
  const [params, setParams] = useSearchParams()
  const slots = data.showcasePlaceholders
  const [previewSlot, setPreviewSlot] = useState('')
  const [previewStep, setPreviewStep] = useState('')
  const selectedSlot = standalone ? params.get('slot') : previewSlot
  const selectedStep = standalone ? params.get('step') : previewStep
  const slot = slots.find((item) => item.id === selectedSlot) ?? slots[0]
  const step = slot?.steps?.find((item) => item.stepNumber === selectedStep) ?? slot?.steps?.[0]
  const stepIndex = step ? slot.steps.indexOf(step) : -1
  const institute = slot && getInstituteBySlug(slot.instituteSlug)
  const panel = useRef<HTMLDivElement>(null)
  const inView = useInView(panel, { amount: 0.15 })
  const reducedMotion = useReducedMotion()
  const [paused, setPaused] = useState(standalone || !!reducedMotion)
  const [visible, setVisible] = useState(!document.hidden)
  const running = inView && visible

  useEffect(() => {
    const update = () => setVisible(!document.hidden)
    document.addEventListener('visibilitychange', update)
    return () => document.removeEventListener('visibilitychange', update)
  }, [])

  const select = useCallback((slotId: string, stepNumber: string) => {
    if (standalone) {
      setParams({ slot: slotId, step: stepNumber }, { replace: true })
    } else {
      setPreviewSlot(slotId)
      setPreviewStep(stepNumber)
    }
  }, [standalone, setParams])

  useEffect(() => {
    if (!running || paused || !step || slot.steps.length < 2) return
    const timer = window.setTimeout(() => {
      const next = slot.steps[(stepIndex + 1) % slot.steps.length]
      select(slot.id, next.stepNumber)
    }, STEP_DURATION)
    return () => window.clearTimeout(timer)
  }, [running, paused, slot, stepIndex, step, select])

  if (!slot || !step) {
    return standalone ? <p className="tl-wrap py-16 text-white/70">暂无展示课题</p> : null
  }

  const detailParams = new URLSearchParams({ slot: slot.id, step: step.stepNumber })
  return (
    <section
      id={standalone ? undefined : 'screen-placeholder-showcase'}
      aria-label={standalone ? '课题阶段与观测记录' : '重点课题展位'}
      className={standalone ? 'tl-wrap showcase-detail' : 'tl-wrap home-section'}
    >
      {!standalone && (
        <div className="home-heading">
          <h2>重点课题展位</h2>
          <Link to={`/showcase?${detailParams}`} className="tl-link" onFocus={() => setPaused(true)}>
            查看完整展位 <ArrowUpRightIcon />
          </Link>
        </div>
      )}
      <div ref={panel} className="showcase">
        <div className="showcase-toolbar">
          <div role="group" aria-label="切换课题" className="showcase-slots">
            {slots.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={slot.id === item.id}
                onClick={() => {
                  setPaused(true)
                  if (item.id !== slot.id) select(item.id, item.steps?.[0]?.stepNumber ?? '')
                }}
              >
                {item.title}
              </button>
            ))}
          </div>
          {slot.steps.length > 1 && (
            <button type="button" className="showcase-play" onClick={() => setPaused(!paused)}>
              <span aria-hidden="true">{paused ? '▶' : 'Ⅱ'}</span>
              {paused ? '自动播放' : '暂停轮播'}
            </button>
          )}
        </div>
        {standalone && (
          <div className="showcase-intro">
            <p>{slot.summary}</p>
            {institute && (
              <Link to={`/institute/${institute.slug}`} className="tl-link">
                {institute.name} <ArrowUpRightIcon />
              </Link>
            )}
          </div>
        )}
        <div className="showcase-board">
          <div className="showcase-steps" role="group" aria-label="研究阶段">
            {slot.steps.map((item) => (
              <button
                key={item.stepNumber}
                type="button"
                aria-pressed={step === item}
                onClick={() => {
                  setPaused(true)
                  select(slot.id, item.stepNumber)
                }}
              >
                <span>{item.stepNumber}</span>
                {item.title}
              </button>
            ))}
          </div>
          <div className="showcase-reading">
            <svg className="showcase-wave" viewBox="0 0 520 230" preserveAspectRatio="none" aria-hidden="true">
              {Array.from({ length: 26 }, (_, i) => (
                <path key={i} d={`M -10 ${215 + i * 2} Q 115 ${135 + i * 5} 255 ${169 + i * 2} T 435 ${104 - i * 2} T 540 ${85 + i * 4}`} />
              ))}
            </svg>
            <div key={slot.id + step.stepNumber} className="showcase-frame">
              <StageMetric step={step} badge={slot.badge} running={running && !reducedMotion} />
              {standalone && (
                <>
                  <p>{step.summary}</p>
                  <ul>
                    {step.details.map((line, i) => <li key={i}>{line}</li>)}
                  </ul>
                </>
              )}
            </div>
          </div>
        </div>
        {standalone && (
          <>
            <div className="tl-cboard__flow" aria-label="课题流程">
              <div className="tl-cboard__node">{slot.sourceNode}</div>
              <div className="tl-cboard__pipe" aria-hidden="true"><span className="pkt-dot" /></div>
              <div className="tl-cboard__node is-klein">{slot.chamberNode}</div>
              <div className="tl-cboard__pipe" aria-hidden="true"><span className="pkt-dot" /></div>
              <div className="tl-cboard__node">{slot.vaultNode}</div>
            </div>
            {(slot.visualPlaceholderLabel || slot.visualHint) && (
              <details className="mt-5 text-sm text-white/65">
                <summary className="cursor-pointer">{slot.visualPlaceholderLabel || '展位说明'}</summary>
                <p className="mt-2">{slot.visualHint}</p>
              </details>
            )}
          </>
        )}
      </div>
    </section>
  )
}
