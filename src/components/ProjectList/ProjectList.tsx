import { AlertTriangle, ChevronRight, Copy, ShieldAlert, Trash2, Truck } from 'lucide-react';
import { useSettings } from '../../contexts/SettingsContext';
import { projectNeedsAttention, type ProjectSummary } from '../../services/projectService';

interface Props {
  projects: ProjectSummary[];
  currentId?: string;
  onOpen: (id: string) => void;
  onDuplicate?: (p: ProjectSummary) => void;
  onDelete?: (p: ProjectSummary) => void;
  variant?: 'cards' | 'rows';
}

/** The user's saved projects (from Supabase), newest first. Only real fields are displayed. */
export function ProjectList({ projects, currentId, onOpen, onDuplicate, onDelete, variant = 'cards' }: Props) {
  const { t, lang } = useSettings();
  const locale = lang === 'pl' ? 'pl-PL' : lang === 'ru' ? 'ru-RU' : 'en-GB';

  if (projects.length === 0) {
    return (
      <div className="ns-panel px-6 py-10 text-center">
        <p className="text-[15px] text-muted">{t.projects_empty}</p>
      </div>
    );
  }

  const formatDate = (iso: string) =>
    new Date(iso).toLocaleString(locale, {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

  const renderSummaryBadges = (p: ProjectSummary) => {
    const s = p.summary;
    if (!s) return null;
    return (
      <>
        <span className="text-[13px] font-medium text-muted tabular-nums whitespace-nowrap">
          {s.volPct}% {t.dash_volume_pct}
        </span>
        {s.massPct > 100 ? (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-danger-soft text-danger text-[12px] font-semibold tabular-nums whitespace-nowrap">
            <AlertTriangle size={12} />
            {s.massPct}% · {t.projects_overweight}
          </span>
        ) : (
          <span className="text-[13px] text-muted tabular-nums whitespace-nowrap">
            {s.massPct}% {t.dash_mass_pct}
          </span>
        )}
        {s.unplacedCount > 0 && (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-danger-soft text-danger text-[12px] font-semibold tabular-nums whitespace-nowrap">
            <AlertTriangle size={12} />
            {s.unplacedCount} {t.dash_unplaced_short}
          </span>
        )}
        {s.looseCount > 0 && (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-warn-soft text-warn text-[12px] font-semibold tabular-nums whitespace-nowrap">
            <ShieldAlert size={12} />
            {s.looseCount} {t.report_strap}
          </span>
        )}
      </>
    );
  };

  if (variant === 'cards') {
    return (
      <ul className="space-y-3">
        {projects.map(p => {
          const isCurrent = p.id === currentId;
          const attention = projectNeedsAttention(p);
          return (
            <li
              key={p.id}
              className="group ns-panel min-w-0 overflow-hidden px-4 sm:px-5 py-3.5 sm:py-4 flex items-center gap-2 sm:gap-3 hover:shadow-float transition-shadow"
            >
              <button
                type="button"
                onClick={() => onOpen(p.id)}
                title={t.projects_open}
                className="flex-1 min-w-0 flex flex-col lg:flex-row lg:items-center gap-2 lg:gap-4 text-left rounded-control focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
              >
                <div className="flex items-center gap-3 min-w-0 lg:w-[32%]">
                  <div className="w-10 h-10 rounded-control bg-field flex items-center justify-center flex-shrink-0 text-muted group-hover:text-accent group-hover:bg-accent-soft transition-colors">
                    <Truck size={18} />
                  </div>
                  <div className="min-w-0 flex items-center gap-2">
                    <span className="text-[15px] font-semibold text-ink truncate">{p.name}</span>
                    {isCurrent && (
                      <span className="flex-shrink-0 text-[12px] font-semibold px-2 py-0.5 rounded-lg bg-accent-soft text-accent">
                        {t.projects_current}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 flex-1 min-w-0">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-lg bg-field text-[13px] font-medium text-ink truncate max-w-full">
                    {p.vehicleName}
                  </span>
                  <span className="text-[13px] font-medium text-muted tabular-nums whitespace-nowrap">
                    {p.units} {t.unit_pcs}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1.5 text-[13px] font-medium whitespace-nowrap ${
                      !p.planned ? 'text-muted' : attention ? 'text-danger' : 'text-ok'
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        !p.planned ? 'bg-line' : attention ? 'bg-danger' : 'bg-ok'
                      }`}
                    />
                    {p.planned ? t.projects_planned : t.projects_not_planned}
                  </span>
                  {renderSummaryBadges(p)}
                </div>

                <div className="flex items-center gap-2 lg:ml-auto flex-shrink-0">
                  <span className="text-[13px] text-muted tabular-nums whitespace-nowrap">
                    {formatDate(p.savedAt)}
                  </span>
                  <ChevronRight size={16} className="text-muted group-hover:text-accent transition-colors hidden sm:block" />
                </div>
              </button>

              {(onDuplicate || onDelete) && (
                <div className="flex items-center gap-1 flex-shrink-0">
                  {onDuplicate && (
                    <button
                      type="button"
                      onClick={() => onDuplicate(p)}
                      title={t.projects_duplicate}
                      aria-label={t.projects_duplicate}
                      className="p-2 rounded-control text-muted hover:text-accent hover:bg-accent-soft transition-colors"
                    >
                      <Copy size={16} />
                    </button>
                  )}
                  {onDelete && (
                    <button
                      type="button"
                      onClick={() => onDelete(p)}
                      title={t.projects_delete}
                      aria-label={t.projects_delete}
                      className="p-2 rounded-control text-muted hover:text-danger hover:bg-danger-soft transition-colors"
                    >
                      <Trash2 size={16} />
                    </button>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <ul className="ns-panel min-w-0 overflow-hidden divide-y divide-line/70">
      {projects.map(p => (
        <li
          key={p.id}
          className="group px-4 sm:px-6 py-4 flex items-center gap-3 sm:gap-4 hover:bg-field/60 transition-colors min-w-0"
        >
          <button
            type="button"
            onClick={() => onOpen(p.id)}
            title={t.projects_open}
            className="flex-1 min-w-0 flex items-center gap-3 sm:gap-4 text-left rounded-control focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
          >
            <div className="w-10 h-10 bg-field rounded-control flex items-center justify-center flex-shrink-0 text-muted group-hover:text-accent group-hover:bg-accent-soft transition-colors">
              <Truck size={18} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 text-[15px] font-semibold text-ink">
                <span className="truncate">{p.name}</span>
                {p.id === currentId && (
                  <span className="text-[12px] font-semibold px-2 py-0.5 rounded-lg bg-accent-soft text-accent flex-shrink-0">
                    {t.projects_current}
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-muted mt-1 tabular-nums">
                <span>{p.vehicleName} · {p.units} {t.unit_pcs} · {p.planned ? t.projects_planned : t.projects_not_planned} · {formatDate(p.savedAt)}</span>
                {renderSummaryBadges(p)}
              </div>
            </div>
            <ChevronRight size={16} className="ml-auto flex-shrink-0 text-muted group-hover:text-accent transition-colors hidden sm:block" />
          </button>
          {(onDuplicate || onDelete) && (
            <div className="flex items-center gap-1 flex-shrink-0">
              {onDuplicate && (
                <button
                  type="button"
                  onClick={() => onDuplicate(p)}
                  title={t.projects_duplicate}
                  aria-label={t.projects_duplicate}
                  className="p-2 rounded-control text-muted hover:text-accent hover:bg-accent-soft transition-colors"
                >
                  <Copy size={16} />
                </button>
              )}
              {onDelete && (
                <button
                  type="button"
                  onClick={() => onDelete(p)}
                  title={t.projects_delete}
                  aria-label={t.projects_delete}
                  className="p-2 rounded-control text-muted hover:text-danger hover:bg-danger-soft transition-colors"
                >
                  <Trash2 size={16} />
                </button>
              )}
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}
