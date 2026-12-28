import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from 'framer-motion'
import {
  ArrowRight,
  ArrowUpRight,
  Briefcase,
  HelpCircle,
  Globe2,
  Loader2,
  Moon,
  MousePointer2,
  Pause,
  Play,
  Rotate3d,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
  Sun,
  X,
} from 'lucide-react'
import { mockEmployees, exampleQueries } from './data/mockData'
import { parseQuery, searchEmployees } from './utils/queryParser'
import { expandSemanticPhrases } from './utils/semanticVectorMock'
import ResultList from './components/ResultList'
import SlideOver from './components/SlideOver'
import TalentDetail from './components/TalentDetail'
import CustomQueryModal from './components/CustomQueryModal'
import AddSemanticKeywordModal from './components/AddSemanticKeywordModal'
import NebulaCanvas from './components/canvas/NebulaCanvas'

const visibleEmployees = mockEmployees.filter((emp) => emp.hasPermission !== false)
const titles = [
  ['Discover Talent', 'in the Flow'],
  ['Find Your Next', 'Great Hire'],
  ['Navigate the', 'Talent Cosmos'],
  ['Unlock Team', 'Potential'],
  ['Where Talent', 'Meets Opportunity'],
]
const suggestions = [
  [Globe2, '国际化机票研发', '国际化研发'],
  [Search, '搜索算法与 NLP', '搜索算法'],
  [Briefcase, '商旅大客户系统', '大客户系统'],
]

function HeroTitle({ paused }) {
  const [index, setIndex] = useState(0)
  useEffect(() => {
    if (paused) return
    const id = setInterval(() => setIndex((i) => (i + 1) % titles.length), 30000)
    return () => clearInterval(id)
  }, [paused])
  const [top, bottom] = titles[index]
  return (
    <h1 className="hero-title">
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={top}
          className={bottom.length > 14 ? 'long-title' : ''}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.24 }}
        >
          <span>{top}</span>
          {bottom}
        </motion.span>
      </AnimatePresence>
    </h1>
  )
}

function Help({ close }) {
  return (
    <SlideOver variant="compact" title="使用指南" isOpen onClose={close}>
      <div className="guide">
        <section>
          <Rotate3d />
          <div>
            <h3>探索人才星云</h3>
            <p>
              拖动旋转网络，点击姓名或发光节点查看档案。细线展示空间结构，个人档案中的工作网络展示模拟协作关系。
            </p>
          </div>
        </section>
        <section>
          <SlidersHorizontal />
          <div>
            <h3>硬过滤</h3>
            <p>设置职级、事业部等必须满足的条件。也可以直接输入「上海 7 级以上的研发」。</p>
          </div>
        </section>
        <section>
          <Sparkles />
          <div>
            <h3>软匹配</h3>
            <p>描述项目经验或技能，匹配到的内容会在结果和档案中高亮。按 / 聚焦搜索，按 Esc 返回。</p>
          </div>
        </section>
        <footer>使用模拟员工数据 · Developed by Wenkai</footer>
      </div>
    </SlideOver>
  )
}

function initialDark() {
  try {
    return localStorage.getItem('talent-atlas:theme') === 'dark'
  } catch {
    return false
  }
}

