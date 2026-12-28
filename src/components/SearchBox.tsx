import { useCompact } from './useCompact.ts'
import { fieldsOfWork } from '../domain/constellations.ts'
import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight, ArrowRight, Sparkles, SlidersHorizontal, X } from 'lucide-react'
import { employees } from '../data/employees.ts'
import {
  condition,
  fields,
  filterConditions,
  parseQuery,
  toggleFilter,
  groupConditions,
  searchPeople,
} from '../domain/search.ts'
import type { Field, Person, Search } from '../domain/types.ts'
import { Panel } from './Shared.tsx'

const examples = [
  ['做过国际化项目的研发', '国际化研发'],
  ['P7 以上的架构师', 'P7+ 架构师'],
  ['有用户增长经验的产品经理', '用户增长产品经理'],
]

export function SearchBox({
  search,
  change,
  submit,
  filter,
  section,
}: {
  search: Search
  change: (next: Search) => void
  submit: (next: Search) => void
  filter: () => void
  section: 'discover' | 'library' | 'saved'
}) {
  const mobile = useCompact()
  const favorites = section === 'saved'
  const input = useRef<HTMLInputElement>(null)
  const parsed = parseQuery(search.text)
  const manual = filterConditions(search.filters)
  const active = Boolean(search.text.trim() || manual.length)
  useEffect(() => {
    function focus(event: KeyboardEvent) {
      if (
        event.key === '/' &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.altKey &&
        !document.querySelector('dialog[open]') &&
        event.target !== input.current
      ) {
        event.preventDefault()
        input.current?.focus()
      }
    }
    document.addEventListener('keydown', focus)
    return () => document.removeEventListener('keydown', focus)
  }, [])
  function clearText() {
    change({ ...search, text: '' })
    input.current?.focus()
  }
  return (
    <section className="hero">
      <div className="container">
        <h1>
          {favorites ? (
            '我的收藏'
          ) : section === 'library' ? (
            '人才库'
          ) : (
            <>
              <span>Discover Talent</span>in the Flow
            </>
          )}
        </h1>
        <form
          role="search"
          onSubmit={(e) => {
            e.preventDefault()
            submit(search)
            input.current?.blur()
          }}
        >
          <Sparkles className="magnifier" />
          <input
            aria-label="搜索人才"
            enterKeyHint="search"
            type="text"
            ref={input}
            value={search.text}
            autoComplete="off"
            maxLength={160}
            placeholder={
              mobile
                ? favorites
                  ? '搜索我的收藏'
                  : '姓名、技能或项目'
                : favorites
                  ? '在收藏中搜索姓名、技能或项目'
                  : '描述你想找的人，或输入姓名、技能、项目'
            }
            onChange={(e) => change({ ...search, text: e.target.value })}
            onKeyDown={(e) => {
              if (e.nativeEvent.isComposing && e.key === 'Enter') e.preventDefault()
              if (e.key === 'Escape') clearText()
            }}
          />
          {search.text && (
            <button type="button" className="icon clear" aria-label="清空输入" onClick={clearText}>
              <X />
            </button>
          )}
          <button
            type="button"
            className={'filter-btn' + (manual.length ? ' active' : '')}
            onClick={filter}
            aria-label="筛选"
          >
            <SlidersHorizontal />
            <span>筛选</span>
            {manual.length > 0 && <b>{manual.length}</b>}
          </button>
          <button className="primary" title="搜索" aria-label="搜索">
            <ArrowRight />
          </button>
        </form>
        {active ? (
          <div className="conditions">
            {[...parsed, ...manual].map((c, i) => (
              <button
                key={i}
                aria-label={'移除' + c.label}
                className={c.field === 'term' ? 'keyword' : ''}
                onClick={() => {
                  if (i < parsed.length)
                    change({
                      ...search,
                      text: parsed
                        .filter((_, index) => index !== i)
                        .map((v) => v.label)
                        .join(' '),
                    })
                  else if (c.field !== 'term')
                    change({ ...search, filters: toggleFilter(search.filters, c.field, c.value) })
                }}
              >
                {c.label}
                <X />
              </button>
            ))}
            <button className="clear-all" onClick={() => change({ ...search, text: '', filters: {} })}>
              全部清空
            </button>
          </div>
        ) : (
          !favorites && (
            <div className="examples">
              {examples.map(([text, short]) => (
                <button
                  key={text}
                  aria-label={text}
                  onClick={() => submit({ ...search, text, filters: {} })}
                >
                  {mobile ? short : text}
                  <ArrowUpRight />
                </button>
              ))}
            </div>
          )
        )}
      </div>
    </section>
  )
}

const facets: Record<Field, string[]> = {
  discipline: [...fieldsOfWork],
  city: [...new Set(employees.map((p) => p.city))],
  org: [...new Set(employees.map((p) => p.org))],
  level: ['5', '6', '7', '8', '6+', '7+'],
  tenure: ['3+', '5+', '8+', '10+'],
  degree: ['本科', '硕士', '博士'],
  track: [...new Set(employees.map((p) => p.track))],
  source: ['校招', '社招'],
  overseas: ['海外学历'],
}
export function FilterPanel({
  search,
  people,
  close,
  apply,
}: {
  search: Search
  people: Person[]
  close: () => void
  apply: (search: Search) => void
}) {
  const parsed = parseQuery(search.text)
  const [filters, setFilters] = useState(() =>
    groupConditions([...parsed, ...filterConditions(search.filters)]),
  )
  const [terms, setTerms] = useState(() =>
    parsed
      .filter((c) => c.field === 'term')
      .map((c) => c.label)
      .join(' '),
  )
  const next = { ...search, text: terms, filters }
  const count = searchPeople(people, next).length
  return (
    <Panel
      title="筛选人才"
      close={close}
      footer={
        <>
          <button
            className="secondary"
            onClick={() => {
              setFilters({})
              setTerms('')
            }}
          >
            重置
          </button>
          <button className="primary" onClick={() => apply(next)}>
            查看 {count} 人
          </button>
        </>
      }
    >
      <p className="hint">同类条件满足任一项即可，不同类别需要同时满足。</p>
      <div className="fields">
        <label>
          关键词
          <input
            placeholder="技能或项目，多个词用空格隔开"
            maxLength={160}
            value={terms}
            onChange={(e) => setTerms(e.target.value)}
          />
        </label>
        {(Object.keys(fields) as Field[]).map((field) => (
          <fieldset key={field}>
            <legend>{fields[field]}</legend>
            <div>
              {[...new Set([...facets[field], ...(filters[field] ?? [])])].map((value) => (
                <button
                  key={value}
                  data-field={field === 'discipline' ? value : undefined}
                  aria-pressed={filters[field]?.includes(value) ?? false}
                  onClick={() => setFilters(toggleFilter(filters, field, value))}
                >
                  {condition(field, value).label}
                </button>
              ))}
            </div>
          </fieldset>
        ))}
      </div>
    </Panel>
  )
}
