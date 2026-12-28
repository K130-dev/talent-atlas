import { useState } from 'react'
import { Check, SlidersHorizontal } from 'lucide-react'
import { mockEmployees, BU_OPTIONS, PSTN_SQNC_OPTIONS, EDCTN_OPTIONS } from '../data/mockData'
import SlideOver from './SlideOver'

// Use exactly the field names and values understood by searchEmployees.
const groups = [
  ['level', '当前级别', [5, 6, 7, 8].map((min) => ({ label: min + ' 级及以上', value: { min } }))],
  ['bu', '事业部', BU_OPTIONS.map((value) => ({ value, label: value.replace(/^\w+-/, '') }))],
  ['pstn_sqnc', '职务序列', PSTN_SQNC_OPTIONS.map(({ code, name }) => ({ value: code, label: name }))],
  [
    'location',
    '工作城市',
    [...new Set(mockEmployees.map((p) => p.location))].map((value) => ({ value, label: value })),
  ],
  ['edctn', '最高学历', EDCTN_OPTIONS.map((value) => ({ value, label: value }))],
  ['source', '入职来源', ['校招', '社招'].map((value) => ({ value, label: value }))],
]

export default function CustomQueryModal({ isOpen, onClose, filters, onApply }) {
  const [draft, setDraft] = useState(filters)
  function toggle(type, option, active) {
    const others = draft.filter((f) => f.type !== type)
    setDraft(active ? others : [...others, { type, ...option }])
  }
  return (
    <SlideOver isOpen={isOpen} title="硬过滤" onClose={onClose} variant="drawer filters">
      <div className="panel-body">
        <p className="note">
          <SlidersHorizontal />
          结果须同时满足所选条件和搜索框中的硬过滤条件。
        </p>
        {groups.map(([type, title, options]) => (
          <fieldset key={type}>
            <legend>{title}</legend>
            <div className="options">
              {options.map((item) => {
                const active = draft.some((f) => f.type === type && f.label === item.label)
                return (
                  <button
                    key={item.label}
                    aria-pressed={active}
                    onClick={() => toggle(type, item, active)}
                  >
                    {active && <Check />}
                    {item.label}
                  </button>
                )
              })}
            </div>
          </fieldset>
        ))}
      </div>
      <footer>
        <button className="secondary" onClick={() => setDraft([])}>
          重置
        </button>
        <button
          className="primary"
          onClick={() => {
            onApply(draft)
            onClose()
          }}
        >
          应用筛选{draft.length > 0 && ' · ' + draft.length}
        </button>
      </footer>
    </SlideOver>
  )
}
