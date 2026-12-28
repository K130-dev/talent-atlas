import { collaborations } from '../data/collaborations.ts'
import type { Employee } from './types.ts'

export const fieldsOfWork = ['技术研发', '产品设计', '数据智能', '业务运营'] as const
export type FieldOfWork = (typeof fieldsOfWork)[number]

export function discipline(person: Employee): FieldOfWork {
  if (/算法|数据分析|数据产品/.test(person.title)) return '数据智能'
  if (/运营|客服/.test(person.title)) return '业务运营'
  if (person.track === '产品' || person.track === '设计') return '产品设计'
  return '技术研发'
}

// These associations indicate common experience, never an inferred working relationship.
const topics: [string, RegExp][] = [
  ['国际化', /国际化|多语言|海外|本地化/],
  ['云原生', /云原生|云平台|容器化|上云/],
  ['性能优化', /性能优化|QPS|高并发|限流/],
  ['会员增长', /会员体系|会员积分|用户增长/],
  ['搜索算法', /搜索排序|向量检索|召回/],
  ['预订体验', /酒店预订|预订体验|住宿频道|住宿产品/],
  ['数据分析', /数据挖掘|数据分析|数据洞察/],
  ['大客户', /大客户|企业客户/],
  ['商业化', /商业化|技术营收/],
  ['团队管理', /人才培养|团队管理|团队建设|技术管理/],
  ['分布式', /分布式|微服务|中间件/],
  ['组件化', /组件库|组件|设计系统/],
  ['酒店业务', /酒店|住宿/],
  ['系统架构', /架构设计|架构升级|系统架构|交易中台/],
  ['大促保障', /双十一|大促|峰值场景/],
]

export type Connection = { topic: string; own: string; other: string }
export function commonGround(a: Employee, b: Employee): Connection[] {
  if (a.id === b.id) return []
  const source = (p: Employee) => [...p.projects, p.summary, p.mainWork, p.strengths, ...p.tags]
  const left = source(a),
    right = source(b)
  const connections: Connection[] = []
  for (const [topic, pattern] of topics) {
    const own = left.find((text) => pattern.test(text)),
      other = right.find((text) => pattern.test(text))
    if (own && other) connections.push({ topic, own, other })
  }
  for (const skill of a.tags) {
    if (b.tags.includes(skill) && !connections.some((c) => c.topic === skill))
      connections.push({ topic: skill, own: skill, other: skill })
  }
  return connections
}

export function relatedTo(person: Employee, people: Employee[]) {
  return people
    .map((candidate) => ({ candidate, reasons: commonGround(person, candidate) }))
    .filter(({ reasons }) => reasons.length > 0)
    .sort((a, b) => b.reasons.length - a.reasons.length)
}

export type NetworkMode = 'work' | 'experience'
export function collaboration(a: Employee, b: Employee) {
  const link = collaborations.find(
    ([from, to]) => (a.id === from && b.id === to) || (a.id === to && b.id === from),
  )
  return link ? { relation: link[2], project: link[3] } : undefined
}

export function connectionsOf(person: Employee, people: Employee[], mode: NetworkMode) {
  if (mode === 'experience')
    return relatedTo(person, people).map(({ candidate, reasons }) => ({
      person: candidate,
      label: reasons.map((r) => r.topic).join(' · '),
      description: '共同经验',
    }))
  return people.flatMap((candidate) => {
    const link = collaboration(person, candidate)
    return link ? [{ person: candidate, label: link.relation, description: link.project }] : []
  })
}
