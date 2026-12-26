import { useInfiniteQuery } from '@tanstack/react-query'
import { getList } from '../../services/api'

/** Paginated activity timeline with "load more". */
export function useActivity(filters = {}) {
  const query = useInfiniteQuery({
    queryKey: ['activity', filters],
    queryFn: ({ pageParam = 1 }) =>
      getList('/activity', { ...filters, page: pageParam, limit: 30 }),
    initialPageParam: 1,
    getNextPageParam: (lastPage, pages) => {
      const meta = lastPage?.meta
      if (meta && pages.length < meta.pages) return pages.length + 1
      return undefined
    },
  })

  const items = (query.data?.pages ?? []).flatMap((p) => p?.activity ?? [])

  return {
    items,
    isLoading: query.isLoading,
    isError: query.isError,
    hasMore: query.hasNextPage,
    loadMore: query.fetchNextPage,
    isFetchingMore: query.isFetchingNextPage,
  }
}
