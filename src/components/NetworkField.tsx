import { useEffect, useRef, type RefObject } from 'react'
import type { Employee } from '../domain/types.ts'
import { discipline } from '../domain/constellations.ts'

export type Anchor = { person: Employee; x: number; y: number; size: number }
export type Link = { a: number; b: number; label: string }
export type Camera = { yaw: number; tilt: number; zoom: number }
type Vector = { x: number; y: number; z: number }
type Projected = { x: number; y: number; scale: number }
type Props = {
  nodes: Anchor[]
  links: Link[]
  parent: RefObject<HTMLDivElement | null>
  camera: Camera
  paused: boolean
  active?: number
}

const pigments = ['78,112,247', '142,83,244', '0,178,217', '237,83,159']
const colors: Record<string, string> = {
  技术研发: pigments[0],
  产品设计: pigments[1],
  数据智能: pigments[2],
  业务运营: pigments[3],
}
const tau = Math.PI * 2
const baseTilt = 0.62
const clamp = (v: number) => Math.min(1, Math.max(0, v))

// A shallow 3D field with several density bands. Only the named anchors represent
// employees. The fine mesh behind them gives motion and depth without extra profiles.
function makeField(n: number) {
  let seed = 321
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const gaussian = () => random() + random() + random() + random() - 2
  return Array.from({ length: n }, (_, i) => {
    const angle = random() * tau
    const r = 0.036 + random() ** 0.76 * 0.79
    const x = Math.cos(angle) * r,
      z = Math.sin(angle) * r
    const plane = Math.sin(9 * x + 1.2 + z * 4) * 0.15 + Math.cos(14 * z - x * 7) * 0.075
    const y = plane + gaussian() * (i % 4 === 0 ? 0.68 : 0.22)
    const color = pigments[Math.floor(random() * 4)]
    return { x, y, z, color, phase: angle * 4, weight: random() ** 4, network: i % 4 !== 0 }
  })
}

// Map an initial screen position into the same coordinate system as the point cloud.
function lift(node: Anchor): Vector {
  const z = (node.y / 100 - 0.5) * 0.95
  const scale = 1 / (1 - z * 0.72)
  return {
    x: (node.x / 100 - 0.5) / scale,
    y: ((node.y / 100 - 0.5) / scale - z * Math.sin(baseTilt) * 1.3) / Math.cos(baseTilt),
    z,
  }
}

