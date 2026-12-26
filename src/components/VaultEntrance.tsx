import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { useReducedMotion } from 'framer-motion'
import { DeltaLogo } from './Icons'
import '@/styles/vault-entrance.css'

const LOAD_MS = 3980
const REVEAL_MS = 2420
const checkpoints = [
  [0, 0], [0.17, 24], [0.27, 24], [0.46, 72], [0.57, 74],
  [0.69, 74], [0.84, 94], [0.93, 98], [0.96, 98], [1, 100],
]

function progressAt(time: number) {
  for (let i = 1; i < checkpoints.length; i++) {
    const [end, to] = checkpoints[i]
    if (time > end) continue
    const [start, from] = checkpoints[i - 1]
    return from + ((time - start) / (end - start)) * (to - from)
  }
  return 100
}

// 仅用于开屏排版的本地画面描述，不读取会话或口令。
const layers = ['FRAME', 'LATTICE', 'GLYPH', 'FILAMENTS', 'LIGHT', 'INTERFACE']
const feed = layers.map((name, index) => [
  `[0${index + 1}]  DELTA / ${name}`,
  `canvas.mount("${name.toLowerCase()}", {`,
  '  origin: [0.5, 0.5],',
  '  viewport: [width, height],',
  '  colorSpace: "sRGB",',
  '  scale: pixelRatio,',
  `  layer: ${index},`,
  '  blend: "screen"',
  '})',
  'draw.frame(t => {',
  '  const point = curve.sample(t)',
  '  trace(point.x, point.y)',
  '  render(point, intensity)',
  '})',
  `${name}.UI ........... LOAD COMPLETE`,
  '',
].join('\n')).join('\n')

function VaultSplash({ setReady }: { setReady: (value: boolean) => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const reduced = useReducedMotion()
  const [progress, setProgress] = useState(0)
  const [integer, decimal] = progress.toFixed(2).split('.')
  const layer = layers[Math.floor(progress * layers.length / 100)] ?? 'INTERFACE'

  useLayoutEffect(() => {
    const el = dialog.current
    if (!el) return
    const overflow = document.documentElement.style.overflow
    if (!el.open) el.showModal()
    document.documentElement.style.overflow = 'hidden'
    return () => {
      if (el.open) el.close()
      document.documentElement.style.overflow = overflow
    }
  }, [])

  useEffect(() => {
    if (reduced) {
      setReady(true)
      return
    }
    const start = performance.now()
    let frame: number
    function tick(now: number) {
      const time = Math.max(0, now - start) / LOAD_MS
      setProgress(progressAt(time))
      if (time < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    const timer = window.setTimeout(() => setReady(true), LOAD_MS + REVEAL_MS)
    return () => {
      cancelAnimationFrame(frame)
      window.clearTimeout(timer)
    }
  }, [reduced, setReady])

  return (
    <dialog
      ref={dialog}
      className="vault-intro"
      data-splash="vault"
      aria-label="载入管理员登录界面"
      onCancel={(event) => {
        event.preventDefault()
        setReady(true)
      }}
      onKeyDown={(event) => {
        if (event.nativeEvent.isComposing || event.ctrlKey || event.metaKey || event.altKey) return
        if (['Enter', 'Escape', ' '].includes(event.key)) {
          event.preventDefault()
          setReady(true)
        }
      }}
    >
      <div className="vault-loader">
        <div className="vault-log" aria-hidden="true">
          <pre>{feed.slice(0, Math.floor(progress * feed.length / 100))}</pre>
        </div>
        <div className="vault-loader__center">
          <DeltaLogo className="vault-loader__logo" />
          <div className="vault-loader__reading" aria-hidden="true">
            <span>{progress === 100 ? 'READY' : 'LOADING...'}</span>
            <strong>{integer}<small>.{decimal}</small>%</strong>
          </div>
          <div role="progressbar" aria-label="载入登录界面" aria-valuenow={Math.round(progress)} className="vault-cells">
            {Array.from({ length: 7 }, (_, i) => (
              <span key={i}>
                <i style={{ transform: `scaleX(${Math.max(0, Math.min(1, progress * 0.07 - i))})` }} />
              </span>
            ))}
          </div>
          <div className="vault-loader__caption">DELTA RESEARCH INSTITUTE</div>
        </div>
      </div>
      <div className="vault-frame vault-frame--top">
        <span>DELTA–SYSTEM</span>
        <button type="button" onClick={() => setReady(true)}>跳过 <kbd>ESC</kbd></button>
      </div>
      <div className="vault-frame vault-frame--bottom">
        <span>{progress === 100 ? 'INTERFACE READY' : `${layer}  //  LOADING`}</span>
        <span>DELTA VAULT</span>
      </div>
    </dialog>
  )
}

function Filaments({ bottom = false }: { bottom?: boolean }) {
  return (
    <svg className={`vault-wires${bottom ? ' vault-wires--bottom' : ''}`} viewBox="0 0 1000 320" preserveAspectRatio="none">
      {Array.from({ length: 17 }, (_, index) => {
        const offset = index - 8
        const x = 500 + offset * 6
        const y = 320 - Math.abs(offset) * 2.5
        const start = 500 + offset * 61
        const d = `M${start} 0 C${start} 184 ${x} 124 ${x} ${y}`
        return (
          <g key={index} style={{ '--wire': (index * 7) % 17 } as CSSProperties}>
            <path d={d} pathLength={1} />
            <path d={d} pathLength={1} className="vault-pulse" />
            <circle cx={x} cy={y} r="1.5" />
          </g>
        )
      })}
    </svg>
  )
}

/** 德尔塔标志分三片沿中心轴拼合，上下光路随徽标一起让出表单。 */
function VaultEmblem() {
  return (
    <div className="vault-emblem" aria-hidden="true">
      <Filaments />
      <Filaments bottom />
      <svg className="vault-core" viewBox="-120 -120 240 240">
        {[0, 120, 240].map((angle, index) => (
          <g transform={`rotate(${angle})`} key={angle}>
            <g className="vault-facet" style={{ '--facet': index } as CSSProperties}>
              <path fill="currentColor" d="M0 -94 47 -12 36 -12 0 -75 -36 -12 -47 -12Z" />
              <path fill="#9bb7e5" d="M0 -65 30 -12 24 -12 0 -54 -24 -12 -30 -12Z" />
              <path stroke="currentColor" strokeWidth="2" fill="none"
                d="M0 -118V-101 M-10 -109V-90L-52 -18V-8 M10 -109V-90L52 -18V-8 M-21 -98V-85L-48 -39 M21 -98V-85L48 -39" />
              <path fill="currentColor" d="M-3 -111 0 -115 3 -111 3 -105 0 -101 -3 -105Z" />
              <path fill="none" stroke="#7897ca" d="M-57 -12V-20L-28 -70V-82 M57 -12V-20L28 -70V-82" />
            </g>
          </g>
        ))}
        <g className="vault-heart">
          <path d="M0 -35 30 17H-30Z" fill="#abceff" fillOpacity=".35" stroke="#fff" strokeWidth="2" />
          <path d="M0 -23 20 11H-20Z" fill="white" />
        </g>
      </svg>
    </div>
  )
}

export function VaultEntrance({ ready, setReady, children }: {
  ready: boolean
  setReady: (value: boolean) => void
  children: ReactNode
}) {
  return (
    <div className="vault-gate" data-intro={!ready} style={{ '--load': `${LOAD_MS}ms` } as CSSProperties}>
      <VaultEmblem />
      <div className="vault-login">{children}</div>
      {!ready && <VaultSplash setReady={setReady} />}
    </div>
  )
}
