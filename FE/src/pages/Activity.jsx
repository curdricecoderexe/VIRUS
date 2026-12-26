import { useActivity } from '../features/activity/useActivity'
import { ActivityFeed } from '../features/activity/ActivityFeed'
import { Card } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { Spinner } from '../components/ui/Spinner'
import { PageHero } from '../components/motion/PageHero'

export function Activity() {
  const { items, isLoading, isError, hasMore, loadMore, isFetchingMore } = useActivity()

  return (
    <div className="space-y-5">
      <PageHero
        page="activity"
        eyebrow="System"
        title="Everything you"
        accent="did"
        subtitle={<>A chronological log of everything you do in PersonalOS.</>}
      />

      <Card className="p-4 sm:p-5">
        {isLoading ? (
          <div className="grid place-items-center py-12">
            <Spinner />
          </div>
        ) : isError ? (
          <p className="py-10 text-center text-sm text-danger">
            Couldn't load activity.
          </p>
        ) : (
          <>
            <ActivityFeed items={items} />
            {hasMore && (
              <div className="mt-5 flex justify-center">
                <Button
                  variant="secondary"
                  size="sm"
                  loading={isFetchingMore}
                  onClick={() => loadMore()}
                >
                  Load more
                </Button>
              </div>
            )}
          </>
        )}
      </Card>
    </div>
  )
}
