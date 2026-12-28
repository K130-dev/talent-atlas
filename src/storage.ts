import { useEffect, useState } from 'react'
import { fields } from './domain/search.ts'
import type { Search } from './domain/types.ts'

export function validHistory(value: unknown): value is Search[] {
  return (
    Array.isArray(value) &&
    value.length <= 20 &&
    value.every(
      (s) =>
        s &&
        typeof s.text === 'string' &&
        typeof s.visibleOnly === 'boolean' &&
        s.filters &&
        typeof s.filters === 'object' &&
        !Array.isArray(s.filters) &&
        Object.entries(s.filters).every(
          ([field, values]) =>
            Object.hasOwn(fields, field) &&
            Array.isArray(values) &&
            values.every((v) => typeof v === 'string'),
        ),
    )
  )
}

export function useStored<T>(key: string, initial: T, valid: (value: unknown) => value is T) {
  const name = 'atlas:v1:' + key
  const [value, set] = useState<T>(() => {
    try {
      const data: unknown = JSON.parse(localStorage.getItem(name) ?? 'null')
      if (valid(data)) return data
    } catch {
      /* A corrupt entry or blocked storage should not prevent browsing. */
    }
    return initial
  })
  useEffect(() => {
    try {
      localStorage.setItem(name, JSON.stringify(value))
    } catch {
      /* Keep session state when storage is unavailable. */
    }
  }, [name, value])
  return [value, set] as const
}
