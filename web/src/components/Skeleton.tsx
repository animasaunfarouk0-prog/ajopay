export default function Skeleton({ count = 3 }: { count?: number }) {
  return (
    <div className="space-y-4" role="status" aria-label="Loading">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="animate-pulse space-y-3 rounded-2xl bg-white p-5">
          <div className="h-4 w-1/2 rounded bg-slate-200" />
          <div className="h-3 w-3/4 rounded bg-slate-200" />
          <div className="h-3 w-1/3 rounded bg-slate-200" />
        </div>
      ))}
    </div>
  )
}