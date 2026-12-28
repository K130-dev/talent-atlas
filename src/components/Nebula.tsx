import { useCompact } from './useCompact.ts'
import { useMemo, useRef, useState, type PointerEvent } from 'react'
import { ChevronDown, LocateFixed, Minus, Pause, Play, Plus } from 'lucide-react'
import { collaboration, commonGround, discipline, type NetworkMode } from '../domain/constellations.ts'
import type { Employee, Hit, Search } from '../domain/types.ts'
import { Portrait } from './Shared.tsx'
import { NetworkModes } from './Connections.tsx'
import { NetworkField, type Anchor, type Link } from './NetworkField.tsx'

type VisibleHit = Hit & { person: Employee }
type Slot = [x: number, y: number, size: number]

// Projection at rest. Nearby anchors belong to related clusters. A size of zero
// means the name appears on focus or zoom, so smaller displays stay readable.
const wide: Slot[] = [
  [26, 49, 16],
  [72, 44, 16],
  [52, 26, 15],
  [36, 81, 13],
  [31, 14, 11],
  [11, 27, 13],
  [83, 76, 12],
  [61, 83, 14],
  [42, 44, 0],
  [53, 59, 13],
  [14, 78, 11],
  [66, 16, 0],
  [7, 57, 0],
  [88, 24, 11],
]
const narrow: Slot[] = [
  [20, 43, 14],
  [67, 43, 14],
  [46, 19, 13],
  [35, 78, 12],
  [27, 11, 0],
  [11, 19, 10],
  [84, 72, 0],
  [62, 86, 12],
  [38, 54, 0],
  [55, 66, 0],
  [11, 77, 10],
  [71, 19, 0],
  [6, 55, 0],
  [89, 32, 10],
]
const compact: Slot[][] = [
  [],
  [[50, 47, 19]],
  [
    [31, 58, 17],
    [65, 34, 17],
  ],
  [
    [21, 48, 17],
    [53, 24, 16],
    [73, 68, 16],
  ],
  [
    [20, 41, 16],
    [45, 21, 16],
    [71, 43, 16],
    [43, 76, 16],
  ],
]
const origin = { yaw: 0, tilt: 0, zoom: 1 }
const clampTilt = (value: number) => Math.max(-0.48, Math.min(0.78, value))

function connect(nodes: Anchor[], mode: NetworkMode) {
  const edges: Link[] = []
  for (let a = 0; a < nodes.length; a++) {
    for (let b = a + 1; b < nodes.length; b++) {
      const p = nodes[a].person,
        q = nodes[b].person
      const label = mode === 'work' ? collaboration(p, q)?.relation : commonGround(p, q)[0]?.topic
      if (label) edges.push({ a, b, label })
    }
  }
  return edges
}

