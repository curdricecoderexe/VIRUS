import { VISION_GALLERY, photo } from '../../lib/images'
import { cn } from '../../lib/cn'

/** A row of free photos to pick from instead of uploading one. */
export function GalleryPicker({ value, onPick }) {
  return (
    <div className="mt-3">
      <p className="mb-1.5 text-[11px] font-medium text-muted">Or pick one from the gallery</p>
      <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-6 xl:grid-cols-12">
        {VISION_GALLERY.map((g) => {
          const url = photo(g.id, 800, 600)
          return (
            <button
              key={g.id}
              type="button"
              title={g.caption}
              onClick={() => onPick(url, g.caption)}
              className={cn(
                'group relative aspect-[4/3] overflow-hidden rounded-xl ring-2 ring-transparent transition',
                value === url ? 'ring-accent' : 'hover:ring-hairline-strong',
              )}
            >
              <img src={photo(g.id, 240, 180)} alt={g.caption} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110" />
            </button>
          )
        })}
      </div>
    </div>
  )
}
