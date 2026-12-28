import { discipline } from './constellations.ts'
import { aliases, fieldWords, synonyms, terms as keywords } from './vocabulary.ts'
import type { Condition, Field, Filters, Hit, Match, Person, Search, Sort } from './types.ts'

export const emptySearch: Search = { text: '', filters: {}, visibleOnly: false }
export const fields: Record<Field, string> = {
  discipline: '专业领域',
  city: '工作城市',
  org: '组织',
  track: '职能方向',
  level: '职级',
  tenure: '司龄',
  degree: '最高学历',
  source: '招聘来源',
  overseas: '教育经历',
}

const escape = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const wordPattern = (words: string[]) =>
  new RegExp(
    [...new Set(words)]
      .sort((a, b) => b.length - a.length)
      .map(escape)
      .join('|'),
    'gi',
  )

const vocabulary = new Map<string, Condition>()
for (const term of keywords) {
  const label = /^[a-z]{2,3}$/.test(term) ? term.toUpperCase() : term
  vocabulary.set(term.toLowerCase(), { field: 'term', value: label, label })
}
for (const field of Object.keys(fieldWords) as Field[]) {
  const mapping = aliases[field] ?? {}
  for (const word of [...fieldWords[field]!, ...Object.keys(mapping)]) {
    const value = mapping[word] ?? word
    vocabulary.set(word.toLowerCase(), { field, value, label: value })
  }
}
const dictionary = wordPattern([...vocabulary.keys()])

export function condition(field: Field, value: string): Condition {
  const label =
    field === 'level'
      ? 'P' + value
      : field === 'tenure'
        ? '司龄 ' + value.replace('+', ' 年以上').replace(/(\d)$/, '$1 年')
        : value
  return { field, value, label }
}

