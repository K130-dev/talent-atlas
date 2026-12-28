import { useState } from 'react'
import { ChevronLeft, ChevronRight, Network, Waypoints } from 'lucide-react'
import {
  collaboration,
  commonGround,
  connectionsOf,
  discipline,
  type NetworkMode,
} from '../domain/constellations.ts'
import { employees } from '../data/employees.ts'
import type { Employee } from '../domain/types.ts'
import { Portrait } from './Shared.tsx'

type ModeProps = { mode: NetworkMode; setMode: (value: NetworkMode) => void }
export function NetworkModes({ mode, setMode }: ModeProps) {
  return (
    <div className="modes" role="group" aria-label="关系类型">
      <button aria-pressed={mode === 'work'} onClick={() => setMode('work')}>
        <Network />
        协作网络
      </button>
      <button aria-pressed={mode === 'experience'} onClick={() => setMode('experience')}>
        <Waypoints />
        相似经验
      </button>
    </div>
  )
}

export function ConnectionEvidence({
  from,
  to,
  via,
}: {
  from: Employee
  to: Employee
  via: NetworkMode
}) {
  if (via === 'work') {
    const link = collaboration(from, to)
    return (
      link && (
        <div className="evidence bridge">
          <h4>模拟协作 · {link.relation}</h4>
          <p>
            {from.name} 和 {to.name} 共同参与了「{link.project}」。
          </p>
        </div>
      )
    )
  }
  const reasons = commonGround(from, to)
  const evidence = reasons.map((reason) => (
    <div key={reason.topic}>
      <h4>共同经验 · {reason.topic}</h4>
      <p>
        <b>{from.name}</b>
        {reason.own}
      </p>
      <p>
        <b>{to.name}</b>
        {reason.other}
      </p>
    </div>
  ))
  return (
    <div className="evidence bridge">
      {evidence[0]}
      {evidence.length > 1 && (
        <details>
          <summary>再看 {evidence.length - 1} 项共同经验</summary>
          {evidence.slice(1)}
        </details>
      )}
    </div>
  )
}

const pageSize = 6
// Keep the employee in the center. Split contacts into two columns of up to three.
function slot(index: number, total: number) {
  const left = index % 2 === 0
  const count = left ? Math.ceil(total / 2) : Math.floor(total / 2)
  const rows = count === 3 ? [17, 50, 83] : count === 2 ? [26, 74] : [50]
  return { x: left ? 18 : 82, y: rows[Math.floor(index / 2)] }
}

type Props = ModeProps & { person: Employee; follow: (person: Employee) => void }
export function Connections({ person, mode, setMode, follow }: Props) {
  const [page, setPage] = useState(0)
  const [active, setActive] = useState<number>()
  const connections = connectionsOf(person, employees, mode)
  const pages = Math.ceil(connections.length / pageSize)
  const current = connections.slice(page * pageSize, (page + 1) * pageSize)
  const focused = current.find((c) => c.person.id === active)
  const work = mode === 'work'
  const switchPage = (next: number) => {
    setPage(next)
    setActive(undefined)
  }
  return (
    <section className="connections" aria-label={person.name + '的关系网络'}>
      <div className="connection-head">
        <NetworkModes
          mode={mode}
          setMode={(next) => {
            setMode(next)
            switchPage(0)
          }}
        />
        {pages > 1 ? (
          <div className="pages">
            <button aria-label="上一组同事" disabled={!page} onClick={() => switchPage(page - 1)}>
              <ChevronLeft />
            </button>
            {page + 1}/{pages}
            <button
              aria-label="下一组同事"
              disabled={page + 1 === pages}
              onClick={() => switchPage(page + 1)}
            >
              <ChevronRight />
            </button>
          </div>
        ) : (
          <small>{connections.length} 位同事</small>
        )}
      </div>
      {current.length > 0 && (
        <div className="people-graph">
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            {current.map(({ person: p }, i) => {
              const { x, y } = slot(i, current.length)
              return (
                <line
                  key={p.id}
                  data-field={discipline(p)}
                  x1="50"
                  y1="50"
                  x2={x}
                  y2={y}
                  vectorEffect="non-scaling-stroke"
                  className={active === p.id ? 'lit' : ''}
                />
              )
            })}
          </svg>
          <div className="hub" data-field={discipline(person)}>
            <Portrait index={person.portrait} />
            <b>{person.name}</b>
          </div>
          {current.map(({ person: p, label, description }, i) => {
            const { x, y } = slot(i, current.length)
            return (
              <button
                key={p.id}
                className="contact"
                data-field={discipline(p)}
                style={{ left: x + '%', top: y + '%' }}
                onFocus={() => setActive(p.id)}
                onBlur={() => setActive(undefined)}
                onPointerEnter={() => setActive(p.id)}
                onPointerLeave={() => setActive(undefined)}
                onClick={() => follow(p)}
                aria-label={'查看关联同事' + p.name}
                title={work ? description : label}
              >
                <b>{p.name}</b>
                <small>{label.split(' · ')[0]}</small>
              </button>
            )
          })}
        </div>
      )}
      <p className="connection-info" aria-live="polite">
        {work ? '模拟协作' : '共同经验'} ·{' '}
        {focused
          ? work
            ? focused.description
            : focused.label
          : current.length
            ? '点击姓名，查看两人的关联'
            : '暂无相关记录'}
      </p>
    </section>
  )
}

export function TeamConnections({ people }: { people: Employee[] }) {
  const pairs = people.flatMap((a, i) =>
    people.slice(i + 1).map((b) => ({
      a,
      b,
      work: collaboration(a, b),
      topics: commonGround(a, b).map((c) => c.topic),
    })),
  )
  return (
    <section className="team-connections">
      <h4>
        <Network />
        成员关联
      </h4>
      {pairs.map(({ a, b, work, topics }) => (
        <div key={a.id + '-' + b.id}>
          <b>
            <span data-field={discipline(a)}>{a.name}</span>
            <i />
            <span data-field={discipline(b)}>{b.name}</span>
          </b>
          <div>
            {work && <p>模拟协作 · {work.project}</p>}
            {!!topics.length && <p>共同经验 · {topics.join('、')}</p>}
            {!work && !topics.length && <p>暂无关联记录</p>}
          </div>
        </div>
      ))}
    </section>
  )
}
