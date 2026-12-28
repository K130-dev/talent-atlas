import { useEffect, useRef } from 'react'
import { X } from 'lucide-react'

// Native dialogs provide focus containment, Escape and focus restoration.
export default function SlideOver({ isOpen, title, onClose, children, variant = 'drawer' }) {
  const ref = useRef(null)
  useEffect(() => {
    const element = ref.current
    if (isOpen) element.showModal()
    return () => element.close()
  }, [isOpen])
  return (
    <dialog
      ref={ref}
      className={variant}
      aria-labelledby="panel-title"
      onCancel={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div className="panel-frame">
        <header>
          <h2 id="panel-title">{title}</h2>
          <button className="icon" aria-label="关闭" onClick={onClose}>
            <X />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  )
}
