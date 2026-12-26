import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { dashboardApi } from './api'
import { WIDGET_REGISTRY } from './widgetRegistry'

const KEY = ['dashboard']
const ALL_KEYS = Object.keys(WIDGET_REGISTRY)

/**
 * Loads the dashboard payload and manages the widget layout with optimistic,
 * debounced persistence.
 *
 * The query cache is the single source of truth for `layout`; `pending` holds
 * an in-flight optimistic layout so edits feel instant without mirroring
 * server state into component state.
 */
export function useDashboard() {
  const qc = useQueryClient()

  const query = useQuery({
    queryKey: KEY,
    queryFn: () => dashboardApi.get(ALL_KEYS),
  })

  const [pending, setPending] = useState(null)

  const save = useMutation({
    mutationFn: dashboardApi.saveLayout,
    onSuccess: (serverLayout) => {
      if (serverLayout) {
        qc.setQueryData(KEY, (prev) => (prev ? { ...prev, layout: serverLayout } : prev))
      }
      setPending(null)
    },
    onError: () => setPending(null),
  })

  const timer = useRef()
  const saveMutate = save.mutate
  const schedule = useCallback(
    (next) => {
      setPending(next)
      clearTimeout(timer.current)
      timer.current = setTimeout(() => saveMutate(next), 500)
    },
    [saveMutate],
  )
  useEffect(() => () => clearTimeout(timer.current), [])

  const serverLayout = query.data?.layout
  const layout = useMemo(
    () => pending ?? serverLayout ?? [],
    [pending, serverLayout],
  )

  const reorder = useCallback(
    (orderedKeys) => {
      const byKey = new Map(layout.map((w) => [w.key, w]))
      schedule(orderedKeys.map((key, i) => ({ ...byKey.get(key), order: i })))
    },
    [layout, schedule],
  )

  const toggleVisible = useCallback(
    (key) => schedule(layout.map((w) => (w.key === key ? { ...w, visible: !w.visible } : w))),
    [layout, schedule],
  )

  const setSpan = useCallback(
    (key, span) => schedule(layout.map((w) => (w.key === key ? { ...w, span } : w))),
    [layout, schedule],
  )

  return {
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    date: query.data?.date,
    widgets: query.data?.widgets ?? {},
    layout,
    reorder,
    toggleVisible,
    setSpan,
    refetch: query.refetch,
  }
}
