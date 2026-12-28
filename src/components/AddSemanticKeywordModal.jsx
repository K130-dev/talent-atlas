import { useEffect, useRef, useState } from 'react'
import { Sparkles } from 'lucide-react'
import SlideOver from './SlideOver'

export default function AddSemanticKeywordModal({ isOpen, onClose, onAdd }) {
  const [value, setValue] = useState('')
  const input = useRef(null)
  useEffect(() => {
    if (isOpen) input.current.focus()
  }, [isOpen])
  return (
    <SlideOver isOpen={isOpen} title="软匹配" onClose={onClose} variant="compact">
      <form
        onSubmit={(event) => {
          event.preventDefault()
          if (value.trim()) {
            onAdd(value.trim())
            onClose()
          }
        }}
      >
        <div className="panel-body">
          <label htmlFor="keyword">添加技能或项目关键词，按相关度匹配人才。</label>
          <div className="keyword">
            <Sparkles />
            <input
              id="keyword"
              aria-label="软匹配关键词"
              ref={input}
              placeholder="例如，云原生、团队管理"
              value={value}
              onChange={(e) => setValue(e.target.value)}
            />
          </div>
          <div className="options">
            {['云原生', '高并发', '团队管理', '国际化'].map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => {
                  setValue(t)
                  input.current.focus()
                }}
              >
                {t}
              </button>
            ))}
          </div>
        </div>
        <footer>
          <button type="button" className="secondary" onClick={onClose}>
            取消
          </button>
          <button type="submit" className="primary" disabled={!value.trim()}>
            添加关键词
          </button>
        </footer>
      </form>
    </SlideOver>
  )
}
