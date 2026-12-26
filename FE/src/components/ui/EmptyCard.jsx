import { useContext, useState } from 'react'
import { SceneContext } from '../../context/SceneContext'
import { Card } from './Card'
import { pickPhoto } from '../../lib/images'
import { cn } from '../../lib/cn'

/** Empty state with a soft photo banner fading into the card. */
export function EmptyCard({ seed = 'empty', className, children }) {
  const [failed, setFailed] = useState(false)
  const scene = useContext(SceneContext)
  if (scene) {
    return (
      <Card className={cn('flex flex-col items-center gap-2 p-10 text-center', className)}>
        {children}
      </Card>
    )
  }
  return (
    <Card className={cn('overflow-hidden', className)}>
      <div className="relative h-32 bg-gradient-to-br from-accent/30 to-[color:var(--tint-2)]/20">
        {!failed && (
          <img
            src={pickPhoto(seed, undefined, 900, 300)}
            alt=""
            aria-hidden
            loading="lazy"
            onError={() => setFailed(true)}
            className="h-full w-full object-cover opacity-70"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-[color:var(--surface)]/40 to-[color:var(--bg)]" />
      </div>
      <div className="relative -mt-8 flex flex-col items-center gap-2 px-8 pb-8 text-center [&>svg]:rounded-2xl [&>svg]:bg-surface-strong [&>svg]:p-2 [&>svg]:box-content [&>svg]:text-accent">
        {children}
      </div>
    </Card>
  )
}