export default function App() {
  const [dark, setDark] = useState(initialDark)
  const reduced = useReducedMotion()
  const [paused, setPaused] = useState(!!reduced)
  const [viewKey, setViewKey] = useState(0)
  const [composing, setComposing] = useState(false)
  const [query, setQuery] = useState('')
  const [settled, setSettled] = useState('')
  const [filters, setFilters] = useState([])
  const [modal, setModal] = useState(null)
  const [selected, setSelected] = useState(null)
  const [scope, setScope] = useState('all')
  const input = useRef(null)
  const searching = !composing && query.trim() !== settled
  const hasResults = !!settled || filters.length > 0
  const busy = !!modal || !!selected

  useEffect(() => {
    try {
      localStorage.setItem('talent-atlas:theme', dark ? 'dark' : 'light')
    } catch {
      /* session only */
    }
  }, [dark])
  useEffect(() => {
    if (composing) return
    const timer = setTimeout(() => setSettled(query.trim()), 300)
    return () => clearTimeout(timer)
  }, [query, composing])
  useEffect(() => {
    function shortcuts(event) {
      if (busy || event.isComposing) return
      if (
        event.key === '/' &&
        !event.metaKey &&
        !event.ctrlKey &&
        !event.altKey &&
        event.target !== input.current
      ) {
        event.preventDefault()
        input.current.focus()
      }
      if (event.key === 'Escape') clear()
    }
    document.addEventListener('keydown', shortcuts)
    return () => document.removeEventListener('keydown', shortcuts)
  }, [busy])
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [settled, filters])

  const parsed = useMemo(() => {
    const terms = parseQuery(settled)
    // Keep a manual choice visible and removable, but never score it twice.
    const unique = terms.structured.filter(
      (term) =>
        !filters.some(
          (f) =>
            f.type === term.type &&
            (term.type === 'level' ? f.value.min === term.value.min : f.value === term.value),
        ),
    )
    return { ...terms, structured: [...unique, ...filters] }
  }, [settled, filters])
  const results = useMemo(() => searchEmployees(mockEmployees, parsed), [parsed])
  const shown = scope === 'all' ? results : results.filter((e) => e.hasPermission !== false)
  const highlights = useMemo(() => expandSemanticPhrases(parsed.semantic.map((t) => t.label)), [parsed])
  const stop = paused || busy || searching
  function clear() {
    setQuery('')
    setSettled('')
    setFilters([])
    setScope('all')
  }
  function submit(text) {
    if (!text.trim() && !filters.length) {
      input.current.focus()
      return
    }
    setComposing(false)
    setQuery(text)
    setSettled(text.trim())
    input.current.blur()
    window.scrollTo(0, 0)
  }
  function resetView() {
    setViewKey((k) => k + 1)
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className={'atlas ' + (dark ? 'dark ' : '') + (hasResults ? 'results-mode' : 'home')}>
        <header className="topbar">
          <button
            className="brand"
            aria-label="Talent Atlas 首页"
            onClick={() => {
              clear()
              resetView()
            }}
          >
            <img src="/favicon.svg" width="40" height="40" alt="" />
            Talent Atlas
            <span>Internal</span>
          </button>
          <div className="utilities">
            <button className="help" aria-label="使用指南" onClick={() => setModal('help')}>
              <HelpCircle />
              <span>使用指南</span>
            </button>
            <i />
            <button
              className="icon"
              aria-label={dark ? '切换浅色模式' : '切换深色模式'}
              title={dark ? '切换浅色模式' : '切换深色模式'}
              onClick={() => setDark(!dark)}
            >
              {dark ? <Sun /> : <Moon />}
            </button>
          </div>
        </header>
        <main>
          <section className="intro" aria-label="人才搜索">
            {!hasResults && <HeroTitle paused={stop} />}
            <form
              role="search"
              onSubmit={(event) => {
                event.preventDefault()
                submit(query)
              }}
            >
              <Search className="lens" aria-hidden="true" />
              <input
                ref={input}
                value={query}
                onCompositionStart={() => setComposing(true)}
                onCompositionEnd={() => setComposing(false)}
                placeholder="描述你想找的人、技能或项目…"
                enterKeyHint="search"
                autoComplete="off"
                aria-label="搜索人才"
                onChange={(e) => {
                  setQuery(e.target.value)
                  if (!e.target.value.trim()) setSettled('')
                }}
              />
              {(query || filters.length > 0) && (
                <button
                  type="button"
                  className="icon clear"
                  aria-label="清空搜索"
                  onClick={() => {
                    clear()
                    input.current.focus()
                  }}
                >
                  <X />
                </button>
              )}
              <div className="filter-tools">
                <button
                  type="button"
                  title="设置必须满足的筛选条件"
                  aria-label="硬过滤"
                  onClick={() => setModal('filters')}
                >
                  <SlidersHorizontal />
                  硬过滤{filters.length > 0 && <b>{filters.length}</b>}
                </button>
                <button type="button" title="追加技能或项目关键词" onClick={() => setModal('semantic')}>
                  <Sparkles />
                  软匹配
                </button>
              </div>
              <button className="submit" aria-label="搜索" title="搜索">
                {searching ? <Loader2 className="animate-spin" /> : <ArrowRight />}
              </button>
            </form>
            {!hasResults ? (
              <div className="suggestions">
                {suggestions.map(([Icon, label, short], i) => {
                  const { text } = exampleQueries[i]
                  return (
                    <button key={label} onClick={() => submit(text)} title={text}>
                      <Icon />
                      <span>{label}</span>
                      <span className="short">{short}</span>
                      <ArrowUpRight />
                    </button>
                  )
                })}
              </div>
            ) : (
              <div className="conditions">
                {parsed.structured.length > 0 && (
                  <div>
                    <b>
                      <SlidersHorizontal />
                      硬过滤
                    </b>
                    {parsed.structured
                      .slice(0, parsed.structured.length - filters.length)
                      .map((c, i) => (
                        <span key={i}>{c.label}</span>
                      ))}
                    {filters.map((c) => (
                      <button
                        key={c.type}
                        aria-label={'移除' + c.label}
                        onClick={() => setFilters(filters.filter((f) => f.type !== c.type))}
                      >
                        {c.label}
                        <X />
                      </button>
                    ))}
                  </div>
                )}
                {parsed.semantic.length > 0 && (
                  <div className="soft">
                    <b>
                      <Sparkles />
                      软匹配
                    </b>
                    {parsed.semantic.map((c, i) => (
                      <span key={i}>{c.label}</span>
                    ))}
                  </div>
                )}
              </div>
            )}
          </section>
          {hasResults ? (
            <section className="matches" aria-label="搜索结果" aria-busy={searching}>
              <div className="list-head">
                <h2 aria-live="polite">
                  搜索结果 <span>{shown.length}</span>
                </h2>
                <div className="scope" role="group" aria-label="结果范围">
                  <button aria-pressed={scope === 'scoped'} onClick={() => setScope('scoped')}>
                    权限内
                  </button>
                  <button aria-pressed={scope === 'all'} onClick={() => setScope('all')}>
                    所有员工
                  </button>
                </div>
              </div>
              <ResultList results={shown} onSelect={setSelected} semanticHighlightPhrases={highlights} />
            </section>
          ) : (
            <>
              <NebulaCanvas
                key={viewKey}
                employees={visibleEmployees}
                paused={stop}
                dark={dark}
                onTalentClick={setSelected}
              />
              <div className="map-tools">
                <span>
                  <MousePointer2 />
                  拖动旋转 · 点击节点查看人才
                </span>
                <button className="icon" title="复位" aria-label="复位" onClick={resetView}>
                  <RotateCcw />
                </button>
                <button
                  className="icon"
                  title={paused ? '继续播放' : '暂停动画'}
                  aria-label={paused ? '继续播放' : '暂停动画'}
                  onClick={() => setPaused(!paused)}
                >
                  {paused ? <Play /> : <Pause />}
                </button>
              </div>
            </>
          )}
        </main>
        {selected && (
          <SlideOver isOpen title="人才档案" onClose={() => setSelected(null)}>
            <TalentDetail employee={selected} semanticHighlightPhrases={highlights} />
          </SlideOver>
        )}
        {modal === 'help' && <Help close={() => setModal(null)} />}
        {modal === 'filters' && (
          <CustomQueryModal
            isOpen
            filters={filters}
            onClose={() => setModal(null)}
            onApply={setFilters}
          />
        )}
        {modal === 'semantic' && (
          <AddSemanticKeywordModal
            isOpen
            onClose={() => setModal(null)}
            onAdd={(word) => submit([query.trim(), word].filter(Boolean).join(' '))}
          />
        )}
      </div>
    </MotionConfig>
  )
}
