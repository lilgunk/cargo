import { Copy, Trash2 } from 'lucide-react';
import { useSettings } from '../../contexts/SettingsContext';
import type { ProjectSummary } from '../../services/projectService';

interface Props {
  projects: ProjectSummary[];
  currentId?: string;
  onOpen: (id: string) => void;
  onDuplicate?: (p: ProjectSummary) => void;
  onDelete?: (p: ProjectSummary) => void;
  variant?: 'cards' | 'rows';
}

const shortVan = (name: string) =>
  name.replace(/^Mercedes\s+/i, '').replace(/\s+311 CDI/i, '');

/**
 * Clean, calm project rows modeled after the reference layout:
 * Name & save date | Vehicle & units | Real volume bar + % | Plain status | Subtle actions.
 * No icon-in-box clutter, no rainbow pill overload.
 */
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

  const renderStatus = (p: ProjectSummary) => {
    if (!p.planned) {
      return <span className="text-[13px] text-muted">{t.projects_not_planned}</span>;
    }
    const s = p.summary;
    if (s && s.unplacedCount > 0) {
      return (
        <span className="text-[13px] font-semibold text-danger tabular-nums">
          {s.unplacedCount} {t.dash_unplaced_short}
        </span>
      );
    }
    if (s && s.massPct > 100) {
      return (
        <span className="text-[13px] font-semibold text-danger tabular-nums">
          {t.projects_overweight}
        </span>
      );
    }
    if (s && s.looseCount > 0) {
      return (
        <span className="text-[13px] font-medium text-warn tabular-nums">
          {t.projects_straps.replace('{n}', String(s.looseCount))}
        </span>
      );
    }
    return <span className="text-[13px] font-medium text-ok">{t.projects_planned}</span>;
  };

  const isCards = variant === 'cards';

  return (
    <ul className={isCards ? 'space-y-2.5' : 'ns-panel min-w-0 overflow-hidden divide-y divide-line/60'}>
      {projects.map(p => {
        const isCurrent = p.id === currentId;
        const volPct = p.summary?.volPct;

        return (
          <li
            key={p.id}
            className={
              isCards
                ? 'group ns-panel min-w-0 px-4 sm:px-5 py-3.5 flex items-center gap-3 hover:border-accent/40 transition-colors'
                : 'group px-4 sm:px-5 py-3.5 flex items-center gap-3 hover:bg-field/50 transition-colors min-w-0'
            }
          >
            <button
              type="button"
              onClick={() => onOpen(p.id)}
              title={t.projects_open}
              className="flex-1 min-w-0 grid grid-cols-1 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(110px,0.9fr)_minmax(96px,auto)] items-center gap-2 sm:gap-4 text-left rounded-control focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
            >
              {/* 1. Name + save date (tells copies of one project apart) */}
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-[15px] font-semibold text-ink group-hover:text-accent transition-colors truncate">
                    {p.name}
                  </span>
                  {isCurrent && (
                    <span className="flex-shrink-0 text-[12px] font-medium text-accent">
                      · {t.projects_current}
                    </span>
                  )}
                </div>
                <time dateTime={p.savedAt} className="block text-[13px] text-muted tabular-nums">
                  {formatDate(p.savedAt)}
                </time>
              </div>

              {/* 2. Vehicle + units */}
              <div className="text-[13px] text-muted tabular-nums truncate">
                <span className="text-ink/85 font-medium">{shortVan(p.vehicleName)}</span>
                {' · '}
                {p.units} {t.unit_pcs}
              </div>

              {/* 3. Volume fill — neutral; problems are named in the status column */}
              <div className={`items-center gap-2.5 tabular-nums ${p.planned && volPct != null ? 'flex' : 'hidden sm:flex'}`}>
                {p.planned && volPct != null && (
                  <>
                    <div className="h-1.5 flex-1 min-w-[60px] max-w-[120px] rounded-full bg-field overflow-hidden">
                      <div
                        className="h-full rounded-full bg-accent"
                        style={{ width: `${Math.min(100, Math.max(4, volPct))}%` }}
                      />
                    </div>
                    <span className="text-[13px] font-semibold w-9 text-right text-ink">
                      {volPct}%
                    </span>
                  </>
                )}
              </div>

              {/* 4. Plain status */}
              <div className="sm:text-right whitespace-nowrap">
                {renderStatus(p)}
              </div>
            </button>

            {(onDuplicate || onDelete) && (
              <div className="flex items-center gap-0.5 flex-shrink-0 opacity-70 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                {onDuplicate && (
                  <button
                    type="button"
                    onClick={() => onDuplicate(p)}
                    title={t.projects_duplicate}
                    aria-label={t.projects_duplicate}
                    className="p-2 rounded-control text-muted hover:text-ink hover:bg-field transition-colors"
                  >
                    <Copy size={15} />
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
                    <Trash2 size={15} />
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
