import { motion } from 'framer-motion'
import { Minus, Plus, RotateCcw, Share2 } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

const W = 500
/** 较矮的画布，侧栏里少占纵向空间，多留给 Talent Card */
const H = 268
const NEBULA_HUES = [258, 189, 330]

const MIN_SCALE = 0.45
const MAX_SCALE = 3.8

/** @param {React.RefObject<SVGSVGElement | null>} svgRef */
function clientToSvg(svgRef, clientX, clientY) {
  const el = svgRef.current
  if (!el) return { x: W / 2, y: H / 2 }
  const rect = el.getBoundingClientRect()
  const x = ((clientX - rect.left) / rect.width) * W
  const y = ((clientY - rect.top) / rect.height) * H
  return { x, y }
}

function layoutGraph(network, seed) {
  const cx = W / 2
  const cy = H / 2
  const n = Math.max(network.length, 1)

  const nodes = network.map((node, i) => {
    const jitter = (((seed + i * 29) % 100) / 1000) * 1.4 - 0.07
    const angle = (i / n) * Math.PI * 2 - Math.PI / 2 + jitter
    const r = 89 + ((seed * 11 + i * 19) % 12) * 0.4
    const x = cx + Math.cos(angle) * r * 1.86
    const y = cy + Math.sin(angle) * r
    const hue = NEBULA_HUES[i % NEBULA_HUES.length]
    const major = i % 4 === 0 || (node.weight ?? 50) > 75
    const nodeR = major ? 6 : 5
    return { ...node, x, y, hue, nodeR, angle, major }
  })

  const satEdges = []
  for (let i = 0; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
      const dx = nodes[i].x - nodes[j].x
      const dy = nodes[i].y - nodes[j].y
      const d = Math.hypot(dx, dy)
      if (d < 118 && d > 28 && (i + j + seed) % 3 === 0) {
        satEdges.push({ a: nodes[i], b: nodes[j], hue: nodes[i].hue })
      }
    }
  }
  if (satEdges.length > 6) satEdges.splice(6)

  return { cx, cy, nodes, satEdges }
}

/**
 * @param {{ network: object[], centerName: string, seed?: number }} props
 */