type Props = {
  hits: Hit[]
  filtered: boolean
  search: Search
  change: (next: Search) => void
  open: (hit: Hit) => void
  library: () => void
  suspended: boolean
  mode: NetworkMode
  setMode: (mode: NetworkMode) => void
  paused: boolean
  setPaused: (value: boolean) => void
}
export function Nebula({
  hits,
  filtered,
  search,
  change,
  open,
  library,
  suspended,
  mode,
  setMode,
  paused,
  setPaused,
}: Props) {
  const mobile = useCompact()
  const [camera, setCamera] = useState(origin)
  const [hover, setHover] = useState<number>()
  const map = useRef<HTMLDivElement>(null)
  const grip = useRef<{ x: number; y: number; pointer: number }>(null)
  const visible = useMemo(() => hits.filter((h): h is VisibleHit => !h.person.restricted), [hits])
  const nodes = useMemo(() => {
    const slots = compact[visible.length] ?? (mobile ? narrow : wide)
    return visible.map(({ person }, i) => {
      const [x, y, size] = slots[i] ?? [8 + ((i * 37) % 82), 12 + ((i * 47) % 74), 10]
      return { person, x, y, size: filtered && visible.length < 9 ? Math.max(13, size) : size }
    })
  }, [visible, mobile, filtered])
  const edges = useMemo(() => connect(nodes, mode), [nodes, mode])
  const active = suspended ? undefined : hover
  const restricted = hits.length - nodes.length
  function drag(event: PointerEvent<HTMLDivElement>) {
    const start = grip.current
    if (!start || event.pointerId !== start.pointer) return
    setCamera({
      ...camera,
      yaw: (event.clientX - start.x) * 0.004,
      tilt: clampTilt((event.clientY - start.y) * 0.004),
    })
  }
  function scale(step: number) {
    setCamera({ ...camera, zoom: Math.round((camera.zoom + step) * 100) / 100 })
  }
  return (
    <>
      <div
        className="map"
        ref={map}
        role="region"
        aria-label="员工关系网络"
        tabIndex={0}
        onPointerDown={(e) => {
          if (e.button !== 0 || (e.target as HTMLElement).closest('button')) return
          setHover(undefined)
          grip.current = {
            x: e.clientX - camera.yaw / 0.004,
            y: e.clientY - camera.tilt / 0.004,
            pointer: e.pointerId,
          }
          e.currentTarget.setPointerCapture(e.pointerId)
        }}
        onPointerMove={drag}
        onLostPointerCapture={() => {
          grip.current = null
        }}
        onKeyDown={(e) => {
          const directions: Record<string, number[]> = {
            ArrowLeft: [-0.12, 0],
            ArrowRight: [0.12, 0],
            ArrowUp: [0, -0.09],
            ArrowDown: [0, 0.09],
          }
          if (directions[e.key]) {
            e.preventDefault()
            const [x, y] = directions[e.key]
            setCamera({ ...camera, yaw: camera.yaw + x, tilt: clampTilt(camera.tilt + y) })
          }
          if (e.key === 'Home') {
            e.preventDefault()
            setCamera(origin)
          }
        }}
      >
        <NetworkField
          nodes={nodes}
          links={edges}
          active={active}
          camera={camera}
          parent={map}
          paused={paused || suspended}
        />
        {nodes.map(({ person, size }, i) => {
          const edge = edges.find(({ a, b }) => (a === active && b === i) || (b === active && a === i))
          const primary = active === i
          const hit = visible[i]
          return (
            <button
              key={person.id}
              data-field={discipline(person)}
              aria-label={'探索' + person.name + '的档案'}
              onClick={() => {
                setHover(undefined)
                open(hit)
              }}
              className={
                'person-node' +
                (primary ? ' focused' : '') +
                (edge ? ' linked' : '') +
                (active !== undefined && !edge && !primary ? ' dim' : '')
              }
              style={{ '--diameter': (size || 9) + 'px' } as React.CSSProperties}
              onPointerEnter={(e) => {
                if (e.pointerType === 'mouse' && !grip.current) setHover(i)
              }}
              onPointerLeave={() => setHover(undefined)}
              onFocus={(e) => {
                if (e.currentTarget.matches(':focus-visible')) setHover(i)
              }}
              onBlur={() => setHover(undefined)}
            >
              <span className="node-core" />
              <span className="label">
                {person.name}
                {edge ? (
                  <small>{edge.label}</small>
                ) : (
                  hit.score !== null && <small>{hit.score}% 匹配</small>
                )}
              </span>
              {primary && (
                <span className="peek">
                  <Portrait index={person.portrait} />
                  <span>
                    <b>
                      {person.name} · P{person.level}
                    </b>
                    <small>{person.title}</small>
                  </span>
                </span>
              )}
            </button>
          )
        })}
        {!nodes.length && (
          <button
            className="no-nodes"
            onClick={() =>
              hits.length
                ? library()
                : change({ text: '', filters: {}, visibleOnly: search.visibleOnly })
            }
          >
            {hits.length ? '只找到受限档案，前往人才库' : '未找到相关人才，清空条件'}
          </button>
        )}
      </div>
      <div className="map-bar">
        <NetworkModes mode={mode} setMode={setMode} />
        <button className="browse" onClick={library}>
          {filtered ? `查看 ${hits.length} 位匹配人才` : '浏览全部人才'}
          <ChevronDown />
          {filtered && restricted > 0 && <small>含 {restricted} 份受限档案</small>}
        </button>
        <div className="camera">
          <button
            className="icon"
            title="缩小"
            aria-label="缩小"
            disabled={camera.zoom <= 0.6}
            onClick={() => scale(-0.2)}
          >
            <Minus />
          </button>
          <button
            className="icon"
            title="放大"
            aria-label="放大"
            disabled={camera.zoom >= 2}
            onClick={() => scale(0.2)}
          >
            <Plus />
          </button>
          <button className="icon" title="复位" aria-label="复位" onClick={() => setCamera(origin)}>
            <LocateFixed />
          </button>
          <button
            className="icon"
            title="切换网络动画"
            aria-label={paused ? '恢复网络动画' : '暂停网络动画'}
            onClick={() => setPaused(!paused)}
          >
            {paused ? <Play /> : <Pause />}
          </button>
        </div>
      </div>
    </>
  )
}