export function NetworkField(props: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const latest = useRef(props)
  const refresh = useRef(() => {})
  useEffect(() => {
    latest.current = props
    refresh.current()
  }, [props])
  useEffect(() => {
    const surface = canvas.current!
    const parent = latest.current.parent.current!
    const ctx = surface.getContext('2d')!
    let field = makeField(0)
    let w = 0,
      h = 0,
      offset = 0,
      pixelRatio = 1
    let frame = 0,
      last = 0,
      seconds = 0,
      visible = true,
      mouseX = 0,
      mouseY = 0,
      drift = 0,
      bank = 0
    const running = () => visible && !document.hidden && !latest.current.paused
    function draw() {
      const { nodes, links, camera, active } = latest.current
      ctx.clearRect(0, 0, w, h + offset + 110)
      const yaw = camera.yaw + drift,
        tilt = camera.tilt + bank + baseTilt
      const C = Math.cos(yaw),
        S = Math.sin(yaw),
        Ct = Math.cos(tilt),
        St = Math.sin(tilt)
      const project = (p: Vector, dy = 0): Projected => {
        const X = p.x * C - p.z * S,
          Z = p.x * S + p.z * C
        const scale = camera.zoom / (1 - Z * 0.72)
        return {
          x: w * (0.5 + X * scale),
          y: offset + h * (0.5 + ((p.y + dy) * Ct + Z * St * 1.3) * scale),
          scale,
        }
      }
      const projected = field.map((p) => project(p, 0.042 * Math.sin(seconds * 0.5 + p.phase)))
      function line(a: Projected, b: Projected, color: string, alpha: number, size: number) {
        ctx.beginPath()
        ctx.moveTo(a.x, a.y)
        ctx.lineTo(b.x, b.y)
        ctx.lineWidth = size
        ctx.strokeStyle = 'rgba(' + color + ',' + alpha + ')'
        ctx.stroke()
      }
      const radius = Math.min(143, Math.max(71, w * 0.085)) * Math.sqrt(camera.zoom)
      // Spatial bins avoid a full pairwise distance scan for the decorative mesh.
      const bins = new Map<number, number[]>()
      const nearest = nodes.map(() => [] as { index: number; d: number }[])
      const positions = nodes.map((node) => project(lift(node)))
      const dim = active === undefined ? 1 : 0.32
      for (let i = 0; i < field.length; i++) {
        const p = field[i],
          a = projected[i]
        if (a.x < -radius || a.x > w + radius || a.y < 0 || a.y > h + offset + 90) continue
        const fade =
          clamp((a.y - offset + h * 0.72) / (h * 0.8)) *
          (1 - 0.5 * clamp((a.y - offset - h * 0.91) / 90))
        if (!fade) continue
        if (p.network) {
          const key = Math.floor(a.x / radius) + Math.floor(a.y / radius) * 512
          let connections = 0
          for (let row = -512; row <= 512; row += 512) {
            for (let cell = key + row - 1; cell <= key + row + 1; cell++) {
              const items = bins.get(cell)
              if (!items || connections >= 5) continue
              for (const j of items) {
                const b = projected[j]
                const d = Math.hypot(b.x - a.x, b.y - a.y) / radius
                if (d >= 1 || Math.abs(a.scale - b.scale) > 0.36) continue
                line(a, b, p.color, (1 - d) * 0.33 * dim * fade, 0.72)
                if (++connections >= 5) break
              }
            }
          }
          if (!bins.has(key)) bins.set(key, [])
          bins.get(key)!.push(i)
          positions.forEach((pos, k) => {
            const d = (pos.x - a.x) ** 2 + (pos.y - a.y) ** 2
            if (d < radius * radius * 1.6) nearest[k].push({ index: i, d })
          })
        }
        const size = (0.55 + p.weight * 2.6) * Math.min(1.9, a.scale)
        ctx.fillStyle =
          'rgba(' + p.color + ',' + Math.min(1, fade * (0.34 + p.weight * 0.62) * dim) + ')'
        ctx.beginPath()
        ctx.arc(a.x, a.y, size, 0, tau)
        ctx.fill()
        if (size > 2.1) {
          ctx.fillStyle = 'rgba(' + p.color + ',' + 0.095 * fade * dim + ')'
          ctx.beginPath()
          ctx.arc(a.x, a.y, size * 2.45, 0, tau)
          ctx.fill()
        }
      }
      positions.forEach((pos, k) => {
        const node = nodes[k]
        const color = colors[discipline(node.person)]
        for (const { index } of nearest[k].sort((a, b) => a.d - b.d).slice(0, 7)) {
          line(pos, projected[index], color, 0.22 * dim, 0.85)
        }
      })
      for (const { a, b } of links) {
        const p = positions[a],
          q = positions[b]
        const highlighted = active !== undefined && (a === active || b === active)
        if (active !== undefined && !highlighted) continue
        const color = colors[discipline(nodes[a].person)]
        line(p, q, color, highlighted ? 0.77 : 0.32, highlighted ? 1.65 : 1.02)
        const t = (seconds * 0.085 + a * 0.167 + b * 0.38) % 1
        ctx.fillStyle = 'rgba(' + color + ',' + (highlighted ? 0.97 : 0.6) + ')'
        ctx.beginPath()
        ctx.arc(p.x + (q.x - p.x) * t, p.y + (q.y - p.y) * t, highlighted ? 3 : 1.75, 0, tau)
        ctx.fill()
      }
      // Move keyboard-accessible DOM targets with the projected anchors.
      const buttons = parent.querySelectorAll<HTMLElement>('.person-node')
      const occupied: { x: number; y: number }[] = []
      const order = nodes
        .map((_, i) => i)
        .sort((a, b) => Number(b === active) - Number(a === active) || nodes[b].size - nodes[a].size)
      for (const i of order) {
        const el = buttons[i]
        if (!el) continue
        const { x, y, scale } = positions[i],
          py = y - offset
        el.style.transform = 'translate3d(' + x + 'px,' + py + 'px,0)'
        el.style.setProperty('--depth', String(Math.max(0.77, Math.min(1.26, scale))))
        el.classList.toggle('flip', x > w - 122)
        el.classList.toggle('below', py < 112)
        const offscreen = x < 10 || x > w - 10 || py < 8 || py > h - 5
        el.hidden = offscreen
        if (offscreen) continue
        const crowded = occupied.some((p) => Math.abs(x - p.x) < 104 && Math.abs(py - p.y) < 35)
        const labeled =
          (!crowded && nodes[i].size > 0) || active === i || (!crowded && camera.zoom > 1.18)
        el.classList.toggle('unlabeled', !labeled)
        if (labeled) occupied.push({ x, y: py })
      }
    }
    function tick(now: number) {
      if (!running()) return
      if (now - last >= 1000 / 31) {
        const dt = Math.min((now - last) / 1000, 0.08)
        last = now
        if (latest.current.active === undefined) {
          seconds += dt
          drift += (Math.sin(seconds * 0.18) * 0.042 + mouseX * 0.058 - drift) * 0.063
          bank += (Math.sin(seconds * 0.28) * 0.022 + mouseY * 0.09 - bank) * 0.063
          draw()
        }
      }
      frame = requestAnimationFrame(tick)
    }
    function update() {
      cancelAnimationFrame(frame)
      if (!visible || document.hidden) return
      draw()
      if (running()) frame = requestAnimationFrame(tick)
    }
    function resize() {
      w = parent.clientWidth
      h = parent.clientHeight
      offset = parent.offsetTop
      pixelRatio = Math.min(devicePixelRatio, 2)
      surface.width = w * pixelRatio
      surface.height = (h + offset + 110) * pixelRatio
      surface.style.top = -offset + 'px'
      surface.style.height = h + offset + 110 + 'px'
      ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)
      field = makeField(Math.min(1150, Math.max(320, Math.round(w * 0.68))) * Math.min(1, h / 300))
      update()
    }
    function look(e: MouseEvent) {
      const box = parent.getBoundingClientRect()
      mouseX = e.clientX / w - 0.5
      mouseY = (e.clientY - box.top) / h - 0.5
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      update()
    })
    observer.observe(parent)
    const resizeObserver = new ResizeObserver(resize)
    resizeObserver.observe(parent)
    refresh.current = update
    resize()
    parent.addEventListener('mousemove', look)
    document.addEventListener('visibilitychange', update)
    return () => {
      observer.disconnect()
      resizeObserver.disconnect()
      cancelAnimationFrame(frame)
      parent.removeEventListener('mousemove', look)
      document.removeEventListener('visibilitychange', update)
    }
  }, [])
  return <canvas className="network-field" aria-hidden="true" ref={canvas} />
}

// Keep the same visual language on compact search pages without running animation.
export function NetworkBackdrop() {
  const parent = useRef<HTMLDivElement>(null)
  return (
    <div ref={parent} aria-hidden="true" className="network-backdrop">
      <NetworkField parent={parent} paused nodes={[]} links={[]} camera={{ yaw: 0, tilt: 0, zoom: 1 }} />
    </div>
  )
}
