export const Card = ({ children, className = '', padding = 'p-5' }) => (
  <div
    className={`bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl shadow-sm ${padding} ${className}`}
  >
    {children}
  </div>
);

export const StatCard = ({ title, value, icon: Icon, subtitle, trend, color = 'primary' }) => {
  const colors = {
    primary: 'bg-primary-50 text-primary-600 dark:bg-primary-950/60 dark:text-primary-400',
    emerald: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400',
    amber: 'bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400',
    rose: 'bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400',
    sky: 'bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-400',
  };

  return (
    <Card className="flex items-start justify-between gap-4">
      <div className="min-w-0">
        <p className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400 truncate">
          {title}
        </p>
        <p className="mt-2 text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">{value}</p>
        {subtitle && (
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 truncate">{subtitle}</p>
        )}
        {trend && <p className="mt-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">{trend}</p>}
      </div>
      {Icon && (
        <div className={`p-3 rounded-xl shrink-0 ${colors[color] || colors.primary}`}>
          <Icon className="w-5 h-5" />
        </div>
      )}
    </Card>
  );
};
