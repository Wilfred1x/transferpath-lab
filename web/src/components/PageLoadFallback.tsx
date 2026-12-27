export function PageLoadFallback() {
  return (
    <div className="flex min-h-[12rem] items-center justify-center" role="status" aria-live="polite">
      <p className="text-sm text-zinc-600 dark:text-zinc-400">Loading page…</p>
    </div>
  )
}