export function parseQuery(input: string): Condition[] {
  const found: Condition[] = []
  const add = (item: Condition) => {
    if (!found.some((c) => c.field === item.field && c.value.toLowerCase() === item.value.toLowerCase()))
      found.push(item)
    return ' '
  }
  const normalized = input.normalize('NFKC').trim()
  if (!normalized) return []
  if (
    /^[\u4e00-\u9fffA-Za-z]{2,12}(?:组|部)$/.test(normalized) &&
    !/(?:事业部|营销部|资源部)$/.test(normalized)
  ) {
    return [{ field: 'term', label: normalized, value: normalized }]
  }
  let text = normalized
    .replace(/(?<!\d)(\d{1,2})\s*年(?:以上)?(?:工作)?经验/g, (_, n) => add(condition('tenure', n + '+')))
    .replace(/(?:BG|MBU|FU)\s*-?\s*(?=[\u4e00-\u9fff])/gi, '')
    .replace(/(?:司龄|入职|在职)\s*(\d{1,2})\s*年?\s*(以上|\+)?/g, (_, n, more) =>
      add(condition('tenure', n + (more ? '+' : ''))),
    )
    .replace(
      /(?<![\da-z])(?:p\s*(\d{1,2})(?!\d)\s*级?|([1-9])\s*级|([1-9])(?=\s*(?:以上|\+)))\s*(及?以上|\+)?/gi,
      (_, p, l, b, more) => add(condition('level', (p || l || b) + (more ? '+' : ''))),
    )
    .replace(/技术专家/g, () => add(condition('level', '7+')) + add(condition('track', '技术')))
    .replace(/\bAVP\+/gi, () => add(condition('level', '9+')))
    .replace(/^(?:请)?(?:帮我)?(?:搜索|推荐)(?=一下|几|一|做过|个|有|一位)/, '')
    .replace(/产品经理|产品序列/g, '产品')
    .replace(/技术序列|技术人员/g, '技术')
    .replace(/前端开发|后端开发/g, (word) => word.slice(0, 2))
    .replace(dictionary, (word, index, source) => {
      // Keep identifiers such as JavaScript and employee codes intact.
      if (
        /[a-z0-9]/i.test(word[0]) &&
        (/[a-z0-9]/i.test(source[index - 1] || '') ||
          /[a-z0-9]/i.test(source[index + word.length] || ''))
      )
        return word
      return add(vocabulary.get(word.toLowerCase())!)
    })

  text = text.replace(
    /想了解一下|比较厉害|最好是|最好|有没有|能不能|帮忙|帮我|做过|负责过|参与过|擅长|精通|熟悉|具备|有过|那边|想要|一个|一位|几位|一下|哪个|哪几位|哪几个|里面|最高|谁|经验|同学|同事|人才|项目|方向|以上|或者|以及|从事|相关|人员|岗位|方面|工作|[的和是在与了或有做想找个请会吗呢啊]/g,
    ' ',
  )
  for (const word of text.split(/[\s,，、。?!？！;；:：/「」“”"()]+/u)) {
    if (
      (word.length > 1 || word === normalized) &&
      ![
        '系统',
        '经理',
        '专家',
        '年',
        '比较',
        '需要',
        '来',
        '最',
        '位',
        '高级',
        '资深',
        '组',
        '师',
        '部',
        '名',
        '类',
        '非常',
      ].includes(word)
    )
      add({ field: 'term', label: word, value: word })
  }
  return found
}

export function filterConditions(filters: Filters): Condition[] {
  return (Object.keys(filters) as Field[]).flatMap((field) =>
    (filters[field] ?? []).map((value) => condition(field, value)),
  )
}

export function toggleFilter(filters: Filters, field: Field, value: string): Filters {
  const copy = { ...filters }
  const selected = copy[field] ?? []
  if (selected.includes(value)) {
    copy[field] = selected.filter((v) => v !== value)
    if (!copy[field].length) delete copy[field]
  } else copy[field] = [...selected, value]
  return copy
}

export function groupConditions(conditions: Condition[]): Filters {
  const groups: Filters = {}
  for (const { field, value } of conditions) {
    if (field === 'term') continue
    const values = (groups[field] ??= [])
    if (!values.includes(value)) values.push(value)
  }
  return groups
}

function satisfies(person: Person, field: Field, value: string) {
  if (field === 'org' || field === 'city') return person[field] === value
  if (person.restricted) return false
  if (field === 'discipline') return discipline(person) === value
  if (field === 'level' || field === 'tenure')
    return value.endsWith('+')
      ? person[field] >= Number(value.slice(0, -1))
      : person[field] === Number(value)
  if (field === 'overseas') return person.overseas
  return person[field] === value
}

function documents(person: Person): [string, string][] {
  if (person.restricted) return [['公开技能', person.tags.join(' · ')]]
  return [
    [
      '基本信息',
      [person.name, person.code, person.alias, person.title, person.dept, person.team].join(' · '),
    ],
    ['专业技能', person.tags.join(' · ')],
    ...person.projects.map((project): [string, string] => ['项目经历', project]),
    ['主要工作', person.mainWork],
    ['优势', person.strengths],
    ['档案摘要', person.summary],
    ...person.reviews.map((review): [string, string] => ['考核评价', review]),
    ['同事反馈', person.feedback],
    ['晋升记录', person.promotions.join(' · ')],
  ]
}

// Prefer literal matches anywhere in the profile before consulting related phrases.
function findEvidence(docs: [string, string][], term: string): Match | undefined {
  for (const phrase of [term, ...(synonyms.get(term.toLowerCase()) ?? [])]) {
    const needle = phrase.toLowerCase()
    const hit = docs.find(([, text]) => text.toLowerCase().includes(needle))
    if (hit) return { term, phrase, source: hit[0], text: hit[1] }
  }
}

export function searchPeople(people: Person[], search: Search, sort: Sort = '综合排序'): Hit[] {
  const parsed = parseQuery(search.text)
  const conditions = [...parsed, ...filterConditions(search.filters)]
  if (search.text.trim() && !parsed.length) return []
  // Multiple values for a single facet are alternatives. Different facets intersect.
  const groups = groupConditions(conditions)
  const keys = Object.keys(groups) as Field[]
  const terms = parsed.filter((c) => c.field === 'term').map((c) => c.value)
  const hits: Hit[] = []
  for (const person of people) {
    if (person.restricted && search.visibleOnly) continue
    if (!keys.every((field) => groups[field]!.some((value) => satisfies(person, field, value)))) continue
    const docs = terms.length ? documents(person) : []
    const matches = terms.map((term) => findEvidence(docs, term)).filter((m): m is Match => !!m)
    if (terms.length && !matches.length) continue
    const points = matches.reduce((total, m) => total + (m.term === m.phrase ? 1 : 0.75), 0)
    const score = terms.length ? Math.round((points * 100) / terms.length) : null
    const unmatched = terms.filter((term) => !matches.some((m) => m.term === term))
    hits.push({ person, matches, unmatched, score })
  }
  return hits.sort((a, b) => {
    const x = a.person,
      y = b.person
    if (sort === '综合排序') return (b.score ?? 0) - (a.score ?? 0)
    if (x.restricted || y.restricted) return Number(!!x.restricted) - Number(!!y.restricted)
    if (sort === '职级从高到低') return y.level - x.level
    if (sort === '司龄从长到短') return y.tenure - x.tenure
    return x.name.localeCompare(y.name, 'zh-CN')
  })
}

export function splitHighlight(text: string, phrases: string[]) {
  if (!phrases.length) return [text]
  return text.split(new RegExp('(' + wordPattern(phrases).source + ')', 'gi'))
}
