import { useEffect, useRef, useState } from 'react'

// The initial projection leaves open space around the search box. Each employee
// has a single accessible target in the same rotating 3D field as the mesh.
const desktop = [
  [0.235, 0.28, 0.16],
  [0.464, 0.56, -0.12],
  [0.718, 0.31, 0.06],
  [0.84, 0.59, 0.2],
  [0.113, 0.58, -0.24],
  [0.61, 0.69, 0.31],
  [0.338, 0.7, 0.28],
  [0.91, 0.12, -0.17],
  [0.055, 0.077, 0.19],
  [0.558, 0.3, -0.12],
  [0.373, 0.25, -0.08],
]
const mobile = [
  [0.18, 0.23, -0.11],
  [0.37, 0.54, 0.14],
  [0.81, 0.41, 0.14],
  [0.84, 0.7, 0.07],
  [0.1, 0.66, -0.18],
  [0.64, 0.59, 0.26],
  [0.42, 0.78, 0.1],
  [0.92, 0.13, 0.04],
  [0.09, 0.43, 0.15],
  [0.6, 0.28, -0.21],
  [0.4, 0.12, -0.28],
]
const hues = [196, 208, 222, 236, 254, 269, 285, 309, 326]
const tau = Math.PI * 2
const limit = (x, min, max) => Math.max(min, Math.min(max, x))
const lens = 0.49
const tilt = 0.64
const depth = 1.14
const layerTop = 180

function makeScene(width, height, people) {
  const compact = width < 680
  let seed = 1474
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const scatter = () => rand() + rand() + rand() - 1.5
  const hue = (x) => hues[limit(Math.floor((x + 0.53) * 8 + scatter() * 2.4), 0, hues.length - 1)]
  const points = []
  const nodes = people.map((person, i) => {
    const [u, v, z] = (compact ? mobile : desktop)[i] ?? [
      0.1 + rand() * 0.8,
      0.12 + rand() * 0.63,
      rand() * 0.6 - 0.3,
    ]
    const x = (u - 0.5) * (1 - lens * z)
    const y = ((v - 0.5) * (1 - lens * z) - Math.sin(tilt) * z * depth) / Math.cos(tilt)
    return { x, y, z, hue: hue(x), person }
  })
  const n = limit(Math.round(width * 0.5), 195, 1050)
  function surface(u, t, layer) {
    // Fold two bands of particles around the name anchors. The different
    // depths create parallax when orbiting through the network.
    const v =
      layer === 0
        ? 0.44 + 0.18 * Math.sin(11 * u + 0.44 + t * 1.32) + 0.115 * Math.cos(6 * u - 0.65) + 0.07 * t
        : 0.46 + 0.21 * Math.cos(10 * u + 0.4 + t * 1.55) - 0.12 * Math.cos(5 * u) + 0.065 * t
    const z = (layer === 0 ? 0.03 : -0.23) + 0.13 * Math.sin(8 * u + t * 1.4) + t * 0.155
    const x = u * (1 - lens * z)
    const y = ((v - 0.5) * (1 - lens * z) - Math.sin(tilt) * z * depth) / Math.cos(tilt)
    return { x, y, z }
  }
  const strands = []
  const count = compact ? 13 : 22
  for (let band = 0; band < 2; band++) {
    for (let row = 0; row < count; row++) {
      const line = []
      const steps = compact ? 61 : 126
      const t = (row / (count - 1)) * 2 - 1
      for (let i = 0; i <= steps; i++) {
        const u = (i / steps - 0.5) * 1.47
        const p = surface(u, t, band)
        line.push({
          ...p,
          seed: rand(),
          hue: hues[limit(Math.floor((u + 0.54) * 8 + band), 0, hues.length - 1)],
        })
      }
      strands.push(line)
    }
  }
  for (let i = 0; i < n; i++) {
    const u = (rand() - 0.5) * 1.44
    const p = surface(u, scatter() * 1.55, i % 2)
    p.y += scatter() * 0.25
    p.z += scatter() * 0.26
    points.push({ ...p, hue: hue(u), size: rand() ** 4, phase: rand() * tau })
  }
  const dust = Array.from({ length: Math.round(n * 1.8) }, () => {
    const x = (rand() - 0.5) * 1.62
    return {
      x,
      y: scatter() * 0.86 - 0.1,
      z: scatter() * 0.86,
      hue: hue(x),
      size: rand() ** 7,
      phase: rand() * tau,
    }
  })
  // Establish local neighbours once in object space. The links stay attached
  // while the camera moves, without testing every pair on each frame.
  const edges = []
  function link(p, idx) {
    const near = []
    const span = compact ? 85 : 145
    for (let j = 0; j < points.length; j++) {
      if (j === idx) continue
      const q = points[j]
      const d =
        ((q.x - p.x) * width) ** 2 +
        ((q.y - p.y) * height * 0.72) ** 2 +
        ((q.z - p.z) * height * 0.74) ** 2
      if (d < span ** 2 || p.person) near.push({ d, j })
    }
    near.sort((a, b) => a.d - b.d)
    near.slice(0, p.person ? 7 : 6).forEach(({ j, d }, rank) => {
      if (!p.person && idx > j && rank > 1) return
      edges.push({ a: p, b: points[j], weight: limit(1 - Math.sqrt(d) / (span * 1.35), 0.21, 0.9) })
    })
  }
  points.forEach(link)
  nodes.forEach((p) => link(p, -1))
  // Draw the mesh in batches with shared stroke styles.
  const groups = new Map()
  for (const edge of edges) {
    const { a, weight } = edge
    const opacity = a.person ? 0.27 : Math.round(weight * 5) * 0.055
    const key = a.hue + '-' + opacity + '-' + (a.person?.id ?? 0)
    if (!groups.has(key)) groups.set(key, { node: a, opacity, segments: [] })
    groups.get(key).segments.push(edge)
  }
  return { points, dust, groups, nodes, strands }
}

