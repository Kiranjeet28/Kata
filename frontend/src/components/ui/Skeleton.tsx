export type LoadingVariant = 'inline' | 'card' | 'table' | 'page'

const lengths: Record<LoadingVariant, string[]> = {
  inline: ['w-24'],
  card: ['w-2/3', 'w-full', 'w-1/2'],
  table: ['w-full', 'w-full', 'w-full'],
  page: ['w-1/3', 'w-full', 'w-3/4', 'w-full'],
}

export function Skeleton({ variant = 'inline' }: { variant?: LoadingVariant }) {
  return (
    <div aria-hidden="true" data-skeleton={variant} className="grid gap-2">
      {lengths[variant].map((width, index) => (
        <span key={index} className={'block h-3 max-w-full animate-pulse rounded-md bg-border motion-reduce:animate-none ' + width} />
      ))}
    </div>
  )
}
