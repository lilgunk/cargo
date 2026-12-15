import { useEffect, useState } from 'react';
import { ChevronUp, X } from 'lucide-react';
import { useSettings } from '../../contexts/SettingsContext';
import type { CargoStore } from '../../hooks/useCargoStore';

const INLINE = 4; // cargo names shown directly; the rest opens in a pop-up

function Mark({ className, label }: { className: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5 whitespace-nowrap text-[11px] text-gray-600 dark:text-slate-400">
      <span className={`w-2.5 h-2.5 rounded-sm ${className}`} />{label}
    </span>
  );
}

/** One line of fixed height under the 3D view, however long the cargo list is. */
export function CargoLegend({ store, current, pallets, noStack, arches }: {
  store: CargoStore; current: boolean; pallets: boolean; noStack: boolean; arches: boolean;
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

  // the highlighted item always stays visible
  const selected = cargoItems.find(c => c.id === selectedId);
  const first = cargoItems.slice(0, INLINE);
  const inline = selected && !first.includes(selected) ? [selected, ...first.slice(0, INLINE - 1)] : first;

  const chip = (active: boolean) => `flex items-center gap-1.5 min-w-0 px-1.5 py-0.5 rounded-md text-[11px] transition-colors ${
    active ? 'bg-blue-100 dark:bg-blue-900/40 text-blue-800 dark:text-blue-200' : 'text-gray-700 dark:text-slate-300 hover:bg-gray-100 dark:hover:bg-slate-800'
  }`;

  return (
    <div className="relative flex-shrink-0 h-8 mb-1 px-4 flex items-center gap-1" data-testid="cargo-legend">
      <div className="flex items-center gap-1 min-w-0 overflow-hidden">
        {inline.map(c => (
          <button key={c.id} onClick={() => toggleSelected(c.id)} aria-pressed={c.id === selectedId} title={c.name} className={chip(c.id === selectedId)}>
            <span className="w-2.5 h-2.5 rounded-sm flex-shrink-0" style={{ backgroundColor: c.color }} />
            <span className="truncate max-w-24">{c.name}</span>
          </button>
        ))}
      </div>
      {cargoItems.length > INLINE && (
        <button onClick={() => setOpen(o => !o)} aria-expanded={open}
          className="flex items-center gap-1 flex-shrink-0 px-2 py-0.5 rounded-md border border-gray-300 dark:border-slate-600 text-[11px] font-medium text-gray-700 dark:text-slate-200 hover:bg-gray-100 dark:hover:bg-slate-800">
          {t.legend_more.replace('{n}', String(cargoItems.length))}
          <ChevronUp size={12} className={`transition-transform ${open ? 'rotate-180' : ''}`} />
        </button>
      )}
      {selected && (
        <button onClick={() => toggleSelected(selected.id)} className="flex items-center gap-1 flex-shrink-0 px-1.5 py-0.5 text-[11px] text-blue-700 dark:text-blue-300 hover:underline">
          <X size={11} />{t.legend_clear}
        </button>
      )}
      <div className="flex-1" />
      <div className="hidden xl:flex items-center gap-3 flex-shrink-0">
        {current && <Mark className="bg-blue-600" label={t.step_highlight} />}
        {pallets && <Mark className="bg-[#c9a067]" label={t.legend_pallet} />}
        {noStack && <Mark className="border-2 border-red-500" label={t.left_not_stackable_tag} />}
        {arches && <Mark className="bg-amber-400/50 border border-amber-500" label={t.legend_arches} />}
      </div>

      {open && (
        <>
          <div className="fixed inset-0 z-20" onClick={() => setOpen(false)} />
          <div className="absolute z-30 bottom-full left-4 mb-1 w-80 max-w-[calc(100%-2rem)] max-h-64 overflow-y-auto p-1.5 rounded-xl border border-gray-200 dark:border-slate-600 bg-white dark:bg-slate-800 shadow-xl">
            {cargoItems.map(c => (
              <button key={c.id} onClick={() => { toggleSelected(c.id); setOpen(false); }} aria-pressed={c.id === selectedId}
                className={`w-full ${chip(c.id === selectedId)} py-1.5`}>
                <span className="w-2.5 h-2.5 rounded-sm flex-shrink-0" style={{ backgroundColor: c.color }} />
                <span className="flex-1 truncate text-left">{c.name}</span>
                <span className="tabular-nums text-gray-500 dark:text-slate-400">{c.quantity} {t.unit_pcs}</span>
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
