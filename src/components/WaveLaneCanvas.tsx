import { useEffect, useRef } from 'react'

/**
 * Replicates Site 2 (Threatlane) `xc()` Hero & Page-Header Wave-Lane Telemetry Canvas
 * in International Klein Blue (`#002FA7` / `#3B6EFF` / `#EEF4FF`):
 * - Multi-sine horizontal wave threads with cursor quadratic repulsion (`at * at * 46`)
 * - Streaming luminous data packets along each lane
 * - Periodic anomaly pulses (`#FF5A3D`) intercepted at checkpoints with expanding Klein Blue
 *   target reticle rings + vertical lock crosshairs.
 */
export function WaveLaneCanvas({
  quiet = false,
  density = 1,
  className = '',
}: {
  quiet?: boolean
  density?: number
  className?: string
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const TWO_PI = Math.PI * 2
    const laneCount = quiet ? 5 : 6

    let width = 0
    let height = 0
    let dpr = 1
    let time = 0
    let rafId = 0
    let running = true

    const pointer = { x: -9999, y: -9999, tx: -9999, ty: -9999 }

    interface LaneDef {
      base: number
      a1: number
      a2: number
      f1: number
      f2: number
      p1: number
      p2: number
      s1: number
      s2: number
      weight: number
    }

    interface Packet {
      lane: number
      x: number
      v: number
      r: number
      hostile: boolean
      held: boolean
      life: number
      checkpoint: number
    }

    interface ReticleLock {
      x: number
      lane: number
      born: number
    }

    const lanes: LaneDef[] = []
    const packets: Packet[] = []
    const reticles: ReticleLock[] = []

    function laneY(index: number, x: number, t: number): number {
      const l = lanes[index]
      if (!l || width <= 0) return height * 0.5
      const q = x / width
      const env = Math.sin(q * Math.PI) * 0.85 + 0.15
      let y =
        l.base +
        Math.sin(q * l.f1 * TWO_PI + l.p1 + t * l.s1) * l.a1 * env +
        Math.sin(q * l.f2 * TWO_PI + l.p2 - t * l.s2) * l.a2 * env

      const dx = x - pointer.x
      const dy = y - pointer.y
      const distSq = dx * dx + dy * dy
      const radius = 210
      if (distSq < radius * radius) {
        const strength = 1 - Math.sqrt(distSq) / radius
        y += Math.sign(dy || 1) * strength * strength * 44
      }
      return y
    }

    function resize() {
      if (!canvas || !ctx) return
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      const rect = canvas.getBoundingClientRect()
      width = Math.max(1, rect.width)
      height = Math.max(1, rect.height)
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

      lanes.length = 0
      const startY = height * (quiet ? 0.26 : 0.18)
      const spanY = height * (quiet ? 0.48 : 0.64)
      for (let i = 0; i < laneCount; i++) {
        const frac = i / (laneCount - 1)
        lanes.push({
          base: startY + spanY * frac,
          a1: height * (0.045 + 0.026 * Math.sin(i * 1.7)),
          a2: height * 0.022,
          f1: 0.55 + 0.12 * Math.cos(i),
          f2: 1.28 + 0.2 * Math.sin(i * 2.3),
          p1: i * 0.55,
          p2: i * 1.1,
          s1: 0.13 + 0.02 * i,
          s2: 0.085,
          weight: i === Math.floor(laneCount / 2) ? 1.05 : 0.58 + 0.34 * Math.abs(Math.sin(i * 1.3)),
        })
      }
    }

    function spawnPacket(initialX = -20, allowAnomaly = !quiet) {
      const lane = (Math.random() * laneCount) | 0
      const hostile = allowAnomaly && Math.random() < 0.055
      packets.push({
        lane,
        x: initialX,
        v: (0.62 + Math.random() * 0.88) * Math.max(0.55, width / 1360) * 1.35,
        r: hostile ? 2.8 : 1.3 + Math.random() * 1.1,
        hostile,
        held: false,
        life: 1,
        checkpoint: width * (0.36 + Math.random() * 0.28),
      })
    }

    function drawLane(index: number, t: number) {
      if (!ctx) return
      const l = lanes[index]
      const stepX = Math.max(6, width / 170)
      const passes: { offset: number; color: string | null; lw: number }[] = [
        { offset: 2, color: 'rgba(0, 8, 28, 0.65)', lw: 4.5 * l.weight },
        { offset: -1, color: `rgba(0, 47, 167, ${(0.22 * l.weight).toFixed(3)})`, lw: 2.8 * l.weight },
        { offset: 0, color: null, lw: 1.15 * l.weight },
      ]

      for (const pass of passes) {
        ctx.beginPath()
        for (let x = -10; x <= width + 10; x += stepX) {
          const y = laneY(index, x, t) + pass.offset
          if (x === -10) ctx.moveTo(x, y)
          else ctx.lineTo(x, y)
        }
        if (pass.color) {
          ctx.strokeStyle = pass.color
        } else {
          const grad = ctx.createLinearGradient(0, 0, width, 0)
          grad.addColorStop(0, 'rgba(59, 110, 255, 0)')
          grad.addColorStop(0.18, `rgba(108, 150, 255, ${(0.26 * l.weight).toFixed(3)})`)
          grad.addColorStop(0.5, `rgba(158, 192, 255, ${(0.42 * l.weight).toFixed(3)})`)
          grad.addColorStop(0.82, `rgba(59, 110, 255, ${(0.26 * l.weight).toFixed(3)})`)
          grad.addColorStop(1, 'rgba(59, 110, 255, 0)')
          ctx.strokeStyle = grad
        }
        ctx.lineWidth = pass.lw
        ctx.stroke()
      }
    }

    function renderStatic() {
      if (!ctx) return
      ctx.clearRect(0, 0, width, height)
      for (let i = 0; i < laneCount; i++) drawLane(i, 0)
    }

    function tick() {
      if (!running || !ctx) return
      time += 1 / 60
      pointer.x += (pointer.tx - pointer.x) * 0.08
      pointer.y += (pointer.ty - pointer.y) * 0.08

      ctx.clearRect(0, 0, width, height)
      for (let i = 0; i < laneCount; i++) drawLane(i, time)

      if (Math.random() < 0.52 * density) spawnPacket()

      for (let i = packets.length - 1; i >= 0; i--) {
        const pkt = packets[i]
        if (pkt.hostile && !pkt.held && pkt.x >= pkt.checkpoint) {
          pkt.held = true
          reticles.push({ x: pkt.x, lane: pkt.lane, born: time })
        }
        if (pkt.held) {
          pkt.life -= 0.013
          pkt.x += pkt.v * 0.08
        } else {
          pkt.x += pkt.v * 2.15
        }
        if (pkt.x > width + 24 || pkt.life <= 0) {
          packets.splice(i, 1)
          continue
        }

        const y = laneY(pkt.lane, pkt.x, time)
        if (!pkt.held) {
          const tail = pkt.hostile ? 48 : 22 + pkt.r * 10
          const grad = ctx.createLinearGradient(pkt.x - tail, 0, pkt.x, 0)
          const rgb = pkt.hostile ? '255, 90, 61' : '158, 192, 255'
          grad.addColorStop(0, `rgba(${rgb}, 0)`)
          grad.addColorStop(1, `rgba(${rgb}, ${pkt.hostile ? 0.78 : 0.42})`)
          ctx.strokeStyle = grad
          ctx.lineWidth = pkt.r * 1.15
          ctx.beginPath()
          for (let s = 0; s <= 6; s++) {
            const sx = pkt.x - tail + (tail * s) / 6
            const sy = laneY(pkt.lane, sx, time)
            if (s === 0) ctx.moveTo(sx, sy)
            else ctx.lineTo(sx, sy)
          }
          ctx.stroke()
        }

        ctx.beginPath()
        ctx.arc(pkt.x, y, pkt.r, 0, TWO_PI)
        ctx.fillStyle = pkt.held
          ? `rgba(59, 110, 255, ${Math.max(0, pkt.life).toFixed(3)})`
          : pkt.hostile
            ? '#FF5A3D'
            : 'rgba(238, 244, 255, 0.9)'
        ctx.fill()
      }

      for (let i = reticles.length - 1; i >= 0; i--) {
        const ret = reticles[i]
        const age = time - ret.born
        if (age > 2.3) {
          reticles.splice(i, 1)
          continue
        }
        const y = laneY(ret.lane, ret.x, time)
        const expand = 1 - Math.pow(1 - Math.min(age / 1.55, 1), 3)
        ctx.beginPath()
        ctx.arc(ret.x, y, 6 + expand * 34, 0, TWO_PI)
        ctx.strokeStyle = `rgba(92, 142, 255, ${(0.68 * (1 - expand)).toFixed(3)})`
        ctx.lineWidth = 1.3
        ctx.stroke()

        ctx.beginPath()
        ctx.moveTo(ret.x, y - 18)
        ctx.lineTo(ret.x, y + 18)
        ctx.moveTo(ret.x - 18, y)
        ctx.lineTo(ret.x + 18, y)
        ctx.strokeStyle = `rgba(158, 192, 255, ${(0.52 * (1 - age / 2.3)).toFixed(3)})`
        ctx.lineWidth = 1
        ctx.stroke()
      }

      rafId = requestAnimationFrame(tick)
    }

    resize()
    if (reducedMotion) {
      renderStatic()
    } else {
      for (let i = 0; i < 65; i++) {
        spawnPacket(Math.random() * width * 0.92, false)
      }
      rafId = requestAnimationFrame(tick)
    }

    const ro = new ResizeObserver(() => {
      resize()
      if (reducedMotion) renderStatic()
    })
    ro.observe(canvas)

    const parent = canvas.parentElement
    const onMove = (ev: PointerEvent) => {
      const rect = canvas.getBoundingClientRect()
      pointer.tx = ev.clientX - rect.left
      pointer.ty = ev.clientY - rect.top
      if (pointer.x < -1000) {
        pointer.x = pointer.tx
        pointer.y = pointer.ty
      }
    }
    const onLeave = () => {
      pointer.tx = -9999
      pointer.ty = -9999
    }
    parent?.addEventListener('pointermove', onMove, { passive: true })
    parent?.addEventListener('pointerleave', onLeave)

    const io = new IntersectionObserver(([entry]) => {
      if (reducedMotion) return
      if (entry.isIntersecting && !running) {
        running = true
        rafId = requestAnimationFrame(tick)
      } else if (!entry.isIntersecting && running) {
        running = false
        cancelAnimationFrame(rafId)
      }
    })
    io.observe(canvas)

    return () => {
      running = false
      cancelAnimationFrame(rafId)
      ro.disconnect()
      io.disconnect()
      parent?.removeEventListener('pointermove', onMove)
      parent?.removeEventListener('pointerleave', onLeave)
    }
  }, [quiet, density])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 h-full w-full ${className}`}
    />
  )
}