export default function NebulaCanvas({ employees, paused, dark, onTalentClick }) {
  const field = useRef(null)
  const canvas = useRef(null)
  const [focus, setFocus] = useState(null)
  const scene = useRef(null)
  useEffect(() => {
    const root = field.current
    const surface = canvas.current
    const ctx = surface.getContext('2d')
    const targets = Array.from(root.querySelectorAll('button'))
    if (!ctx) {
      root.classList.add('no-canvas')
      return
    }
    const state = { dark, paused, focus }
    let width,
      height,
      model,
      frame,
      last = 0,
      time = 0
    let yaw = 0,
      pitch = 0,
      mouseX = 0,
      mouseY = 0,
      rx = 0,
      ry = 0,
      grip = null
    function draw() {
      const a = yaw + rx,
        b = tilt + pitch + ry
      const ca = Math.cos(a),
        sa = Math.sin(a),
        cb = Math.cos(b),
        sb = Math.sin(b)
      function project(p) {
        const z = p.z * ca + p.x * sa
        const x = p.x * ca - p.z * sa
        const f = 1 / (1 - lens * z)
        const flow =
          0.022 * Math.sin(p.x * 10 + time * 0.46 + p.z * 3) + 0.012 * Math.sin(time * 0.71 + p.z * 8)
        p.u = width * (0.5 + x * f)
        p.v = layerTop + height * (0.5 + ((p.y + flow) * cb + z * sb * depth) * f)
        p.f = f
        p.visible = p.u > -60 && p.u < width + 60 && p.v > 0 && p.v < height + layerTop + 60
      }
      const { points, dust, groups, nodes, strands } = model
      ctx.clearRect(0, 0, width, height + layerTop)
      nodes.forEach(project)
      points.forEach(project)
      dust.forEach(project)
      const tint = (p, alpha, light = 55) =>
        'hsla(' + p.hue + ',92%,' + (state.dark ? light + 14 : light) + '%,' + alpha + ')'
      const dots = new Map()
      function dot(p, r, alpha, light) {
        const key = p.hue * 1000 + light * 10 + Math.round(alpha * 9)
        if (!dots.has(key)) dots.set(key, { path: new Path2D(), fill: tint(p, alpha, light) })
        const path = dots.get(key).path
        path.moveTo(p.u + r, p.v)
        path.arc(p.u, p.v, r, 0, tau)
      }
      const wash = ctx.createLinearGradient(0, 0, width, 0)
      hues.forEach((h, i) => wash.addColorStop(i / (hues.length - 1), tint({ hue: h }, 0.15, 61)))
      ctx.strokeStyle = wash
      ctx.lineWidth = 0.7
      for (const line of strands) {
        ctx.beginPath()
        for (const p of line) {
          project(p)
          ctx.lineTo(p.u, p.v)
          if (p.visible && p.seed < 0.5) dot(p, p.f * (0.54 + p.seed), 0.49, 61)
        }
        ctx.stroke()
      }
      for (const { node, segments, opacity } of groups.values()) {
        const selected = node.person && state.focus === node.person.id
        ctx.strokeStyle = tint(node, selected ? 0.74 : opacity, 59)
        ctx.lineWidth = selected ? 1.45 : node.person ? 1 : 0.78
        ctx.beginPath()
        for (const { a, b } of segments) {
          if (!a.visible && !b.visible) continue
          ctx.moveTo(a.u, a.v)
          ctx.lineTo(b.u, b.v)
        }
        ctx.stroke()
      }
      for (const p of dust) {
        if (!p.visible) continue
        const intensity = 0.56 + 0.19 * Math.sin(p.phase + time * 0.7)
        const r = (0.55 + p.size * 1.7) * p.f
        dot(p, r, intensity, 63)
        if (r > 2) dot(p, r * 2.65, 0.085, 65)
      }
      for (const p of points) {
        if (!p.visible) continue
        const r = (0.75 + p.size * 2.6) * p.f
        if (r > 1.9) dot(p, r * 2.65, 0.105, 60)
        dot(p, r, limit(0.6 * p.f + p.size * 0.33, 0.38, 1), 55)
      }
      for (const { path, fill } of dots.values()) {
        ctx.fillStyle = fill
        ctx.fill(path)
      }
      const labels = []
      const order = nodes.map((_, i) => i)
      if (state.focus != null)
        order.sort(
          (a, b) =>
            Number(nodes[b].person.id === state.focus) - Number(nodes[a].person.id === state.focus),
        )
      for (const i of order) {
        const p = nodes[i],
          el = targets[i],
          y = p.v - layerTop
        const active = p.person.id === state.focus
        const hidden = p.u < 13 || p.u > width - 13 || y < 0 || y > height - 34
        if (hidden !== el.hidden) el.hidden = hidden
        if (el.hidden) continue
        const flip = p.u > width - 108
        const cx = p.u + (flip ? -42 : 42)
        const overlap = labels.some(
          ([x, py]) => Math.abs(x - cx) < (width < 680 ? 74 : 102) && Math.abs(py - y) < 35,
        )
        const named = active || (!overlap && i < (width < 680 ? 5 : 8))
        if (named) labels.push([cx, y])
        el.style.transform = 'translate3d(' + p.u + 'px,' + y + 'px,0)'
        if (el.style.getPropertyValue('--tone') !== String(p.hue)) el.style.setProperty('--tone', p.hue)
        el.classList.toggle('flip', flip)
        el.classList.toggle('unnamed', !named)
        el.classList.toggle('below', y < 76)
        el.classList.toggle('right', p.u > width - 212)
      }
    }
    function moving() {
      return !state.paused && !document.hidden && state.focus === null
    }
    function tick(now) {
      if (!moving()) return
      if (now - last >= 1000 / 31) {
        time += Math.min((now - last) / 1000, 0.07)
        last = now
        rx += (mouseX + 0.044 * Math.sin(time * 0.2) - rx) * 0.06
        ry += (mouseY + 0.045 * Math.sin(time * 0.27) - ry) * 0.06
        draw()
      }
      frame = requestAnimationFrame(tick)
    }
    function update(next) {
      if (next) Object.assign(state, next)
      cancelAnimationFrame(frame)
      draw()
      if (moving()) frame = requestAnimationFrame(tick)
    }
    function resize() {
      width = root.clientWidth
      height = root.clientHeight
      const ratio = Math.min(devicePixelRatio, 2)
      surface.width = width * ratio
      surface.height = (height + layerTop) * ratio
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
      model = makeScene(width, height, employees)
      update()
    }
    function start(e) {
      if (e.button !== 0 || e.target.closest('button')) return
      grip = { id: e.pointerId, x: e.clientX, y: e.clientY, yaw, pitch }
      root.setPointerCapture(e.pointerId)
    }
    function move(e) {
      if (grip && grip.id === e.pointerId) {
        yaw = grip.yaw + (e.clientX - grip.x) * 0.004
        pitch = limit(grip.pitch - (e.clientY - grip.y) * 0.004, -0.72, 0.84)
        update()
      } else if (!grip && e.pointerType === 'mouse') {
        mouseX = (e.clientX / width - 0.5) * 0.09
        mouseY = (e.clientY / innerHeight - 0.5) * 0.12
      }
    }
    const end = () => {
      grip = null
    }
    const visibility = () => update()
    const observer = new ResizeObserver(resize)
    observer.observe(root)
    resize()
    scene.current = update
    root.addEventListener('pointerdown', start)
    root.addEventListener('lostpointercapture', end)
    window.addEventListener('pointermove', move)
    document.addEventListener('visibilitychange', visibility)
    return () => {
      scene.current = null
      cancelAnimationFrame(frame)
      observer.disconnect()
      root.removeEventListener('pointerdown', start)
      root.removeEventListener('lostpointercapture', end)
      window.removeEventListener('pointermove', move)
      document.removeEventListener('visibilitychange', visibility)
    }
  }, [employees])
  useEffect(() => scene.current?.({ dark, paused, focus }), [dark, paused, focus])
  return (
    <section ref={field} className="nebula" aria-label="人才星云">
      <canvas aria-hidden="true" ref={canvas} style={{ top: -layerTop }} />
      {employees.map((emp) => (
        <button
          key={emp.id}
          aria-label={'查看' + emp.name + '的档案'}
          className="talent-node"
          onPointerEnter={(e) => {
            if (e.pointerType === 'mouse') setFocus(emp.id)
          }}
          onPointerLeave={() => setFocus(null)}
          onBlur={() => setFocus(null)}
          onFocus={(e) => {
            if (e.currentTarget.matches(':focus-visible')) setFocus(emp.id)
          }}
          onClick={() => {
            setFocus(null)
            onTalentClick(emp)
          }}
        >
          <i />
          <span>{emp.name}</span>
          {focus === emp.id && (
            <strong>
              {emp.bu_cname.replace(/^\w+-/, '')} · {emp.level} 级
            </strong>
          )}
        </button>
      ))}
    </section>
  )
}
