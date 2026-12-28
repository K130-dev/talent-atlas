import type { NetworkMode } from '../domain/constellations.ts'
import { Connections, ConnectionEvidence, TeamConnections } from './Connections.tsx'
import { useState } from 'react'
import { Columns2, Search, X, ArrowLeft } from 'lucide-react'
import type { Employee, Hit } from '../domain/types.ts'
import { CompareButton, Highlight, Panel, Portrait, SaveButton, type Actions } from './Shared.tsx'
import { Identity, Meta } from './Directory.tsx'

const sections = ['综合概览', '项目经历', '评价反馈', '晋升记录']

export function Profile({
  hit,
  actions,
  close,
  onSkill,
  previous,
  back,
  follow,
  mode,
  via,
  setMode,
}: {
  mode: NetworkMode
  via?: NetworkMode
  setMode: (value: NetworkMode) => void
  previous?: Employee
  back: () => void
  follow: (p: Employee) => void
  hit: Hit & { person: Employee }
  actions: Actions
  close: () => void
  onSkill: (skill: string) => void
}) {
  const [section, setSection] = useState(sections[0])
  const { person: p, matches, score } = hit
  const phrases = matches.map((m) => m.phrase)
  function paragraph(label: string, text: string) {
    return (
      <section key={label}>
        <h4>{label}</h4>
        <p>
          <Highlight text={text} phrases={phrases} />
        </p>
      </section>
    )
  }
  function timeline(lines: string[]) {
    return (
      <ol className="timeline">
        {lines.map((line) => (
          <li key={line}>
            <Highlight text={line} phrases={phrases} />
          </li>
        ))}
      </ol>
    )
  }
  return (
    <Panel
      title="人才档案"
      close={close}
      footer={
        <>
          <CompareButton person={p} actions={actions} />
          <SaveButton person={p} actions={actions} withText />
        </>
      }
    >
      <div className="profile">
        {previous && (
          <button className="trail-back" onClick={back}>
            <ArrowLeft />
            返回 {previous.name} 的档案
          </button>
        )}
        <Identity person={p} />
        <Meta person={p} />
        <div className="tags">
          {p.tags.map((t) => (
            <button
              key={t}
              title={'搜索技能 · ' + t}
              aria-label={'搜索技能 ' + t}
              onClick={() => onSkill(t)}
            >
              <Highlight text={t} phrases={phrases} />
              <Search />
            </button>
          ))}
        </div>
        {previous && via && <ConnectionEvidence from={previous} to={p} via={via} />}
        <Connections mode={mode} setMode={setMode} person={p} follow={follow} />
        <div className="sections" role="group" aria-label="档案内容">
          {sections.map((title) => (
            <button key={title} aria-pressed={section === title} onClick={() => setSection(title)}>
              {title}
            </button>
          ))}
        </div>
        {section === '综合概览' && (
          <>
            {score !== null && (
              <div className="evidence">
                <h4>匹配依据 · {score}%</h4>
                {matches.map((m) => (
                  <p key={m.term}>
                    <b>
                      {m.term} · {m.source}
                    </b>
                    <Highlight text={m.text} phrases={[m.phrase]} />
                  </p>
                ))}
                {hit.unmatched.length > 0 && <p>未命中 {hit.unmatched.join('、')}</p>}
                <small>按关键词命中比例计算，相关词按 75% 计入。仅表示检索相关度。</small>
              </div>
            )}
            <dl>
              <div>
                <dt>工号</dt>
                <dd>{p.code}</dd>
              </div>
              <div>
                <dt>部门</dt>
                <dd>{p.dept}</dd>
              </div>
              <div>
                <dt>团队</dt>
                <dd>{p.team}</dd>
              </div>
              <div>
                <dt>职能</dt>
                <dd>{p.track}</dd>
              </div>
              <div>
                <dt>入职日期</dt>
                <dd>{p.hired}</dd>
              </div>
              <div>
                <dt>来源</dt>
                <dd>{p.source}</dd>
              </div>
            </dl>
            {paragraph('主要工作', p.mainWork)}
            {paragraph('个人优势', p.strengths)}
            {paragraph('发展建议', p.weaknesses)}
          </>
        )}
        {section === '项目经历' && timeline(p.projects)}
        {section === '评价反馈' && (
          <>
            <h4>考核评价</h4>
            {timeline(p.reviews)}
            {paragraph('同事反馈', p.feedback)}
          </>
        )}
        {section === '晋升记录' && timeline(p.promotions)}
      </div>
    </Panel>
  )
}

export function CompareTray({
  people,
  remove,
  clear,
  open,
}: {
  people: Employee[]
  remove: (p: Employee) => void
  clear: () => void
  open: () => void
}) {
  return (
    <aside className="tray" aria-label="待对比人才">
      <b>人才对比 {people.length}/3</b>
      {people.map((p) => (
        <button onClick={() => remove(p)} key={p.id} aria-label={'移除' + p.name}>
          <Portrait index={p.portrait} />
          <span>{p.name}</span>
          <X />
        </button>
      ))}
      <button className="clear-all" onClick={clear}>
        清空
      </button>
      <button className="primary" onClick={open} disabled={people.length < 2}>
        <Columns2 />
        开始对比
      </button>
    </aside>
  )
}

const rows: [string, (p: Employee) => string][] = [
  ['职级', (p) => 'P' + p.level],
  ['组织', (p) => p.org],
  ['工作城市', (p) => p.city],
  ['司龄', (p) => p.tenure + ' 年'],
  ['学历', (p) => p.degree],
  ['专业技能', (p) => p.tags.join('、')],
  ['代表项目', (p) => p.projects[0]],
  ['个人优势', (p) => p.strengths],
  ['发展建议', (p) => p.weaknesses],
  ['考核评价', (p) => p.reviews[0]],
  ['最近晋升', (p) => p.promotions[0]],
]

export function Comparison({ people, close }: { people: Employee[]; close: () => void }) {
  return (
    <Panel title="人才对比" close={close} kind="comparison">
      <TeamConnections people={people} />
      <table>
        <thead>
          <tr>
            <th scope="col">人才</th>
            {people.map((p) => (
              <th scope="col" key={p.id}>
                <Portrait index={p.portrait} />
                {p.name}
                <small>{p.title}</small>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(([label, get]) => (
            <tr key={label}>
              <th scope="row">{label}</th>
              {people.map((p) => (
                <td key={p.id}>{get(p)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </Panel>
  )
}
