import { useEffect, useRef } from 'react'

// A procedural 3D point sculpture, projected onto Canvas 2D.
// No remote assets, shaders, WebGL context or animation dependencies.
export function ParticleSculpture() {
  const ref = useRef(null)

  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext('2d')
    if (!ctx) return
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let width = 0, height = 0, frame = 0, visible = true, time = 0, previous = 0
    let x = 0, y = 0, targetX = 0, targetY = 0
    // Deterministic sampling avoids changing shape on resize or remount.
    const points = Array.from({ length: 1800 }, (_, i) => {
      const u = i * 2.399963229728653
      const v = i * .61803398875 % 1 * Math.PI * 2
      const r = .38 + .09 * Math.sin(u * 5)
      return [u, v, r]
    })

    function draw() {
      if (!width || !height) return
      ctx.clearRect(0, 0, width, height)
      const scale = Math.min(width, height) * .29
      const ax = .48 + y * .38
      const ay = time * .23 + x * .5
      const ca = Math.cos(ax), sa = Math.sin(ax), cb = Math.cos(ay), sb = Math.sin(ay)
      const projected = points.map(([u, v, r]) => {
        const wave = .055 * Math.sin(u * 3 + time * 1.4)
        const radius = 1 + (r + wave) * Math.cos(v)
        const px = radius * Math.cos(u), py = (r + wave) * Math.sin(v), pz = radius * Math.sin(u)
        const xx = px * cb - pz * sb, zz = px * sb + pz * cb
        const yy = py * ca - zz * sa, depth = py * sa + zz * ca
        const perspective = 4 / (4 - depth)
        return { x: width / 2 + xx * perspective * scale, y: height / 2 + yy * perspective * scale, depth, perspective }
      }).sort((a, b) => a.depth - b.depth)
      for (const p of projected) {
        const brightness = Math.max(0, Math.min(1, (p.depth + 1.5) / 3))
        ctx.fillStyle = brightness > .7 ? '#f4ffe7' : brightness > .38 ? '#d5ff78' : '#6e9350'
        ctx.globalAlpha = .16 + brightness * .78
        ctx.beginPath()
        ctx.arc(p.x, p.y, Math.max(.55, p.perspective * (.65 + brightness * .7)), 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.globalAlpha = 1
    }

    function tick(now) {
      frame = 0
      if (!visible || document.hidden || motion.matches) return
      const delta = previous ? Math.min(.05, (now - previous) / 1000) : 0
      previous = now
      time += delta
      x += (targetX - x) * .055
      y += (targetY - y) * .055
      draw()
      frame = requestAnimationFrame(tick)
    }
    function sync() {
      cancelAnimationFrame(frame)
      frame = 0
      previous = 0
      if (motion.matches) { x = 0; y = 0; time = 0; draw(); return }
      if (visible && !document.hidden) frame = requestAnimationFrame(tick)
    }
    function resize() {
      const rect = canvas.getBoundingClientRect()
      width = rect.width
      height = rect.height
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
      canvas.width = Math.max(1, Math.round(width * dpr))
      canvas.height = Math.max(1, Math.round(height * dpr))
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      draw()
    }
    function pointer(e) {
      const rect = canvas.getBoundingClientRect()
      targetX = (e.clientX - rect.left) / Math.max(rect.width, 1) * 2 - 1
      targetY = (e.clientY - rect.top) / Math.max(rect.height, 1) * 2 - 1
    }
    function reset() { targetX = 0; targetY = 0 }
    const sizeObserver = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null
    const observer = typeof IntersectionObserver !== 'undefined' ? new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync() }) : null
    sizeObserver?.observe(canvas)
    observer?.observe(canvas)
    window.addEventListener('resize', resize)
    canvas.addEventListener('pointermove', pointer)
    canvas.addEventListener('pointerleave', reset)
    motion.addEventListener('change', sync)
    document.addEventListener('visibilitychange', sync)
    resize()
    sync()
    return () => {
      cancelAnimationFrame(frame)
      observer?.disconnect()
      sizeObserver?.disconnect()
      window.removeEventListener('resize', resize)
      canvas.removeEventListener('pointermove', pointer)
      canvas.removeEventListener('pointerleave', reset)
      motion.removeEventListener('change', sync)
      document.removeEventListener('visibilitychange', sync)
    }
  }, [])

  return <div className="sculpture" aria-hidden="true">
    <div className="sculpture-grid" />
    <div className="sculpture-axis axis-x" /><div className="sculpture-axis axis-y" />
    <div className="sculpture-halo" />
    <canvas ref={ref} className="sculpture-canvas" />
    <div className="sculpture-label top-left"><span>FIG. 01</span><span>FORM / FIELD</span></div>
    <div className="sculpture-label bottom-right"><span>REALTIME / 3D</span><span>INTERACTIVE STUDY</span></div>
    <div className="sculpture-cross" />
  </div>
}

// Native scrolling; an unobtrusive progress line and one-shot reveals.
// Content is never hidden while waiting for JavaScript or intersection.
export function useExperienceMotion(contentVersion) {
  useEffect(() => {
    const root = document.querySelector('.portfolio')
    if (!root) return
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    let raf = 0
    const update = () => {
      raf = 0
      const max = document.documentElement.scrollHeight - window.innerHeight
      root.style.setProperty('--page-progress', String(max > 0 ? Math.max(0, Math.min(1, window.scrollY / max)) : 0))
    }
    const request = () => { if (!raf) raf = requestAnimationFrame(update) }
    window.addEventListener('scroll', request, { passive: true })
    window.addEventListener('resize', request)
    update()
    let observer
    if (!media.matches && typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(entries => {
        for (const entry of entries) if (entry.isIntersecting) {
          entry.target.classList.add('entered')
          observer.unobserve(entry.target)
        }
      }, { threshold: .12 })
      root.querySelectorAll('.section-heading, .project-card, .about-grid, .skill-card, .quote-card, .contact-grid').forEach(el => observer.observe(el))
    }
    return () => {
      cancelAnimationFrame(raf)
      observer?.disconnect()
      window.removeEventListener('scroll', request)
      window.removeEventListener('resize', request)
    }
  }, [contentVersion])
}
