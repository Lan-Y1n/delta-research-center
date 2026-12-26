import { useEffect, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { useSiteData } from '@/context/SiteDataContext'
import { DeltaLogo } from './Icons'

/**
 * 开屏动画：系统登录与载入（强视觉重心版）
 * 以巨幅 ArchivoExpanded 读数百分比与人文衬线院所标题为唯一视觉焦点，技术参数压低至微弱灰度。
 */
const SPLASH_STATUS = {
  login: 'AUTHENTICATING OBSERVER CREDENTIAL...',
  loading: 'MOUNTING 06 FRONTIER DIVISIONS',
  unlock: 'ACCESS GRANTED · 权限核验通过',
}

export function BootSplash() {
  const { data, bootActive: active, completeBoot: onDismiss } = useSiteData()
  const shouldReduceMotion = useReducedMotion()
  const [phase, setPhase] = useState<keyof typeof SPLASH_STATUS>('login')
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    if (!active) return
    const onKey = (event: KeyboardEvent) => {
      if (event.isComposing || event.ctrlKey || event.metaKey || event.altKey) return
      if (event.key === 'Escape' || event.key === 'Enter' || event.key === ' ') {
        event.preventDefault()
        onDismiss()
      }
    }
    window.addEventListener('keydown', onKey)

    if (shouldReduceMotion) {
      setPhase('unlock')
      setProgress(100)
      const quick = window.setTimeout(onDismiss, 300)
      return () => {
        window.clearTimeout(quick)
        window.removeEventListener('keydown', onKey)
      }
    }

    setPhase('login')
    setProgress(0)

    const loginTimer = window.setTimeout(() => setPhase('loading'), 460)
    const startLoadAt = performance.now() + 460
    const loadDuration = 1040
    let raf = 0

    const tick = (now: number) => {
      if (now >= startLoadAt) {
        const raw = Math.min(1, (now - startLoadAt) / loadDuration)
        const eased = 1 - Math.pow(1 - raw, 3)
        setProgress(Math.round(eased * 100))
      }
      if (now < startLoadAt + loadDuration) {
        raf = requestAnimationFrame(tick)
      }
    }
    raf = requestAnimationFrame(tick)

    const unlockTimer = window.setTimeout(() => {
      setProgress(100)
      setPhase('unlock')
    }, 1560)

    const doneTimer = window.setTimeout(onDismiss, 1960)

    return () => {
      cancelAnimationFrame(raf)
      window.clearTimeout(loginTimer)
      window.clearTimeout(unlockTimer)
      window.clearTimeout(doneTimer)
      window.removeEventListener('keydown', onKey)
    }
  }, [active, onDismiss, shouldReduceMotion])

  return (
    <AnimatePresence>
      {active && (
        <motion.div
          key="delta-boot-veil"
          data-splash="public"
          initial={{ opacity: 1 }}
          exit={{
            opacity: 0,
            y: shouldReduceMotion ? 0 : -18,
            transition: { duration: shouldReduceMotion ? 0.1 : 0.5, ease: [0.2, 0.7, 0.1, 1] },
          }}
          className="fixed inset-0 z-[120] flex flex-col justify-between gap-4 overflow-x-hidden overflow-y-auto bg-[#06080E] px-5 py-6 text-white sm:px-12 sm:py-10 [@media(max-height:480px)]:py-3"
        >
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden">
            <motion.div
              initial={shouldReduceMotion ? false : { opacity: 0 }}
              animate={{
                scale: !shouldReduceMotion && phase === 'unlock' ? 1.4 : 1,
                opacity: phase === 'unlock' ? 0.38 : 0.22,
              }}
              transition={{ duration: shouldReduceMotion ? 0 : 0.7, ease: [0.2, 0.7, 0.1, 1] }}
              className="h-[520px] w-[520px] shrink-0 rounded-full bg-[#002FA7] blur-[150px]"
            />
          </div>

          <div className="relative z-10 flex items-center justify-between gap-3 text-xs">
            <div className="inline-flex items-center gap-2.5 font-mono text-[10px] tracking-[0.12em] text-white/50 sm:tracking-[0.2em]">
              <span className="live-dot" />
              <span>SYSTEM LOGIN · PUBLIC TERMINAL</span>
            </div>
            <button
              type="button"
              onClick={onDismiss}
              className="pressable shrink-0 rounded-full bg-white/[0.04] px-4 py-2.5 font-mono text-[11px] tracking-[0.14em] text-white/70 transition-colors hover:bg-white/[0.1] hover:text-white sm:py-1.5"
            >
              跳过<span className="hidden sm:inline"> [ESC]</span>
            </button>
          </div>

          {/* Dominant Center Focal Lockup */}
          <div className="relative z-10 mx-auto w-full max-w-2xl">
            <motion.div
              initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.42, ease: [0.2, 0.7, 0.1, 1] }}
            >
              <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end [@media(max-height:480px)]:flex-row [@media(max-height:480px)]:items-end">
                <div className="min-w-0">
                  <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#002FA7] text-white shadow-klein-glow">
                    <DeltaLogo className="h-5 w-5" />
                  </div>
                  <p className="mt-5 font-serif text-lg italic text-[#85A9FF]/65 sm:mt-6 [@media(max-height:480px)]:mt-1">
                    Delta Research Institute
                  </p>
                  <h2 className="mt-1 font-display text-[clamp(1.75rem,9vw,2.25rem)] font-semibold leading-none tracking-[-0.04em] text-white [overflow-wrap:anywhere] sm:text-4xl md:text-5xl">
                    {data.meta.brandZh}
                  </h2>
                </div>

                {/* Monumental ArchivoExpanded Counter */}
                <div aria-hidden="true" className="shrink-0 self-end font-expanded text-5xl font-bold leading-none tracking-[-0.04em] text-white tabular-nums sm:text-6xl md:text-7xl">
                  {String(progress).padStart(3, '0')}
                  <span className="ml-1 font-serif text-2xl font-light italic text-[#85A9FF]">
                    %
                  </span>
                </div>
              </div>

              <div
                role="progressbar"
                aria-label="载入网站"
                aria-valuenow={progress}
                className="mt-5 h-[2px] w-full overflow-hidden rounded-full bg-white/[0.06] sm:mt-8 [@media(max-height:480px)]:mt-3"
              >
                <div
                  style={{ transform: `scaleX(${Math.max(4, progress) / 100})` }}
                  className="h-full origin-left bg-[#3B6EFF] shadow-klein-bar"
                />
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 font-mono text-[10.5px] text-white/50">
                <span>{SPLASH_STATUS[phase]}</span>
                <span>CLEARANCE L1 · READ-ONLY</span>
              </div>
            </motion.div>
          </div>

          <div className="relative z-10 flex flex-wrap items-center justify-between gap-1 font-mono text-[9px] tracking-[0.1em] text-white/40 sm:text-[10px] sm:tracking-[0.16em]">
            <span>KLEIN ARCHIVE #002FA7</span>
            <span>AES-256-GCM VERIFIED</span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
