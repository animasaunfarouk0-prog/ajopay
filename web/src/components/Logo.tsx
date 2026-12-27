export default function Logo({ light = false }: { light?: boolean }) {
  return (
    <div className={`inline-flex items-center gap-3 text-3xl font-bold ${light ? 'text-white' : 'text-navy'}`}>
      <span className="relative">
        <svg viewBox="0 0 40 40" className="h-10 w-10" aria-hidden="true">
          <circle cx="20" cy="20" r="20" fill="currentColor" />
          <path d="M12 24l8-8 8 8" fill="none" strokeWidth="4" strokeLinecap="round"
            className={light ? 'stroke-navy' : 'stroke-white'} />
        </svg>
        <span className="absolute -right-1 -top-1 h-3 w-3 rounded-full bg-mint" />
      </span>
      ajopay
    </div>
  )
}