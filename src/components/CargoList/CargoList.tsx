import { useState } from 'react';
import { Minus, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { MAX_UNITS } from '../../algorithm/packCargo';
import { useSettings } from '../../contexts/SettingsContext';
import type { CargoStore } from '../../hooks/useCargoStore';
import type { CargoItem, RotationRule } from '../../types';

const SEARCH_FROM = 8; // a search field appears only on longer lists

/** Pick crisp dark navy or white ink for the quantity badge inside each cargo colour swatch. */
function swatchInk(hex: string): string {
  const h = hex.replace('#', '');
  if (h.length !== 6) return '#000D38';
  const r = parseInt(h.slice(0, 2), 16) / 255;
  const g = parseInt(h.slice(2, 4), 16) / 255;
  const b = parseInt(h.slice(4, 6), 16) / 255;
  const lin = (c: number) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  const lum = 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  return lum > 0.34 ? '#000D38' : '#FFFFFF';
}

/** Clean scannable cargo rows: 36px colour square with qty, name, dims/weight, and placed n/m. */
export function CargoList({ store, editingId, onEdit, onOpenAdd }: {
  store: CargoStore;
  editingId: string | null;
  onEdit: (item: CargoItem) => void;
  onOpenAdd: () => void;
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
    none: t.left_rot_none_short,
    horizontal: t.left_rot_horizontal_short,
    any: t.left_rot_any_short,
  };

  const actionBtn =
    'h-8 rounded-lg bg-panel border border-line text-ink hover:border-accent hover:text-accent disabled:opacity-35 transition-colors inline-flex items-center justify-center';

  return (
    <section className="flex flex-col flex-1 min-h-0">
      {/* List header */}
      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 px-4 pt-3.5 pb-2 flex-shrink-0">
        <h2 className="text-[18px] font-bold text-ink leading-snug">
          {t.left_list}
          {cargoItems.length > 0 && (
            <span className="ml-1.5 text-[14px] font-medium text-muted tabular-nums">({cargoItems.length})</span>
          )}
        </h2>
        <button
          type="button"
          onClick={onOpenAdd}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-control text-[13px] font-semibold text-accent hover:bg-accent-soft transition-colors flex-shrink-0 whitespace-nowrap"
        >
          <Plus size={15} />
          {t.left_add}
        </button>
      </div>

      {/* Search (appears automatically from 8+ cargo types) */}
      {searchable && (
        <div className="px-4 pb-2.5 flex-shrink-0">
          <div className="relative">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder={t.list_search}
              aria-label={t.list_search}
              className="ns-input-sm pl-9 pr-3"
            />
          </div>
        </div>
      )}

      {/* Rows (not cards) */}
      <div className="flex-1 min-h-0 overflow-y-auto ns-scroll px-2 pb-2">
        {cargoItems.length === 0 ? (
          <div className="mx-2 my-3 px-4 py-6 rounded-control border border-dashed border-line bg-field/40 text-center space-y-3">
            <p className="text-[14px] leading-snug text-muted">{t.left_list_empty}</p>
            <button
              type="button"
              onClick={onOpenAdd}
              className="ns-btn-secondary h-10 px-4"
            >
              <Plus size={15} />
              {t.left_add}
            </button>
          </div>
        ) : (
          <ul className="divide-y divide-line/60">
            {shown.map(item => {
              const n = placedCount.get(item.id) ?? 0;
              const active = selectedId === item.id;
              const isEditing = editingId === item.id;
              const missing = plan && n < item.quantity;
              const tags: string[] = [];
              if (item.rotation !== 'horizontal') tags.push(rotationShort[item.rotation]);
              if (multiStop) tags.push(t.left_stop_tag.replace('{n}', String(item.stop ?? 1)));
              if (item.floorOnly) tags.push(t.left_floor_only_tag);
              if (!item.stackable) tags.push(t.left_not_stackable_tag);

              return (
                <li
                  key={item.id}
                  className={`transition-colors ${
                    isEditing || active ? 'bg-field rounded-control my-0.5' : 'hover:bg-field/50 rounded-control'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => toggleSelected(item.id)}
                    aria-pressed={active}
                    title={t.list_show}
                    className="w-full flex items-center gap-3 px-2.5 py-2.5 text-left rounded-control"
                  >
                    {/* 36px colour square with quantity inside */}
                    <span
                      className="w-9 h-9 rounded-[10px] flex-shrink-0 flex items-center justify-center text-[14px] font-bold tabular-nums select-none"
                      style={{ backgroundColor: item.color, color: swatchInk(item.color) }}
                    >
                      {item.quantity}
                    </span>

                    <span className="flex-1 min-w-0">
                      <span className="block text-[15px] font-semibold leading-tight text-ink truncate" title={item.name}>
                        {item.name}
                      </span>
                      <span className="block text-[13px] text-muted tabular-nums truncate mt-0.5">
                        {item.length} × {item.width} × {item.height} {t.left_mm} · {item.weight} {t.unit_kg}
                      </span>
                      {tags.length > 0 && (
                        <span className="flex flex-wrap gap-1 mt-1">
                          {tags.map(tg => (
                            <span
                              key={tg}
                              className="px-1.5 py-px rounded-md bg-accent-soft/80 text-accent text-[12px] font-medium leading-snug"
                            >
                              {tg}
                            </span>
                          ))}
                        </span>
                      )}
                    </span>

                    <span className="flex-shrink-0 text-right pl-1">
                      {plan ? (
                        <span
                          className={`text-[14px] font-bold tabular-nums ${
                            missing ? 'text-danger' : 'text-ok'
                          }`}
                        >
                          {n}/{item.quantity}
                        </span>
                      ) : (
                        <span className="text-[13px] font-medium text-muted tabular-nums">
                          {item.quantity} {t.unit_pcs}
                        </span>
                      )}
                    </span>
                  </button>

                  {/* Actions revealed cleanly on the selected row (and reachable via keyboard) */}
                  {active && (
                    <div className="flex items-center gap-1.5 px-2.5 pb-2.5 pt-0.5">
                      <button
                        type="button"
                        className={`${actionBtn} w-8`}
                        onClick={() => updateCargo(item.id, { quantity: item.quantity - 1 })}
                        disabled={item.quantity <= 1}
                        aria-label={`${t.list_less}: ${item.name}`}
                      >
                        <Minus size={14} />
                      </button>
                      <span className="min-w-[56px] text-center text-[13px] font-semibold tabular-nums text-ink">
                        {item.quantity} {t.unit_pcs}
                      </span>
                      <button
                        type="button"
                        className={`${actionBtn} w-8`}
                        onClick={() => updateCargo(item.id, { quantity: item.quantity + 1 })}
                        disabled={totalItems >= MAX_UNITS}
                        aria-label={`${t.list_more}: ${item.name}`}
                      >
                        <Plus size={14} />
                      </button>
                      <div className="flex-1" />
                      <button
                        type="button"
                        className={`${actionBtn} px-2.5 gap-1.5 text-[13px] font-medium`}
                        onClick={() => onEdit(item)}
                        title={t.list_edit}
                        aria-label={`${t.list_edit}: ${item.name}`}
                      >
                        <Pencil size={13} />
                        {t.list_edit}
                      </button>
                      <button
                        type="button"
                        className="w-8 h-8 rounded-lg bg-panel border border-line text-muted hover:text-danger hover:border-danger/40 hover:bg-danger-soft transition-colors inline-flex items-center justify-center"
                        onClick={() => removeCargo(item.id)}
                        title={t.list_remove}
                        aria-label={`${t.list_remove}: ${item.name}`}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
        {q && shown.length === 0 && (
          <p className="py-6 text-center text-[14px] text-muted">{t.projects_none_found}</p>
        )}
      </div>

      {/* Compact totals strip */}
      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 px-4 py-2.5 border-t border-line/60 text-[13px] text-muted flex-shrink-0 tabular-nums">
        <span>
          {t.left_total_items}: <b className="font-semibold text-ink whitespace-nowrap">{totalItems} {t.unit_pcs}</b> ·{' '}
          <b className="font-semibold text-ink whitespace-nowrap">{Number(totalWeight.toFixed(1))} {t.unit_kg}</b>
        </span>
        {cargoItems.length > 1 && (
          <button
            type="button"
            onClick={() => { if (confirm(t.list_clear_confirm)) clearAll(); }}
            className="text-[13px] font-medium text-muted hover:text-danger transition-colors flex-shrink-0 whitespace-nowrap"
          >
            {t.list_clear}
          </button>
        )}
      </div>
    </section>
  );
}
