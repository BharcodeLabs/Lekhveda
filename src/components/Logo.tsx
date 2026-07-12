export default function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <svg
        width={compact ? 30 : 34}
        height={compact ? 30 : 34}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0"
      >
        <rect width="40" height="40" rx="11" fill="#F97316" />
        <path
          d="M12 27V13a2 2 0 0 1 2-2h8.5a5.5 5.5 0 0 1 0 11H16v5a2 2 0 0 1-4 0Z"
          fill="white"
        />
        <circle cx="27" cy="27" r="2.4" fill="white" />
      </svg>
      <div className="leading-tight">
        <div className="font-display font-bold text-saffron-deep tracking-tight text-[1.35rem]">
          LEKHVEDA
        </div>
        {!compact && (
          <div className="text-[9px] font-bold tracking-[0.2em] uppercase text-slate-muted -mt-0.5">
            Sovereign Console
          </div>
        )}
      </div>
    </div>
  );
}
