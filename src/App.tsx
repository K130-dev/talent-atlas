import type { NetworkMode } from './domain/constellations.ts'
import { Nebula } from './components/Nebula.tsx'
import { useEffect, useState } from 'react'
import { NetworkBackdrop } from './components/NetworkField.tsx'
import { employees, restricted } from './data/employees.ts'
import { emptySearch, searchPeople } from './domain/search.ts'
import type { Employee, Hit, Search, Sort } from './domain/types.ts'
import { useStored, validHistory } from './storage.ts'
import {
  HistoryPanel,
  InfoPanel,
  Navigation,
  type Overlay,
  type Section,
} from './components/Navigation.tsx'
import { FilterPanel, SearchBox } from './components/SearchBox.tsx'
import { Empty, TalentCard, Toolbar, type View } from './components/Directory.tsx'
import { CompareTray, Comparison, Profile } from './components/Profile.tsx'
import type { Actions } from './components/Shared.tsx'

const directory = [...employees, ...restricted]
function toggle(ids: number[], id: number) {
  return ids.includes(id) ? ids.filter((n) => n !== id) : [...ids, id]
}

export default function App() {
  const [section, setSection] = useState<Section>('discover')
  const [mode, setMode] = useState<NetworkMode>('work')
  const [paused, setPaused] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  useEffect(() => {
    const preference = matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setPaused(preference.matches)
    preference.addEventListener('change', update)
    return () => preference.removeEventListener('change', update)
  }, [])
  const [queries, setQueries] = useState({ discover: emptySearch, saved: emptySearch })
  const [sort, setSort] = useState<Sort>('综合排序')
  const [overlay, setOverlay] = useState<Overlay | null>(null)
  const [trail, setTrail] = useState<(Hit & { via?: NetworkMode; mode?: NetworkMode })[]>([])
  const selected = trail.at(-1)
  const previous = trail.at(-2)?.person
  const [saved, setSaved] = useStored<number[]>(
    'saved',
    [],
    (v): v is number[] => Array.isArray(v) && v.every(Number.isInteger),
  )
  const [history, setHistory] = useStored<Search[]>('history', [], validHistory)
  const [view, setView] = useStored<View>('view', 'grid', (v): v is View => v === 'grid' || v === 'list')
  const [comparing, setComparing] = useState<number[]>([])
  const favorites = section === 'saved'
  const bookmarked = employees.filter((p) => saved.includes(p.id))
  const comparison = employees.filter((p) => comparing.includes(p.id))
  const people = favorites ? bookmarked : directory
  const search = favorites ? queries.saved : queries.discover
  const searching = Boolean(search.text.trim() || Object.keys(search.filters).length)
  const hits = searchPeople(people, search, sort)
  const title = searching
    ? '搜索结果'
    : favorites
      ? '收藏的人才'
      : search.visibleOnly
        ? '权限内人才'
        : '全部人才'

  function close() {
    setOverlay(null)
    setTrail([])
  }
  function navigate(next: Section) {
    setSection(next)
    window.scrollTo(0, 0)
  }
  function change(next: Search) {
    setQueries((prev) => ({ ...prev, [favorites ? 'saved' : 'discover']: next }))
  }
  function submit(next: Search, target = section) {
    const clean = { ...next, text: next.text.trim() }
    setQueries((prev) => ({ ...prev, [target === 'saved' ? 'saved' : 'discover']: clean }))
    if (clean.text || Object.keys(clean.filters).length) {
      setHistory((prev) =>
        [clean, ...prev.filter((s) => JSON.stringify(s) !== JSON.stringify(clean))].slice(0, 20),
      )
    }
    close()
    navigate(target)
  }
  function actionsFor(p: Employee): Actions {
    return {
      saved: saved.includes(p.id),
      comparing: comparing.includes(p.id),
      full: comparing.length >= 3,
      bookmark: () => setSaved((ids) => toggle(ids, p.id)),
      compare: () => setComparing((ids) => toggle(ids, p.id).slice(0, 3)),
    }
  }
  return (
    <>
      <Navigation
        section={section}
        savedCount={bookmarked.length}
        navigate={navigate}
        open={setOverlay}
      />
      <main className={section}>
        <div className="sky">
          {section !== 'discover' && <NetworkBackdrop />}
          <SearchBox
            search={search}
            change={change}
            section={section}
            submit={submit}
            filter={() => setOverlay('filter')}
          />
          {section === 'discover' && (
            <Nebula
              mode={mode}
              setMode={setMode}
              paused={paused}
              setPaused={setPaused}
              key={JSON.stringify([search, sort])}
              hits={hits}
              filtered={searching}
              search={search}
              change={change}
              open={(hit) => setTrail([hit])}
              library={() => navigate('library')}
              suspended={!!overlay || !!selected}
            />
          )}
        </div>
        <section className="container results" aria-label={title}>
          <Toolbar
            title={title}
            count={hits.length}
            favorites={favorites}
            visibleOnly={search.visibleOnly}
            onScope={() => change({ ...search, visibleOnly: !search.visibleOnly })}
            sort={sort}
            onSort={setSort}
            view={view}
            onView={setView}
          />
          {hits.length ? (
            <div className={'directory ' + view}>
              {hits.map((hit) => (
                <TalentCard
                  key={hit.person.id}
                  hit={hit}
                  open={() => setTrail([hit])}
                  mode={mode}
                  actionsFor={actionsFor}
                />
              ))}
            </div>
          ) : (
            <Empty
              savedEmpty={favorites && !bookmarked.length}
              reset={() =>
                favorites && !bookmarked.length
                  ? navigate('discover')
                  : change({ ...emptySearch, visibleOnly: search.visibleOnly })
              }
            />
          )}
        </section>
      </main>
      {comparison.length > 0 && (
        <CompareTray
          people={comparison}
          remove={(p) => actionsFor(p).compare()}
          clear={() => setComparing([])}
          open={() => setOverlay('comparison')}
        />
      )}
      {selected && !selected.person.restricted && (
        <Profile
          key={selected.person.id}
          previous={previous && !previous.restricted ? previous : undefined}
          back={() => setTrail(trail.slice(0, -1))}
          mode={selected.mode ?? mode}
          via={selected.via}
          setMode={(next) => setTrail([...trail.slice(0, -1), { ...selected, mode: next }])}
          follow={(person) => {
            const via = selected.mode ?? mode
            const match = hits.find((h) => h.person.id === person.id)
            const next = match ?? { person, matches: [], unmatched: [], score: null }
            setTrail([...trail, { ...next, via, mode: via }])
          }}
          hit={{ ...selected, person: selected.person }}
          actions={actionsFor(selected.person)}
          close={close}
          onSkill={(text) =>
            submit({ ...emptySearch, text, visibleOnly: queries.discover.visibleOnly }, 'discover')
          }
        />
      )}
      {overlay === 'filter' && (
        <FilterPanel people={people} search={search} close={close} apply={submit} />
      )}
      {overlay === 'comparison' && <Comparison people={comparison} close={close} />}
      {overlay === 'history' && (
        <HistoryPanel
          items={history}
          close={close}
          update={setHistory}
          replay={(s) => submit(s, 'discover')}
        />
      )}
      {(overlay === 'help' || overlay === 'account') && (
        <InfoPanel account={overlay === 'account'} close={close} />
      )}
    </>
  )
}
