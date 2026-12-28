import { employees } from '../data/employees.ts'
import { discipline, connectionsOf, type NetworkMode } from '../domain/constellations.ts'
import {
  ArrowDownWideNarrow,
  ArrowRight,
  Bookmark,
  BriefcaseBusiness,
  ChevronDown,
  GraduationCap,
  LayoutGrid,
  List,
  LockKeyhole,
  Mail,
  MapPin,
  SearchX,
  Network,
  Waypoints,
} from 'lucide-react'
import type { Employee, Hit, Restricted, Sort } from '../domain/types.ts'
import { CompareButton, Highlight, Portrait, SaveButton, type Actions } from './Shared.tsx'

const sortOptions: Sort[] = ['综合排序', '职级从高到低', '司龄从长到短', '姓名拼音顺序']
export type View = 'grid' | 'list'

export function Toolbar({
  title,
  count,
  visibleOnly,
  onScope,
  sort,
  onSort,
  view,
  onView,
  favorites,
}: {
  title: string
  count: number
  visibleOnly: boolean
  onScope: () => void
  sort: Sort
  onSort: (option: Sort) => void
  view: View
  onView: (view: View) => void
  favorites: boolean
}) {
  return (
    <div className="toolbar">
      <h2 aria-live="polite">
        {title}
        <span className="count">{count}</span>
      </h2>
      <div className="tools">
        {!favorites && (
          <button role="switch" aria-checked={visibleOnly} className="scope" onClick={onScope}>
            <span className="switch" />
            仅看权限内
          </button>
        )}
        <label className="sort">
          <ArrowDownWideNarrow />
          {sort}
          <ChevronDown />
          <select aria-label="人才排序" value={sort} onChange={(e) => onSort(e.target.value as Sort)}>
            {sortOptions.map((option) => (
              <option key={option}>{option}</option>
            ))}
          </select>
        </label>
        <div className="view" role="group" aria-label="展示方式">
          <button
            className="icon"
            aria-label="卡片视图"
            aria-pressed={view === 'grid'}
            onClick={() => onView('grid')}
          >
            <LayoutGrid />
          </button>
          <button
            className="icon"
            aria-label="列表视图"
            aria-pressed={view === 'list'}
            onClick={() => onView('list')}
          >
            <List />
          </button>
        </div>
      </div>
    </div>
  )
}

function PrivateCard({ person }: { person: Restricted }) {
  return (
    <article className="card private">
      <div className="identity">
        <span className="portrait lock">
          <LockKeyhole />
        </span>
        <div>
          <h3>受限档案</h3>
          <p>
            {person.org} · {person.city}
          </p>
        </div>
      </div>
      <p>当前权限无法查看这份档案。如需了解详情，请联系 HR 业务伙伴。</p>
      <footer>
        <a
          className="text-button"
          href={
            'mailto:' +
            person.contact +
            '?subject=' +
            encodeURIComponent('申请查看人才档案 #' + person.id)
          }
        >
          <Mail />
          联系 HR
        </a>
      </footer>
    </article>
  )
}

export function Identity({ person }: { person: Employee }) {
  return (
    <div className="identity" data-field={discipline(person)}>
      <Portrait index={person.portrait} />
      <div>
        <h3>
          {person.name}
          <span className="badge">P{person.level}</span>
        </h3>
        <p>
          {person.title}
          <span className="dot">·</span>
          {person.org}
        </p>
      </div>
    </div>
  )
}
export function Meta({ person }: { person: Employee }) {
  return (
    <div className="metadata">
      <span>
        <MapPin />
        {person.city}
      </span>
      <span>
        <BriefcaseBusiness />
        司龄 {person.tenure} 年
      </span>
      <span>
        <GraduationCap />
        {person.degree}
      </span>
    </div>
  )
}

export function TalentCard({
  hit,
  open,
  actionsFor,
  mode,
}: {
  mode: NetworkMode
  hit: Hit
  open: () => void
  actionsFor: (p: Employee) => Actions
}) {
  const { person, score, matches } = hit
  if (person.restricted) return <PrivateCard person={person} />
  const actions = actionsFor(person)
  const phrases = matches.map((m) => m.phrase)
  const evidence = matches.find((m) => m.source !== '基本信息' && m.source !== '专业技能')
  const inEvidence = evidence?.text.toLowerCase().indexOf(evidence.phrase.toLowerCase()) ?? 0
  const tags = [...person.tags].sort((a, b) => {
    const hasMatch = (tag: string) => phrases.some((p) => tag.toLowerCase().includes(p.toLowerCase()))
    return Number(hasMatch(b)) - Number(hasMatch(a))
  })
  return (
    <article className="card" aria-label={person.name}>
      <div className="card-top">
        <Identity person={person} />
        <SaveButton person={person} actions={actions} />
      </div>
      <Meta person={person} />
      <div className="tags">
        {tags.slice(0, 3).map((tag) => (
          <span key={tag}>
            <Highlight text={tag} phrases={phrases} />
          </span>
        ))}
        {tags.length > 3 && <span>+{tags.length - 3}</span>}
      </div>
      <p className="summary">
        {evidence && <strong>{evidence.source} · </strong>}
        <Highlight
          phrases={phrases}
          text={
            evidence
              ? inEvidence > 25
                ? '…' + evidence.text.slice(inEvidence - 12)
                : evidence.text
              : person.summary
          }
        />
      </p>
      <footer>
        <CompareButton person={person} actions={actions} />
        {score !== null ? (
          <span className="score">{score}% 匹配</span>
        ) : (
          <span className="score connections-count">
            {mode === 'work' ? <Network /> : <Waypoints />}
            {connectionsOf(person, employees, mode).length} 位{mode === 'work' ? '协作同事' : '相似同事'}
          </span>
        )}
        <button className="open-profile" onClick={open} aria-label={'查看' + person.name + '的档案'}>
          查看档案
          <ArrowRight />
        </button>
      </footer>
    </article>
  )
}

export function Empty({ savedEmpty, reset }: { savedEmpty: boolean; reset: () => void }) {
  return (
    <div className="empty">
      {savedEmpty ? <Bookmark /> : <SearchX />}
      <h3>{savedEmpty ? '还没有收藏人才' : '没有找到匹配的人才'}</h3>
      <p>
        {savedEmpty
          ? '点击档案上的书签，即可在这里再次找到他们。'
          : '试试更短的关键词，或移除部分筛选条件。'}
      </p>
      <button className="secondary" onClick={reset}>
        {savedEmpty ? '去发现人才' : '清空条件'}
      </button>
    </div>
  )
}
