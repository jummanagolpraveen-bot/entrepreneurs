export type BadgeVariant = 'paid' | 'overdue' | 'due';

export function StatusBadge({
  variant,
  label,
}: {
  variant: BadgeVariant;
  label: string;
}) {
  const styles: Record<BadgeVariant, string> = {
    paid: 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950/70 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
    overdue:
      'bg-red-100 text-red-900 dark:bg-red-950/70 dark:text-red-300 border-red-200 dark:border-red-800',
    due: 'bg-amber-100 text-amber-900 dark:bg-amber-950/70 dark:text-amber-300 border-amber-200 dark:border-amber-800',
  };

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-bold tracking-tight ${styles[variant]}`}
    >
      {label}
    </span>
  );
}
