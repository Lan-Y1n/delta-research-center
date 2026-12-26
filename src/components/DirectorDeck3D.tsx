import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useSiteData } from '@/context/SiteDataContext'
import { ArrowUpRightIcon, LockIcon } from './Icons'

/**
 * 首屏右侧：3D 弧形负责人通行证轮播（聚光景深强化版）
 * - 视觉重心：正前方首卡享 100% 明度、1.03x 放大、纯白纸感与克莱因蓝背光光晕，人名采用醒目衬线/展示大字
 * - 非重心退让：侧翼与后方卡片自动施加光学景深模糊 (`blur`)、明度衰减 (`brightness(0.36..0.52)`) 与低饱和退后，绝不与首卡争抢视线
 */
export function DirectorDeck3D({
  onSelectInstitute,
}: {
  onSelectInstitute: (instituteSlug: string) => void
}) {
  const { data, getInstituteBySlug } = useSiteData()
  const leaders = data.personnel

  const [activeIndex, setActiveIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const [flippedSlug, setFlippedSlug] = useState<string | null>(null)
  const [isDraggingUI, setIsDraggingUI] = useState(false)

  const stageRef = useRef<HTMLDivElement>(null)
  const cardRefs = useRef<(HTMLDivElement | null)[]>([])

  const deckState = useRef({
    position: 0,
    targetOffset: 0,
    idlePhase: 0,
    idleRate: 0,
    dragDeltaCards: 0,
    hovered: false,
    paused: false,
    hasFlipped: false,
    dragging: false,
    captured: false,
    pointerId: -1,
    startX: 0,
    startY: 0,
    moved: false,
    suppressClickUntil: 0,
    lastTime: 0,
    samples: [] as { x: number; t: number }[],
  })

  useEffect(() => {
    deckState.current.paused = paused
  }, [paused])

  useEffect(() => {
    deckState.current.hasFlipped = flippedSlug !== null
  }, [flippedSlug])

  useEffect(() => {
    const stage = stageRef.current
    if (!stage) return

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const count = leaders.length
    if (!count) return

    let rafId = 0
    let running = true
    let stageW = stage.clientWidth || 580

    const ro = new ResizeObserver(() => {
      stageW = stage.clientWidth || 580
    })
    ro.observe(stage)

    const wrapIdx = (pos: number) => ((Math.round(pos) % count) + count) % count
    const clamp01 = (v: number) => Math.max(0, Math.min(1, v))
    const smooth = (a: number, b: number, v: number) => {
      const t = clamp01((v - a) / (b - a))
      return t * t * (3 - 2 * t)
    }
    const mix = (a: number, b: number, t: number) => a + (b - a) * t
    const RAD = Math.PI / 180

    const paint = (now: number) => {
      if (!running) return
      const st = deckState.current
      const elapsed = st.lastTime ? Math.min(40, now - st.lastTime) : 16
      st.lastTime = now

      const rect = stage.getBoundingClientRect()
      const visible = rect.bottom > 0 && rect.top < window.innerHeight
      if (!visible) {
        st.idleRate = 0
        rafId = requestAnimationFrame(paint)
        return
      }
      const scrollRatio = clamp01(-rect.top / Math.max(1, window.innerHeight * 0.75))
      const fold = reducedMotion ? 0 : smooth(0.06, 0.78, scrollRatio)
      const parallel = smooth(0.02, 0.65, fold)
      const gather = smooth(0.55, 1, fold)

      const idling = !reducedMotion && !st.paused && !st.hasFlipped && !st.dragging &&
        !st.hovered && !stage.contains(document.activeElement)
      const desiredRate = 0.13 * (1 - fold * 0.85)
      st.idleRate = idling ? mix(st.idleRate, desiredRate, 1 - Math.exp(-elapsed / 260)) : 0
      if (idling) {
        st.idlePhase = (st.idlePhase + (st.idleRate * elapsed) / 1000) % count
      }

      const target = st.targetOffset + st.idlePhase + st.dragDeltaCards
      const delta = (((target - st.position + count / 2) % count) + count) % count - count / 2

      if (Math.abs(delta) < 0.0012 || reducedMotion) {
        st.position = target
      } else {
        st.position += delta * (1 - Math.exp(-elapsed / (st.dragging ? 42 : 135)))
      }

      const frontIdx = wrapIdx(st.position)
      setActiveIndex((prev) => (prev === frontIdx ? prev : frontIdx))

      const angleStep = 360 / count
      // 双栏小屏给左侧文字留出安全边距，单栏仍显示相邻两张卡。
      const orbitX = Math.min(226, Math.max(108, Math.min(stageW * 0.335, stageW / 2 - 90)))
      // 小屏的前排卡片放大后接近屏宽，限制交接时的横向偏移，侧卡仍沿原轨道展开。
      const frontOrbitX = Math.min(orbitX, Math.max(0, stageW - 264))
      const orbitZ = Math.min(270, Math.max(195, stageW * 0.44))

      cardRefs.current.forEach((cardEl, idx) => {
        if (!cardEl) return
        let rel = (((idx - st.position + count / 2) % count) + count) % count - count / 2
        if (rel < -count / 2) rel += count

        const deg = rel * angleStep
        const rad = deg * RAD
        const sin = Math.sin(rad)
        const cos = Math.cos(rad)
        const depth = (cos + 1) * 0.5
        const isFront = idx === frontIdx

        // Smooth focal proximity: 1.0 when dead-center front, drops sharply for neighbors
        const focal = Math.pow(depth, 3.2)

        const xOrbit = sin * mix(frontOrbitX, orbitX, smooth(0.5, 1, Math.abs(rel)))
        const zOrbit = (cos - 1) * orbitZ + (isFront ? 32 : 0)
        const yOrbit = (1 - depth) * 24 - focal * 4
        const rotYOrbit = sin * -21
        const rotZOrbit = sin * 2.2

        const xStack = rel * 18 * (1 - gather * 0.55)
        const yStack = Math.abs(rel) * 8
        const zStack = -Math.abs(rel) * 36 + (isFront ? 24 : 0)

        const tx = mix(xOrbit, xStack, fold)
        const ty = mix(yOrbit, yStack, fold)
        const tz = mix(zOrbit, zStack, fold)
        const ry = mix(rotYOrbit, 0, parallel)
        const rz = mix(rotZOrbit, rel * 1.4, parallel)
        const sc = mix(
          0.74 + depth * 0.22 + focal * 0.07,
          1 - Math.min(0.18, Math.abs(rel) * 0.045),
          fold
        )

        // Dramatic depth-of-field attenuation on non-focal cards
        const opacity = isFront ? 1 : clamp01(0.12 + Math.pow(depth, 1.8) * 0.48)
        const bright = isFront ? 1 : 0.36 + depth * 0.26
        const sat = isFront ? 1.04 : 0.5 + depth * 0.3
        const blurPx = isFront || reducedMotion ? 0 : (1 - depth) * 1.6
        const zIndex = isFront ? 200 : Math.round(depth * 100)

        cardEl.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, ${tz.toFixed(2)}px) rotateY(${ry.toFixed(2)}deg) rotateZ(${rz.toFixed(2)}deg) scale(${sc.toFixed(3)})`
        cardEl.style.opacity = opacity.toFixed(3)
        cardEl.style.filter = isFront
          ? 'none'
          : `brightness(${bright.toFixed(2)}) saturate(${sat.toFixed(2)}) blur(${blurPx.toFixed(2)}px)`
        cardEl.style.zIndex = String(zIndex)
        cardEl.style.pointerEvents = depth < 0.25 ? 'none' : 'auto'
        cardEl.classList.toggle('is-front', isFront)
      })

      rafId = requestAnimationFrame(paint)
    }

    rafId = requestAnimationFrame(paint)

    return () => {
      running = false
      cancelAnimationFrame(rafId)
      ro.disconnect()
    }
  }, [leaders.length])

  const stepBy = (delta: number) => {
    const st = deckState.current
    setFlippedSlug(null)
    const currentWhole = Math.round(st.position - st.idlePhase)
    st.targetOffset = currentWhole + delta
  }

  const jumpTo = (targetIdx: number) => {
    const count = leaders.length
    if (!count) return
    const st = deckState.current
    setFlippedSlug(null)
    const curPos = st.position
    const curMod = ((curPos % count) + count) % count
    let diff = targetIdx - curMod
    if (diff > count / 2) diff -= count
    if (diff < -count / 2) diff += count
    st.targetOffset = curPos - st.idlePhase + diff
  }

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return
    if ((e.target as HTMLElement).closest('[data-no-drag]')) return
    const st = deckState.current
    st.dragging = true
    st.captured = false
    st.pointerId = e.pointerId
    st.startX = e.clientX
    st.startY = e.clientY
    st.moved = false
    st.dragDeltaCards = 0
    st.samples = [{ x: e.clientX, t: performance.now() }]
  }

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const st = deckState.current
    if (!st.dragging || e.pointerId !== st.pointerId) return
    const dx = e.clientX - st.startX
    const dy = e.clientY - st.startY

    if (!st.moved && Math.hypot(dx, dy) > 8) {
      st.moved = true
      st.captured = true
      setIsDraggingUI(true)
      try {
        e.currentTarget.setPointerCapture(e.pointerId)
      } catch {
        // ignore
      }
    }

    if (!st.moved) return

    const pxPerCard = Math.max(150, (stageRef.current?.clientWidth || 540) * 0.34)
    st.dragDeltaCards = -dx / pxPerCard

    const now = performance.now()
    st.samples.push({ x: e.clientX, t: now })
    st.samples = st.samples.filter((s) => now - s.t <= 90)
  }

  const finishPointer = (e: React.PointerEvent<HTMLDivElement>) => {
    const st = deckState.current
    if (!st.dragging || e.pointerId !== st.pointerId) return
    const wasMoved = st.moved
    st.dragging = false
    setIsDraggingUI(false)

    if (e.type === 'pointercancel') {
      st.dragDeltaCards = 0
    } else if (wasMoved) {
      st.suppressClickUntil = performance.now() + 220
      const pxPerCard = Math.max(150, (stageRef.current?.clientWidth || 540) * 0.34)
      let velocityPxPerMs = 0
      if (st.samples.length >= 2) {
        const first = st.samples[0]
        const last = st.samples[st.samples.length - 1]
        const dt = Math.max(1, last.t - first.t)
        velocityPxPerMs = (last.x - first.x) / dt
      }

      const projectedPx = (velocityPxPerMs * 0.992) / (1 - 0.992)
      const projectedCardShift = Math.max(-2, Math.min(2, -projectedPx / pxPerCard))
      const rawTarget = st.position + projectedCardShift - st.idlePhase
      st.targetOffset = Math.round(rawTarget)
      st.dragDeltaCards = 0
    } else {
      const cardTarget = (e.target as HTMLElement).closest<HTMLElement>('[data-card-slug]')
      const slug = cardTarget?.dataset.cardSlug
      if (slug && !(e.target as HTMLElement).closest('[data-no-drag]')) {
        st.suppressClickUntil = performance.now() + 300
        onSelectInstitute(slug)
      }
    }

    if (st.captured && e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId)
    }
    st.captured = false
  }

  const activeLeader = leaders[activeIndex] ?? leaders[0]
  const activeInstitute = activeLeader ? getInstituteBySlug(activeLeader.instituteSlug) : undefined

  return (
    <div className="flex flex-col items-center">
      <div
        ref={stageRef}
        onPointerEnter={() => {
          deckState.current.hovered = true
        }}
        onPointerLeave={() => {
          deckState.current.hovered = false
        }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={finishPointer}
        onPointerCancel={finishPointer}
        className={`bs-stage ${isDraggingUI ? 'is-dragging' : ''}`}
        role="region"
        aria-label="六位研究院负责人三维轮播（点击照片直达对应研究院所）"
      >
        <div className="bs-camera">
          <div className="bs-world">
            {leaders.map((leader, idx) => {
              const inst = getInstituteBySlug(leader.instituteSlug)
              const isFront = idx === activeIndex
              const isFlipped = flippedSlug === leader.slug

              return (
                <div
                  key={leader.id}
                  ref={(el) => {
                    cardRefs.current[idx] = el
                  }}
                  className={`bs-card ${isFront ? 'is-front' : ''} ${
                    isFlipped ? 'is-flipped' : ''
                  }`}
                >
                  <div className="bs-card__inner">
                    {/* FRONT FACE: High-Contrast Editorial Pass */}
                    <div
                      role="link"
                      data-card-slug={leader.instituteSlug}
                      tabIndex={isFront && !isFlipped ? 0 : -1}
                      aria-label={`${leader.name} — 点击进入${inst?.name ?? '对应研究院所'}`}
                      onClick={() => {
                        if (performance.now() < deckState.current.suppressClickUntil) return
                        onSelectInstitute(leader.instituteSlug)
                      }}
                      onKeyDown={(ev) => {
                        if (ev.target !== ev.currentTarget) return
                        if (ev.key === 'Enter' || ev.key === ' ') {
                          ev.preventDefault()
                          onSelectInstitute(leader.instituteSlug)
                        }
                      }}
                      className="bs-face bs-face--front cursor-pointer text-left"
                    >
                      {/* Top: Klein Blue Clip + Expanded Index + Quiet Flip Pill */}
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <div className="bs-clip" aria-hidden="true">
                            0{idx + 1}
                          </div>
                          <div>
                            <div className="font-display text-xs font-bold tracking-tight text-[#002FA7]">
                              {inst?.name ?? leader.instituteSlug.toUpperCase()}
                            </div>
                            <div className="font-mono text-[9px] tracking-[0.12em] text-black/35">
                              {inst?.nameEn}
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          data-no-drag
                          tabIndex={isFront && !isFlipped ? 0 : -1}
                          aria-pressed={isFlipped}
                          onClick={(ev) => {
                            ev.stopPropagation()
                            if (!isFront) jumpTo(idx)
                            setFlippedSlug((cur) => (cur === leader.slug ? null : leader.slug))
                          }}
                          className="rounded-full bg-black/[0.045] px-2.5 py-1 font-mono text-[9.5px] text-black/45 transition-colors hover:bg-[#002FA7] hover:text-white"
                        >
                          档案 ↻
                        </button>
                      </div>

                      {/* Center Portrait Photo (Primary Visual Magnet) */}
                      <div className="bs-portrait">
                        <img
                          src={leader.portrait}
                          alt={`${leader.name} — ${inst?.name ?? ''}`}
                          draggable={false}
                        />
                        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#06080E]/75 via-transparent to-transparent" />

                        {leader.isEncrypted && (
                          <span className="absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-[#06080E]/75 px-2.5 py-1 font-mono text-[9px] tracking-wider text-white/85 backdrop-blur-md">
                            <LockIcon className="h-2.5 w-2.5 text-[#85A9FF]" />
                            <span>REDACTED</span>
                          </span>
                        )}

                        <span className="absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-full bg-[#002FA7] px-3 py-1.5 text-[11px] font-semibold text-white shadow-lg">
                          <span>直达院所</span>
                          <ArrowUpRightIcon className="h-3 w-3" />
                        </span>
                      </div>

                      {/* Bottom: Strong Serif/Display Name vs Whisper-Quiet Barcode */}
                      <div>
                        <div className="flex items-baseline justify-between gap-2">
                          <h3 className="truncate font-serif text-2xl font-bold tracking-[-0.02em] text-[#06080E]">
                            {leader.name}
                          </h3>
                          <span className="shrink-0 font-expanded text-[10px] font-bold tracking-wider text-[#002FA7]">
                            {leader.clearanceLevel}
                          </span>
                        </div>
                        <p className="mt-0.5 truncate text-[11.5px] text-black/50">
                          {leader.title.split('·')[0].trim()}
                        </p>

                        <div className="mt-3 flex items-center justify-between border-t border-black/[0.07] pt-2">
                          <div className="flex h-3 items-end gap-[2px] opacity-30" aria-hidden="true">
                            {[3, 1, 2, 1, 3, 2, 1, 2, 3, 1, 2].map((w, bIdx) => (
                              <span
                                key={bIdx}
                                style={{ width: `${w}px` }}
                                className="h-full bg-black"
                              />
                            ))}
                          </div>
                          <span className="font-mono text-[9px] tracking-[0.14em] text-black/30">
                            {leader.personnelCode}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* BACK FACE: Pure International Klein Blue Dossier */}
                    <div className="bs-face bs-face--back text-left">
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-[9.5px] tracking-[0.18em] text-white/50">
                            {inst?.code ?? leader.personnelCode}
                          </span>
                          <button
                            type="button"
                            data-no-drag
                            tabIndex={isFront && isFlipped ? 0 : -1}
                            onClick={(ev) => {
                              ev.stopPropagation()
                              setFlippedSlug(null)
                            }}
                            className="rounded-full bg-white/10 px-2.5 py-1 font-mono text-[10px] text-white/85 hover:bg-white/20"
                          >
                            正面 ↺
                          </button>
                        </div>

                        <h3 className="mt-4 font-serif text-2xl font-bold tracking-tight text-white">
                          {inst?.name ?? leader.name}
                        </h3>
                        <p className="mt-1 font-serif text-sm italic text-white/65">
                          {inst?.nameEn}
                        </p>

                        <p className="mt-4 text-xs leading-relaxed text-white/80">
                          {leader.summary}
                        </p>

                        {inst && (
                          <ul className="mt-4 space-y-1.5 border-t border-white/15 pt-3 text-[11px] text-white/70">
                            {inst.directives.slice(0, 2).map((d, dIdx) => (
                              <li key={dIdx} className="line-clamp-1">
                                · {d.split('·')[0].trim()}
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>

                      <div className="flex flex-col gap-2" data-no-drag>
                        <Link
                          to={`/institute/${leader.instituteSlug}`}
                          tabIndex={isFront && isFlipped ? 0 : -1}
                          className="tl-btn tl-btn--sm tl-btn--paper w-full justify-between"
                        >
                          <span>进入{inst?.name ?? '研究院'}</span>
                          <ArrowUpRightIcon className="h-3.5 w-3.5" />
                        </Link>
                        <Link
                          to={`/leader/${leader.slug}`}
                          tabIndex={isFront && isFlipped ? 0 : -1}
                          className="inline-flex h-8 w-full items-center justify-between rounded-full bg-white/10 px-4 text-[11.5px] text-white/80 transition-colors hover:bg-white/20 hover:text-white"
                        >
                          <span>负责人独立介绍页</span>
                          <span>→</span>
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* Quiet Receded Deck Controls */}
      <div className="bs-controls">
        <button
          type="button"
          onClick={() => stepBy(-1)}
          aria-label="上一位负责人"
          className="bs-ctrl-btn"
        >
          ←
        </button>

        <div className="flex items-center gap-1.5 rounded-full border border-white/[0.06] bg-[#0D111C]/70 px-3 py-1.5">
          {leaders.map((l, idx) => (
            <button
              key={l.id}
              type="button"
              onClick={() => jumpTo(idx)}
              aria-label={`切换至 ${l.name}`}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                idx === activeIndex ? 'w-6 bg-[#3B6EFF]' : 'w-1.5 bg-white/20 hover:bg-white/40'
              }`}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          className="bs-ctrl-btn font-mono text-[10.5px]"
        >
          {paused ? '播放' : '暂停'}
        </button>

        <button
          type="button"
          onClick={() => stepBy(1)}
          aria-label="下一位负责人"
          className="bs-ctrl-btn"
        >
          →
        </button>
      </div>

      {/* Active focal caption */}
      {activeLeader && (
        <div className="mt-2.5 flex items-center gap-2.5 text-xs">
          <span className="font-expanded text-[11px] font-bold text-white/35">
            0{activeIndex + 1}
          </span>
          <span className="font-medium text-white/85">{activeInstitute?.name}</span>
          <span className="text-white/25">·</span>
          <Link
            to={`/institute/${activeLeader.instituteSlug}`}
            className="tl-link text-xs text-[#85A9FF] hover:text-white"
          >
            <span>进入院所</span>
            <ArrowUpRightIcon className="h-3 w-3" />
          </Link>
        </div>
      )}
    </div>
  )
}
