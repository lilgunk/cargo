import { useState } from 'react';
import { Minus, Pencil, Plus, Trash2 } from 'lucide-react';
import { MAX_UNITS } from '../../algorithm/packCargo';
import { useSettings } from '../../contexts/SettingsContext';
import type { CargoStore } from '../../hooks/useCargoStore';
import type { CargoItem, RotationRule } from '../../types';

const SEARCH_FROM = 8; // a search field appears only on longer lists

/** The one list of cargo in the planner: quantity, edit, remove, and what the plan did with each item. */
export function CargoList({ store, editingId, onEdit }: {
  store: CargoStore; editingId: string | null; onEdit: (item: CargoItem) => void;
}) {
  const { cargoItems, updateCargo, removeCargo, clearAll, totalItems, totalWeight, plan, placed, selectedId, toggleSelected } = store;
  const { t } = useSettings();
  const [query, setQuery] = useState('');

  const placedCount = new Map<string, number>();
  for (const u of placed) placedCount.set(u.cargoId, (placedCount.get(u.cargoId) ?? 0) + 1);

  const multiStop = cargoItems.some(c => (c.stop ?? 1) > 1);
  const searchable = cargoItems.length >= SEARCH_FROM;
  const q = searchable ? query.trim().toLowerCase() : '';
  const shown = q ? cargoItems.filter(c => c.name.toLowerCase().includes(q)) : cargoItems;

  const rotationShort: Record<RotationRule, string> = {
    none: t.left_rot_none_short, horizontal: t.left_rot_horizontal_short, any: t.left_rot_any_short,
  };
  const iconBtn = 'w-6 h-6 rounded flex items-center justify-center text-gray-500 dark:text-slate-400 hover:bg-gray-200 dark:hover:bg-slate-700 disabled:opacity-30 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-500';
  const tag = 'px-1.5 py-px rounded text-[10px]';

  return (
    <section className="flex flex-col min-h-0 lg:flex-1 lg:min-h-[13rem]">
      <div className="flex items-center justify-between px-4 pt-3 pb-2">
        <h2 className="text-xs font-semibold text-gray-800 dark:text-gray-200">
          {t.left_list}{cargoItems.length > 0 && <span className="ml-1 font-normal text-gray-500 dark:text-slate-400">({cargoItems.length})</span>}
        </h2>
        {cargoItems.length > 1 && (
          <button onClick={() => { if (confirm(t.list_clear_confirm)) clearAll(); }}
            className="text-[11px] text-gray-500 dark:text-slate-400 hover:text-red-600 transition-colors">{t.list_clear}</button>
        )}
      </div>

      {searchable && (
        <div className="px-4 pb-2">
          <input type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder={t.list_search} aria-label={t.list_search}
            className="w-full px-2 py-1.5 rounded border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-xs text-gray-800 dark:text-gray-100 placeholder-gray-500 focus:outline-none focus:border-blue-500" />
        </div>
      )}

      <div className="flex-1 min-h-0 overflow-y-auto px-4 pb-2 space-y-1.5 max-h-80 lg:max-h-none">
        {cargoItems.length === 0 && (
          <p className="py-4 px-2 text-center text-[11px] leading-snug text-gray-500 dark:text-slate-400 border border-dashed border-gray-300 dark:border-slate-700 rounded-lg">
            {t.left_list_empty}
          </p>
        )}
        {shown.map(item => {
          const n = placedCount.get(item.id) ?? 0;
          const active = selectedId === item.id;
          return (
            <div key={item.id}
              className={`p-2 rounded-lg border transition-colors ${
                editingId === item.id ? 'border-amber-400 bg-amber-50 dark:bg-amber-950/20'
                  : active ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                  : 'border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800'
              }`}>
              <button onClick={() => toggleSelected(item.id)} aria-pressed={active} title={t.list_show}
                className="w-full flex items-start gap-2 text-left rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-500">
                <span className="w-3 h-3 rounded-sm flex-shrink-0 mt-0.5" style={{ backgroundColor: item.color }} />
                <span className="flex-1 min-w-0">
                  <span className="block text-xs font-medium leading-tight truncate text-gray-800 dark:text-gray-200" title={item.name}>{item.name}</span>
                  <span className="block text-[11px] text-gray-600 dark:text-slate-300 tabular-nums mt-0.5">{item.length} × {item.width} × {item.height} {t.left_mm} · {item.weight} {t.unit_kg}</span>
                </span>
                {plan && (
                  <span className={`${tag} flex-shrink-0 font-medium tabular-nums ${
                    n === item.quantity ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300' : 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300'
                  }`}>{n}/{item.quantity}</span>
                )}
              </button>
              <div className="flex flex-wrap gap-1 mt-1 empty:hidden">
                {item.rotation !== 'horizontal' && <span className={`${tag} bg-gray-200/70 dark:bg-slate-700 text-gray-700 dark:text-slate-300`}>{rotationShort[item.rotation]}</span>}
                {multiStop && <span className={`${tag} bg-violet-100 dark:bg-violet-900/30 text-violet-700 dark:text-violet-300`}>{t.left_stop_tag.replace('{n}', String(item.stop ?? 1))}</span>}
                {item.floorOnly && <span className={`${tag} bg-sky-100 dark:bg-sky-900/30 text-sky-800 dark:text-sky-300`}>{t.left_floor_only_tag}</span>}
                {!item.stackable && <span className={`${tag} bg-amber-100 dark:bg-amber-900/30 text-amber-800 dark:text-amber-300`}>{t.left_not_stackable_tag}</span>}
              </div>
              <div className="flex items-center mt-1">
                <button className={iconBtn} onClick={() => updateCargo(item.id, { quantity: item.quantity - 1 })} disabled={item.quantity <= 1} aria-label={`${t.list_less}: ${item.name}`}><Minus size={12} /></button>
                <span className="min-w-7 text-center text-xs font-semibold tabular-nums text-gray-800 dark:text-gray-100">{item.quantity}</span>
                <button className={iconBtn} onClick={() => updateCargo(item.id, { quantity: item.quantity + 1 })} disabled={totalItems >= MAX_UNITS} aria-label={`${t.list_more}: ${item.name}`}><Plus size={12} /></button>
                <span className="flex-1 text-[11px] text-gray-500 dark:text-slate-400">{t.unit_pcs}</span>
                <button className={iconBtn} onClick={() => onEdit(item)} title={t.list_edit} aria-label={`${t.list_edit}: ${item.name}`}><Pencil size={12} /></button>
                <button className={`${iconBtn} hover:text-red-600`} onClick={() => removeCargo(item.id)} title={t.list_remove} aria-label={`${t.list_remove}: ${item.name}`}><Trash2 size={12} /></button>
              </div>
            </div>
          );
        })}
        {q && shown.length === 0 && <p className="py-3 text-center text-[11px] text-gray-500 dark:text-slate-400">{t.projects_none_found}</p>}
      </div>

      <div className="flex justify-between px-4 py-2.5 border-t border-gray-200 dark:border-slate-700 text-[11px] text-gray-500 dark:text-slate-400 flex-shrink-0">
        <span>{t.left_total_items}: <b className="font-medium text-gray-800 dark:text-gray-200 tabular-nums">{totalItems} {t.unit_pcs}</b></span>
        <b className="font-medium text-gray-800 dark:text-gray-200 tabular-nums">{Number(totalWeight.toFixed(1))} {t.unit_kg}</b>
      </div>
    </section>
  );
}
