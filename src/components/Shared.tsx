import { useEffect, useRef, type ReactNode } from 'react'
import { Bookmark, Check, Plus, X } from 'lucide-react'
import type { Employee } from '../domain/types.ts'
import { splitHighlight } from '../domain/search.ts'

export function Portrait({ index }: { index: number }) {
  const x = ((index % 4) * 100) / 3
  const y = (Math.floor(index / 4) * 100) / 3
  return (
    <span aria-hidden="true" className="portrait" style={{ backgroundPosition: x + '% ' + y + '%' }} />
  )
}

export function Highlight({ text, phrases }: { text: string; phrases: string[] }) {
  return (
    <>
      {splitHighlight(text, phrases).map((part, index) =>
        index % 2 ? <mark key={index}>{part}</mark> : part,
      )}
    </>
  )
}

export function Panel({
  title,
  close,
  children,
  kind = 'drawer',
  footer,
}: {
  title: string
  close: () => void
  children: ReactNode
  kind?: 'drawer' | 'modal' | 'comparison'
  footer?: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return (
    <dialog
      className={'panel ' + kind}
      ref={ref}
      aria-labelledby="panel-heading"
      onCancel={close}
      onClick={(e) => {
        if (e.target === e.currentTarget) close()
      }}
    >
      <div className="panel-wrap">
        <header className="panel-head">
          <h2 id="panel-heading">{title}</h2>
          <button className="icon" aria-label="关闭" onClick={close}>
            <X />
          </button>
        </header>
        <div className="panel-content">{children}</div>
        {footer && <footer className="panel-foot">{footer}</footer>}
      </div>
    </dialog>
  )
}

export type Actions = {
  saved: boolean
  comparing: boolean
  full: boolean
  bookmark: () => void
  compare: () => void
}

export function SaveButton({
  person,
  actions,
  withText = false,
}: {
  person: Employee
  actions: Actions
  withText?: boolean
}) {
  const label = actions.saved ? '取消收藏' : '收藏'
  return (
    <button
      className={'save ' + (withText ? 'secondary' : 'icon')}
      aria-pressed={actions.saved}
      title={label}
      aria-label={label + person.name}
      onClick={actions.bookmark}
    >
      <Bookmark fill={actions.saved ? 'currentColor' : 'none'} />
      {withText && label}
    </button>
  )
}

export function CompareButton({ person, actions }: { person: Employee; actions: Actions }) {
  const label = actions.comparing ? '已加入对比' : '加入对比'
  const disabled = actions.full && !actions.comparing
  return (
    <button
      className="compare-action"
      aria-label={person.name + label}
      aria-pressed={actions.comparing}
      disabled={disabled}
      title={disabled ? '最多同时对比 3 人' : undefined}
      onClick={actions.compare}
    >
      {actions.comparing ? <Check /> : <Plus />}
      {label}
    </button>
  )
}
