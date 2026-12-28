import test from 'node:test'
import assert from 'node:assert/strict'
import { employees, restricted } from '../src/data/employees.ts'
import { collaborations } from '../src/data/collaborations.ts'
import {
  collaboration,
  commonGround,
  connectionsOf,
  discipline,
  fieldsOfWork,
} from '../src/domain/constellations.ts'
import { emptySearch, searchPeople } from '../src/domain/search.ts'

test('协作记录的双方均可见，双向查询一致，不包含重复边或自关联', () => {
  const seen = new Set<string>()
  for (const [a, b, relation, project] of collaborations) {
    assert.notEqual(a, b)
    const from = employees.find((p) => p.id === a),
      to = employees.find((p) => p.id === b)
    assert.ok(from && to)
    const pair = [a, b].sort().join('-')
    assert.ok(!seen.has(pair))
    seen.add(pair)
    assert.deepEqual(collaboration(from, to), { relation, project })
    assert.deepEqual(collaboration(from, to), collaboration(to, from))
  }
  for (const employee of employees) assert.ok(connectionsOf(employee, employees, 'work').length)
})

test('相似主题需要两份档案提供依据，不自动生成协作记录', () => {
  const [architect, pm] = employees
  assert.equal(collaboration(architect, pm), undefined)
  const [shared] = commonGround(architect, pm)
  assert.equal(shared.topic, '国际化')
  assert.ok(JSON.stringify(architect).includes(shared.own))
  assert.ok(JSON.stringify(pm).includes(shared.other))
  assert.deepEqual(commonGround(pm, architect)[0], {
    topic: shared.topic,
    own: shared.other,
    other: shared.own,
  })
  assert.deepEqual(commonGround(architect, architect), [])
  assert.ok(connectionsOf(architect, employees, 'experience').some((c) => c.person.id === pm.id))
})

test('领域筛选与节点分组一致，受限档案不进入任何分组', () => {
  const people = [...employees, ...restricted]
  for (const field of fieldsOfWork) {
    const hits = searchPeople(people, { ...emptySearch, filters: { discipline: [field] } })
    assert.deepEqual(
      hits.map((h) => h.person),
      employees.filter((p) => discipline(p) === field),
    )
    assert.ok(hits.length)
  }
})
