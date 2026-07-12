export default function StatCard({
  label,
  value,
  emoji,
  valueClassName = "",
  iconBgClassName = "bg-saffron-soft",
}: {
  label: string;
  value: string | number;
  emoji: string;
  valueClassName?: string;
  iconBgClassName?: string;
}) {
  return (
    <div className="app-card p-5 flex items-center justify-between">
      <div>
        <div className="text-[11px] font-bold tracking-widest uppercase text-slate-muted mb-2">
          {label}
        </div>
        <div className={`text-2xl font-extrabold ${valueClassName}`}>{value}</div>
      </div>
      <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-2xl shrink-0 ${iconBgClassName}`}>
        {emoji}
      </div>
    </div>
  );
}
