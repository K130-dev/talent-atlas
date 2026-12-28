import { useSyncExternalStore } from 'react'

const compactWidth = matchMedia('(max-width:700px)')
function subscribe(listener: () => void) {
  compactWidth.addEventListener('change', listener)
  return () => compactWidth.removeEventListener('change', listener)
}

export function useCompact() {
  return useSyncExternalStore(subscribe, () => compactWidth.matches)
}