export default function WorkNetwork({ network, centerName, seed = 0 }) {
  const graph = useMemo(() => layoutGraph(network, seed), [network, seed])

  const svgRef = useRef(null)
  const [{ pan, scale }, setView] = useState({ pan: { x: 0, y: 0 }, scale: 1 })
  const dragRef = useRef({ active: false, pid: 0 })

  const resetView = useCallback(() => setView({ pan: { x: 0, y: 0 }, scale: 1 }), [])
  const zoom = useCallback((factor, point = { x: W / 2, y: H / 2 }) => {
    setView(({ pan, scale }) => {
      const next = Math.min(MAX_SCALE, Math.max(MIN_SCALE, scale * factor))
      const dx = point.x - W / 2,
        dy = point.y - H / 2
      return {
        scale: next,
        pan: { x: dx - (next / scale) * (dx - pan.x), y: dy - (next / scale) * (dy - pan.y) },
      }
    })
  }, [])

  const onWheel = useCallback(
    (e) => {
      e.preventDefault()
      zoom(e.deltaY > 0 ? 0.9 : 1.1, clientToSvg(svgRef, e.clientX, e.clientY))
    },
    [zoom],
  )

  useEffect(() => {
    const el = svgRef.current
    if (!el) return
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [onWheel])

  useEffect(resetView, [seed, resetView])

  const onPointerDown = useCallback((e) => {
    if (e.button !== 0) return
    e.currentTarget.setPointerCapture(e.pointerId)
    dragRef.current = { active: true, pid: e.pointerId }
  }, [])

  const onPointerMove = useCallback((e) => {
    if (!dragRef.current.active || e.pointerId !== dragRef.current.pid) return
    const el = svgRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const dx = (e.movementX / rect.width) * W
    const dy = (e.movementY / rect.height) * H
    setView(({ pan, scale }) => ({ scale, pan: { x: pan.x + dx, y: pan.y + dy } }))
  }, [])

  const onPointerUp = useCallback((e) => {
    if (e.pointerId !== dragRef.current.pid) return
    dragRef.current.active = false
    try {
      e.currentTarget.releasePointerCapture(e.pointerId)
    } catch {
      /* ignore */
    }
  }, [])

  const gTransform = `translate(${pan.x}, ${pan.y}) translate(${W / 2}, ${H / 2}) scale(${scale}) translate(${-W / 2}, ${-H / 2})`

  if (!network?.length) return null

  const uid = 'wn-' + seed
  return (
    <section className="work">
      <header>
        <h3>
          <Share2 />
          工作网络
        </h3>
        <div>
          <button
            className="icon"
            aria-label="缩小工作网络"
            disabled={scale <= MIN_SCALE}
            onClick={() => zoom(1 / 1.2)}
          >
            <Minus />
          </button>
          <button
            className="icon"
            aria-label="放大工作网络"
            disabled={scale >= MAX_SCALE}
            onClick={() => zoom(1.2)}
          >
            <Plus />
          </button>
          <button className="icon" aria-label="复位工作网络" onClick={resetView}>
            <RotateCcw />
          </button>
        </div>
      </header>
      <motion.svg
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        ref={svgRef}
        viewBox={'0 0 ' + W + ' ' + H}
        role="img"
        aria-label={centerName + ' 的工作网络，可滚轮缩放、拖拽平移'}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        <defs>
          <linearGradient id={uid} x1="0" y1="0" x2="1" y2="1">
            <stop stopColor="#29acf9" />
            <stop offset=".53" stopColor="#5465f5" />
            <stop offset="1" stopColor="#9762ff" />
          </linearGradient>
        </defs>
        <g transform={gTransform}>
          {graph.satEdges.map(({ a, b }, i) => (
            <line
              key={i}
              x1={a.x}
              y1={a.y}
              x2={b.x}
              y2={b.y}
              stroke="var(--accent)"
              opacity=".22"
              strokeDasharray="4 4"
            />
          ))}
          {graph.nodes.map((n) => (
            <g key={n.id} style={{ color: 'hsl(' + n.hue + ',85%,61%)' }}>
              <line
                x1={graph.cx}
                y1={graph.cy}
                x2={n.x}
                y2={n.y}
                stroke="currentColor"
                strokeWidth="1.4"
                opacity=".49"
              />
              <circle cx={n.x} cy={n.y} r={n.nodeR + 6} fill="currentColor" fillOpacity=".12" />
              <circle
                cx={n.x}
                cy={n.y}
                r={n.nodeR}
                stroke="var(--paper)"
                strokeWidth="1.5"
                fill="currentColor"
              />
            </g>
          ))}
          {graph.nodes.map((n) => {
            const dx = Math.abs(n.x - graph.cx) < 50 ? 53 : n.x < graph.cx ? -42 : 42
            return (
              <g key={n.id} transform={'translate(' + (n.x + dx) + ' ' + n.y + ')'} textAnchor="middle">
                <title>
                  {n.org} · {n.relation}
                </title>
                <text y="-3" fill="var(--ink)" fontSize="15" fontWeight="650">
                  {n.name}
                </text>
                <text y="15" fill="var(--muted)" fontSize="13">
                  {n.relation}
                </text>
              </g>
            )
          })}
          <g transform={'translate(' + graph.cx + ' ' + graph.cy + ')'}>
            <circle r="45" stroke="var(--accent)" strokeOpacity=".25" fill="none" />
            <circle r="38" fill="var(--accent)" opacity=".14" />
            <circle r="31" fill={'url(#' + uid + ')'} stroke="var(--paper)" strokeWidth="2" />
            <text textAnchor="middle" y="5" fill="white" fontSize="14" fontWeight="700">
              {centerName}
            </text>
          </g>
        </g>
      </motion.svg>
    </section>
  )
}
