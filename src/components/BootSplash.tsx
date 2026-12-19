import { useEffect, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { useSiteData } from '@/context/SiteDataContext'
import { DeltaLogo } from './Icons'

/**
 * 开屏动画：系统登录与载入（强视觉重心版）
 * 以巨幅 ArchivoExpanded 读数百分比与人文衬线院所标题为唯一视觉焦点，技术参数压低至微弱灰度。
 */
export function BootSplash() {
  const { bootActive, completeBoot, data } = useSiteData()
  const shouldReduceMotion = useReducedMotion()
  const [phase, setPhase] = useState<'login' | 'loading' | 'unlock'>('login')
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    if (!bootActive) return
    setPhase('login')
    setProgress(0)

    if (shouldReduceMotion) {
      const quick = window.setTimeout(completeBoot, 300)
      return () => window.clearTimeout(quick)
    }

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

    const doneTimer = window.setTimeout(() => {
      completeBoot()
    }, 1960)

    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape' || ev.key === 'Enter' || ev.key === ' ') {
        completeBoot()
      }
    }
    window.addEventListener('keydown', onKey)

    return () => {
      cancelAnimationFrame(raf)
      window.clearTimeout(loginTimer)
      window.clearTimeout(unlockTimer)
      window.clearTimeout(doneTimer)
      window.removeEventListener('keydown', onKey)
    }
  }, [bootActive, completeBoot, shouldReduceMotion])

  return (
    <AnimatePresence>
      {bootActive && (
        <motion.div
          key="delta-boot-veil"
          initial={{ opacity: 1 }}
          exit={{
            opacity: 0,
            y: -18,
            transition: { duration: 0.5, ease: [0.2, 0.7, 0.1, 1] },
          }}
          className="fixed inset-0 z-[120] flex flex-col justify-between bg-[#06080E] px-6 py-8 text-white sm:px-12 sm:py-10"
        >
          <motion.div
            animate={{
              scale: phase === 'unlock' ? 1.4 : 1,
              opacity: phase === 'unlock' ? 0.38 : 0.22,
            }}
            transition={{ duration: 0.7, ease: [0.2, 0.7, 0.1, 1] }}
            className="pointer-events-none absolute left-1/2 top-1/2 h-[520px] w-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#002FA7] blur-[150px]"
          />

          <div className="relative z-10 flex items-center justify-between text-xs">
            <div className="inline-flex items-center gap-2.5 font-mono text-[10px] tracking-[0.2em] text-white/30">
              <span className="live-dot" />
              <span>SYSTEM LOGIN · PUBLIC TERMINAL</span>
            </div>
            <button
              type="button"
              onClick={completeBoot}
              className="pressable rounded-full bg-white/[0.04] px-4 py-1.5 font-mono text-[10.5px] tracking-[0.14em] text-white/55 transition-colors hover:bg-white/[0.1] hover:text-white"
            >
              跳过 [ESC]
            </button>
          </div>

          {/* Dominant Center Focal Lockup */}
          <div className="relative z-10 mx-auto w-full max-w-2xl">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.42, ease: [0.2, 0.7, 0.1, 1] }}
            >
              <div className="flex items-end justify-between gap-6">
                <div>
                  <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#002FA7] text-white shadow-klein-glow">
                    <DeltaLogo className="h-5 w-5" />
                  </div>
                  <p className="mt-6 font-serif text-lg italic text-[#85A9FF]/65">
                    Delta Research Institute
                  </p>
                  <h2 className="mt-1 font-display text-4xl font-semibold tracking-[-0.04em] text-white sm:text-5xl">
                    {data.meta.brandZh}
                  </h2>
                </div>

                {/* Monumental ArchivoExpanded Counter */}
                <div className="font-expanded text-5xl font-bold leading-none tracking-[-0.04em] text-white tabular-nums sm:text-7xl">
                  {String(progress).padStart(3, '0')}
                  <span className="ml-1 font-serif text-2xl font-light italic text-[#85A9FF]">
                    %
                  </span>
                </div>
              </div>

              <div className="mt-8 h-[2px] w-full overflow-hidden rounded-full bg-white/[0.06]">
                <div
                  style={{ width: `${Math.max(4, progress)}%` }}
                  className="h-full bg-[#3B6EFF] shadow-klein-bar transition-[width] duration-75 ease-out"
                />
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 font-mono text-[10.5px] text-white/35">
                <span>
                  {phase === 'login'
                    ? 'AUTHENTICATING OBSERVER CREDENTIAL...'
                    : phase === 'loading'
                      ? 'MOUNTING 06 FRONTIER DIVISIONS'
                      : 'ACCESS GRANTED · 权限核验通过'}
                </span>
                <span>CLEARANCE L1 · READ-ONLY</span>
              </div>
            </motion.div>
          </div>

          <div className="relative z-10 flex items-center justify-between font-mono text-[10px] tracking-[0.16em] text-white/25">
            <span>KLEIN ARCHIVE #002FA7</span>
            <span>AES-256-GCM VERIFIED</span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
