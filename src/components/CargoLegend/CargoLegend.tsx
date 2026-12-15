import { useEffect, useState } from 'react';
import { ChevronUp, X } from 'lucide-react';
import { useSettings } from '../../contexts/SettingsContext';
import type { CargoStore } from '../../hooks/useCargoStore';

const INLINE = 4; // cargo names shown directly; the rest opens in a pop-up

function Mark({ className, label }: { className: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5 whitespace-nowrap text-[13px] text-muted">
      <span className={`w-2.5 h-2.5 rounded-sm flex-shrink-0 ${className}`} />
      {label}
    </span>
  );
}

/** Strictly one line of fixed height under the 3D view, however long the cargo list is. */
export function CargoLegend({ store, current, pallets, noStack, arches, className = '' }: {
  store: CargoStore;
  current: boolean;
  pallets: boolean;
  noStack: boolean;
  arches: boolean;
  className?: string;
}) {
  const { cargoItems, selectedId, toggleSelected } = store;
  const { t } = useSettings();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  if (cargoItems.length === 0) return null;

  const hasMarks = current || pallets || noStack || arches;
  const marks = (
    <>
      {current && <Mark className="bg-accent" label={t.step_highlight} />}
      {pallets && <Mark className="bg-[#c9a067]" label={t.legend_pallet} />}
      {noStack && <Mark className="border-2 border-danger" label={t.left_not_stackable_tag} />}
      {arches && <Mark className="bg-amber-400/50 border border-amber-500" label={t.legend_arches} />}
    </>
  );

  // the highlighted item always stays visible
  const selected = cargoItems.find(c => c.id === selectedId);
  const first = cargoItems.slice(0, INLINE);
  const inline = selected && !first.includes(selected) ? [selected, ...first.slice(0, INLINE - 1)] : first;

  const chip = (active: boolean) =>
    `flex items-center gap-1.5 min-w-0 px-2 py-1 rounded-lg text-[13px] transition-colors whitespace-nowrap ${
      active
        ? 'bg-accent-soft text-accent font-semibold'
        : 'text-ink hover:bg-field'
    }`;

  return (
    <div
      className={`relative flex-shrink-0 h-10 px-3 flex items-center gap-1.5 ${className}`}
      data-testid="cargo-legend"
    >
      <div className="hidden xl:flex items-center gap-1 min-w-0 overflow-hidden">
        {inline.map((c, i) => (
          <button
            key={c.id}
            type="button"
            onClick={() => toggleSelected(c.id)}
            aria-pressed={c.id === selectedId}
            title={c.name}
            className={`${chip(c.id === selectedId)} ${i > 1 ? 'hidden min-[1400px]:flex' : ''}`}
          >
            <span className="w-2.5 h-2.5 rounded-sm flex-shrink-0" style={{ backgroundColor: c.color }} />
            <span className="truncate max-w-[84px]">{c.name}</span>
          </button>
        ))}
      </div>

      {/* On narrow screens (< xl, e.g. 360px & 1024px between panels), show the full legend toggle cleanly without squeezing or truncating */}
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        aria-expanded={open}
        className={`${cargoItems.length > INLINE ? '' : hasMarks ? '2xl:hidden' : 'xl:hidden'} flex items-center gap-1 flex-shrink-0 px-2.5 py-1 rounded-lg bg-field hover:bg-accent-soft text-[13px] font-semibold text-ink transition-colors whitespace-nowrap`}
      >
        {t.legend_more.replace('{n}', String(cargoItems.length))}
        <ChevronUp size={13} className={`transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {selected && (
        <button
          type="button"
          onClick={() => toggleSelected(selected.id)}
          className="flex items-center gap-1 flex-shrink-0 px-1.5 py-1 text-[13px] font-semibold text-accent hover:underline whitespace-nowrap"
        >
          <X size={13} />
          <span>{t.legend_clear}</span>
        </button>
      )}

      <div className="flex-1" />

      {hasMarks && <div className="hidden 2xl:flex items-center gap-3 flex-shrink-0">{marks}</div>}

      {open && (
        <>
          <div className="fixed inset-0 z-20" onClick={() => setOpen(false)} />
          <div className="absolute z-30 bottom-full left-3 mb-2 w-80 max-w-[calc(100%-1.5rem)] max-h-64 overflow-y-auto p-1.5 rounded-panel border border-line/80 bg-panel shadow-float animate-fade-in">
            {cargoItems.map(c => (
              <button
                key={c.id}
                type="button"
                onClick={() => { toggleSelected(c.id); setOpen(false); }}
                aria-pressed={c.id === selectedId}
                className={`w-full ${chip(c.id === selectedId)} py-2`}
              >
                <span className="w-3 h-3 rounded-sm flex-shrink-0" style={{ backgroundColor: c.color }} />
                <span className="flex-1 truncate text-left">{c.name}</span>
                <span className="tabular-nums text-muted flex-shrink-0">{c.quantity} {t.unit_pcs}</span>
              </button>
            ))}
            {hasMarks && (
              <div className="2xl:hidden flex flex-wrap gap-x-4 gap-y-1.5 mt-1 px-2 pt-2 pb-1 border-t border-line/70">{marks}</div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
