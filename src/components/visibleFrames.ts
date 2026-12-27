// Stop scheduling entirely while hidden. A resumed frame never includes time spent off screen.
export function visibleFrames(element: HTMLElement, render: (elapsed: number, resumed: boolean) => void) {
  let inView = false
  let disposed = false
  let frame: number | null = null
  let last: number | null = null

  function tick(now: number) {
    frame = null
    if (disposed || !inView || document.hidden) {
      last = null
      return
    }
    render(last === null ? 16 : Math.min(40, now - last), last === null)
    last = now
    sync()
  }

  function sync() {
    if (disposed || !inView || document.hidden) {
      if (frame !== null) cancelAnimationFrame(frame)
      frame = last = null
    } else if (frame === null) {
      frame = requestAnimationFrame(tick)
    }
  }

  const observer = new IntersectionObserver(entries => {
    inView = entries[entries.length - 1].isIntersecting
    sync()
  })
  observer.observe(element)
  document.addEventListener('visibilitychange', sync)
  return () => {
    disposed = true
    observer.disconnect()
    document.removeEventListener('visibilitychange', sync)
    sync()
  }
}
