export function PageHead({
  title,
  subtitle,
  actions,
  dockActions = false,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  /** On phones, keep the actions in reach above the tab bar: for long forms. */
  dockActions?: boolean;
}) {
  return (
    <div className="mb-4 flex flex-col gap-3 sm:mb-6 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}
      </div>
      {actions && (
        <div data-dock={dockActions || undefined} className={`page-actions flex flex-wrap items-center gap-2 ${dockActions ? 'dock' : ''}`}>
          {actions}
        </div>
      )}
    </div>
  );
}
