export default function StatCard({
  label,
  value,
  emoji,
  accent = "cyan",
}: {
  label: string;
  value: string | number;
  emoji: string;
  accent?: "cyan" | "emerald" | "royal";
}) {
  const accentClass = {
    cyan: "text-cyan-glow",
    emerald: "text-emerald-success",
    royal: "text-royal",
  }[accent];

  return (
    <div className="glass-card p-6">
      <div className="flex items-center justify-between mb-4">
        <span className="text-2xl">{emoji}</span>
      </div>
      <div className={`text-3xl font-extrabold ${accentClass}`}>{value}</div>
      <div className="text-sm text-slate-muted mt-1">{label}</div>
    </div>
  );
}
