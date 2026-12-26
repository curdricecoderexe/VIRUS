import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { get } from '../../services/api'

/** Debounce a changing value. */
function useDebounced(value, delay = 200) {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(t)
  }, [value, delay])
  return debounced
}

/**
 * Live global-search results for the command palette.
 * Returns `{ groups, total, isFetching }`; empty until the query is 2+ chars.
 */
export function useGlobalSearch(rawQuery) {
  const q = useDebounced(rawQuery.trim(), 200)
  const enabled = q.length >= 2

  const query = useQuery({
    queryKey: ['search', q],
    queryFn: () => get('/search', { q }),
    enabled,
    staleTime: 10_000,
    placeholderData: (prev) => prev,
  })

  return {
    groups: enabled ? query.data?.groups ?? [] : [],
    total: enabled ? query.data?.total ?? 0 : 0,
    isFetching: enabled && query.isFetching,
    active: enabled,
  }
}
