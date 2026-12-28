import test from 'node:test'
import assert from 'node:assert/strict'
import { employees, restricted } from '../src/data/employees.ts'
import {
  condition,
  emptySearch,
  parseQuery,
  searchPeople,
  splitHighlight,
  toggleFilter,
} from '../src/domain/search.ts'
import type { Search } from '../src/domain/types.ts'

const people = [...employees, ...restricted]
function find(text: string, settings: Partial<Search> = {}) {
  return searchPeople(people, { ...emptySearch, text, ...settings })
}

test('旧版示例能命中预期人员，包含中英文和口语', () => {
  for (const [text, id] of [
    ['帮我找个做过国际化项目的机票研发，最好是 P7 以上', 1],
    ['FU技术中心有没有做搜索算法和NLP的同学，想了解一下', 14],
    ['商旅事业部谁做大客户系统比较厉害的', 5],
    ['有没有海归硕士，6 级以上的技术同学', 12],
    ['客服里面哪几个满意度最高的', 9],
  ] as const)
    assert.ok(
      find(text).some((h) => h.person.id === id),
      text,
    )
})

test('姓名、工号和每个技能标签都能找回对应员工', () => {
  for (const p of employees) {
    for (const text of [p.name, p.code.toLowerCase(), p.team, ...p.tags]) {
      assert.ok(
        find(text).some((h) => h.person.id === p.id),
        p.name + ' ' + text,
      )
    }
  }
  assert.deepEqual(
    find('张明辉').map((h) => h.person.id),
    [1],
  )
  assert.deepEqual(
    find('react').map((h) => h.person.id),
    [6],
  )
  assert.equal(find('不在词表的火星技术').length, 0)
  assert.deepEqual(
    find('T002847').map((h) => h.person.id),
    [1],
  )
})

test('职级精确值、下限、司龄、普通数字互不干扰', () => {
  assert.deepEqual(parseQuery('７级'), [condition('level', '7')])
  for (const text of ['P7+', 'p7 以上', '7 级及以上', '7以上']) {
    assert.deepEqual(parseQuery(text), [condition('level', '7+')])
  }
  assert.ok(find('P7').every((h) => !h.person.restricted && h.person.level === 7))
  assert.ok(find('P7+').some((h) => !h.person.restricted && h.person.level === 8))
  assert.deepEqual(parseQuery('司龄 10 年以上'), [condition('tenure', '10+')])
  assert.deepEqual(parseQuery('5 年经验'), [condition('tenure', '5+')])
  for (const text of ['2024', '500 万', 'K8s', 'T002847'])
    assert.equal(
      parseQuery(text).some((c) => c.field === 'level'),
      false,
    )
})

test('同类多选取并集，跨类条件取交集，技能至少命中一项', () => {
  const cities = toggleFilter({ city: ['北京'] }, 'city', '上海')
  const hits = find('技术中心', { filters: { ...cities, level: ['7'] } })
  assert.deepEqual(
    hits.map((h) => h.person.id),
    [14, 12, 10],
  )
  assert.deepEqual(toggleFilter(cities, 'city', '北京'), { city: ['上海'] })
  assert.equal(find('北京 React').length, 0)
  assert.deepEqual(
    find('上海 React', { filters: { city: ['北京'] } }).map((h) => h.person.id),
    [6],
  )
})

test('匹配度可复算，相关词命中弱于直接命中，档案保留可核对的证据', () => {
  const hits = find('国际化')
  assert.equal(hits[0].score, 100)
  assert.equal(hits.at(-1)?.score, 75)
  for (const h of hits)
    for (const m of h.matches) assert.ok(m.text.toLowerCase().includes(m.phrase.toLowerCase()))
  assert.equal(find('React NLP')[0].score, 50)
  assert.equal(find('上海')[0].score, null)
  assert.equal(find('React React')[0].matches.length, 1)
  assert.equal(find('QPS')[0].matches[0].source, '项目经历')
  assert.deepEqual(splitHighlight('C++ .NET', ['C++', '.net']), ['', 'C++', ' ', '.NET', ''])
})

test('受限档案按公开字段检索，姓名和私有文本未进入数据集', () => {
  assert.deepEqual(Object.keys(restricted[0]).sort(), [
    'city',
    'contact',
    'id',
    'org',
    'restricted',
    'tags',
  ])
  assert.equal(find('NLP').filter((h) => h.person.restricted).length, 1)
  assert.equal(find('NLP', { visibleOnly: true }).filter((h) => h.person.restricted).length, 0)
  assert.equal(find('P6').filter((h) => h.person.restricted).length, 0)
  assert.deepEqual(parseQuery('  '), [])
  assert.equal(find('')[0].score, null)
  assert.equal(find('').length, people.length)
})
