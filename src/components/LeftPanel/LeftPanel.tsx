import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { CargoList } from '../CargoList/CargoList';
import { vehicleService } from '../../services/vehicleService';
import type { CargoStore } from '../../hooks/useCargoStore';
import { useSettings } from '../../contexts/SettingsContext';
import { allowedDims, MAX_UNITS } from '../../algorithm/packCargo';
import type { CargoItem, RotationRule } from '../../types';

type Tab = 'box' | 'pallet';

// Standard pallet footprints (mm). Base height of a wooden pallet ≈ 144 mm.
const PALLETS = {
  eur: { length: 1200, width: 800 },
  half: { length: 800, width: 600 },
  industrial: { length: 1200, width: 1000 },
} as const;
type PalletType = keyof typeof PALLETS;
const PALLET_BASE_HEIGHT = 144;

function VanSideSVG() {
  return (
    <svg viewBox="0 0 120 70" className="w-full h-full">
      <rect x="30" y="12" width="82" height="44" rx="2" fill="#f1f5f9" stroke="#94a3b8" strokeWidth="1" />
      <path d="M 8,56 L 8,35 L 12,24 L 22,14 L 32,12 L 32,56 Z" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="1" />
      <path d="M 12,24 L 22,14 L 30,12 L 30,18 L 24,18 L 16,27 Z" fill="#bfdbfe" fillOpacity="0.6" stroke="#93c5fd" strokeWidth="0.8" strokeOpacity="0.5" />
      <rect x="38" y="16" width="22" height="16" rx="1" fill="#f8fafc" stroke="#94a3b8" strokeWidth="0.6" />
      <rect x="64" y="16" width="22" height="16" rx="1" fill="#f8fafc" stroke="#94a3b8" strokeWidth="0.6" />
      <circle cx="22" cy="60" r="10" fill="#334155" stroke="#64748b" strokeWidth="1.2" />
      <circle cx="22" cy="60" r="5" fill="#1e293b" stroke="#64748b" strokeWidth="1" />
      <circle cx="95" cy="60" r="10" fill="#334155" stroke="#64748b" strokeWidth="1.2" />
      <circle cx="95" cy="60" r="5" fill="#1e293b" stroke="#64748b" strokeWidth="1" />
    </svg>
  );
}

export function LeftPanel({ store }: { store: CargoStore }) {
  const { vehicleId, setVehicleId, vehicle, cargoItems, addCargo, updateCargo, totalItems } = store;
  const { t } = useSettings();
  const [ddOpen, setDdOpen] = useState(false);
  const [tab, setTab] = useState<Tab>('box');
  const [form, setForm] = useState({ name: '', length: '600', width: '400', height: '300', weight: '15', qty: '1', stop: '1' });
  const [rotation, setRotation] = useState<RotationRule>('horizontal');
  const [stackable, setStackable] = useState(true);
  const [floorOnly, setFloorOnly] = useState(false);
  const [palletType, setPalletType] = useState<PalletType>('eur');
  const [palletStackable, setPalletStackable] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [formOpen, setFormOpen] = useState(true); // folded: more room for the list
  const [editingId, setEditingId] = useState<string | null>(null);
  // the edited item may disappear meanwhile (removed, another project opened)
  const editing = cargoItems.find(c => c.id === editingId) ?? null;

    function startEdit(c: CargoItem) {
    setEditingId(c.id);
    setFormOpen(true);
    setFormError(null);
    setForm({ name: c.name, length: String(c.length), width: String(c.width), height: String(c.height), weight: String(c.weight), qty: String(c.quantity), stop: String(c.stop ?? 1) });
    if (c.kind === 'pallet') {
      setTab('pallet');
      setPalletStackable(c.stackable);
      const type = (Object.keys(PALLETS) as PalletType[]).find(k => PALLETS[k].length === c.length && PALLETS[k].width === c.width);
      if (type) setPalletType(type);
    } else {
      setTab('box');
      setRotation(c.rotation);
      setStackable(c.stackable);
      setFloorOnly(!!c.floorOnly);
    }
  }

  function stopEdit() {
    setEditingId(null);
    setFormError(null);
    setForm(f => ({ ...f, name: '', qty: '1' }));
  }

  function handleAdd() {
    setFormError(null);
    const pallet = tab === 'pallet';
    // A pallet: fixed footprint, total height entered, may turn 90°, always on the floor.
    const l = pallet ? PALLETS[palletType].length : parseInt(form.length, 10);
    const w = pallet ? PALLETS[palletType].width : parseInt(form.width, 10);
    const h = parseInt(form.height, 10), wt = parseFloat(form.weight.replace(',', '.'));
    const qty = parseInt(form.qty, 10);
    const stop = parseInt(form.stop, 10);
    if (!(l > 0 && w > 0 && h > 0 && wt > 0 && qty > 0 && stop > 0)) { setFormError(t.left_err_numbers); return; }
    if (pallet && h <= PALLET_BASE_HEIGHT) { setFormError(t.left_err_pallet_height); return; }
    if (totalItems - (editing?.quantity ?? 0) + qty > MAX_UNITS) { setFormError(t.left_err_too_many.replace('{n}', String(MAX_UNITS))); return; }
    const rot: RotationRule = pallet ? 'horizontal' : rotation;

    // Z4: the item must fit the cargo space in at least one allowed orientation.
    const fits = allowedDims({ length: l, width: w, height: h, rotation: rot })
      .some(d => d.l <= vehicle.length && d.w <= vehicle.width && d.h <= vehicle.height);
    if (!fits) {
      setFormError(`${t.left_err_never_fits} (${vehicle.length} × ${vehicle.width} × ${vehicle.height} ${t.left_mm})`);
      return;
    }
    const name = form.name.trim() || (pallet ? `${t.left_pallet} ${t[`left_pallet_${palletType}`]}` : '');
    const fields = {
      name, length: l, width: w, height: h, weight: wt, quantity: qty, rotation: rot,
      stackable: pallet ? palletStackable : stackable,
      floorOnly: pallet ? true : floorOnly,
      kind: pallet ? 'pallet' as const : 'box' as const,
      stop: stop > 1 ? stop : undefined,
    };
    if (editing) updateCargo(editing.id, fields);
    else addCargo(fields);
    stopEdit();
  }

  const inputCls = 'w-full px-2 py-1.5 bg-white dark:bg-slate-700 border border-gray-300 dark:border-slate-600 rounded text-xs text-gray-800 dark:text-gray-100 focus:outline-none focus:border-blue-500 tabular-nums';

  const labelCls = 'block text-[11px] text-gray-600 dark:text-slate-400 mb-0.5 truncate';

  return (
    <aside className="w-full lg:w-64 bg-white dark:bg-slate-900 border-r border-gray-200 dark:border-slate-700 flex flex-col lg:overflow-y-auto flex-shrink-0">
      {/* Vehicle */}
      <div className="px-4 py-3 border-b border-gray-200 dark:border-slate-700 flex-shrink-0">
        <div className="text-xs font-semibold text-gray-800 dark:text-gray-200 mb-2">{t.left_vehicle}</div>
        <div className="relative mb-2">
          <button onClick={() => setDdOpen(o => !o)} aria-expanded={ddOpen} aria-label={`${t.left_vehicle}: ${vehicle.name}`}
            className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg bg-white dark:bg-slate-800 border border-gray-300 dark:border-slate-600 text-xs text-gray-700 dark:text-gray-200 hover:border-gray-400 transition-colors">
            <span className="truncate">{vehicle.name}</span>
            <ChevronDown size={13} className={`text-gray-500 dark:text-slate-400 flex-shrink-0 ml-1 transition-transform ${ddOpen ? 'rotate-180' : ''}`} />
          </button>
          {ddOpen && (
            <div className="absolute top-full left-0 right-0 mt-1 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-600 rounded-lg overflow-hidden z-20 shadow-lg">
              {vehicleService.getAll().map(v => (
                <button key={v.id} onClick={() => { setVehicleId(v.id); setDdOpen(false); }}
                  className={`w-full text-left px-3 py-2 text-xs transition-colors ${vehicleId === v.id ? 'text-blue-600 bg-blue-50 dark:bg-blue-900/20' : 'text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-slate-700'}`}>
                  {v.name}
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="flex items-center gap-3">
          <div className="w-20 h-12 flex-shrink-0">
            {vehicle.images?.side ? <img src={vehicle.images.side} alt="" className="w-full h-full object-contain" /> : <VanSideSVG />}
          </div>
          <div className="min-w-0 text-[11px] leading-relaxed text-gray-600 dark:text-slate-300 tabular-nums">
            <div title={`${t.left_length} × ${t.left_width} × ${t.left_height}`}>{vehicle.length} × {vehicle.width} × {vehicle.height} {t.left_mm}</div>
            <div>{t.left_capacity}: <b className="font-semibold text-gray-900 dark:text-gray-100">{vehicle.maxWeight} {t.unit_kg}</b></div>
          </div>
        </div>
      </div>

      {/* Add cargo */}
      <div className="px-4 pt-3 pb-3 border-b border-gray-200 dark:border-slate-700 flex-shrink-0">
        <button type="button" onClick={() => setFormOpen(o => !o)} aria-expanded={formOpen} className="w-full flex items-center justify-between gap-2 text-left">
          <h2 className="text-xs font-semibold text-gray-800 dark:text-gray-200 truncate">{editing ? `${t.list_editing}: ${editing.name}` : t.left_add_title}</h2>
          <ChevronDown size={14} className={`flex-shrink-0 text-gray-500 transition-transform ${formOpen ? 'rotate-180' : ''}`} />
        </button>
        {formOpen && (<>
        <div className="flex border-b border-gray-200 dark:border-slate-700 mt-1.5 mb-2">
          {(['box', 'pallet'] as Tab[]).map(tb => (
            <button key={tb} onClick={() => setTab(tb)}
              className={`pb-1.5 px-1 mr-4 text-xs transition-colors border-b-2 -mb-px ${
                tab === tb ? 'border-blue-500 text-blue-600 font-medium' : 'border-transparent text-gray-500 dark:text-slate-400 hover:text-gray-800 dark:hover:text-gray-200'
              }`}>
              {tb === 'box' ? t.left_box : t.left_pallet}
            </button>
          ))}
        </div>
        <label className="block mb-2">
          <span className={labelCls}>{t.left_name}</span>
          <input type="text" value={form.name} placeholder={t.left_name_ph} maxLength={60}
            onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
            className={inputCls} />
        </label>
        {tab === 'pallet' && (
          <div className="mb-2">
            <label className="block text-[11px] text-gray-500 dark:text-slate-400 mb-1">{t.left_pallet_type}</label>
            <select value={palletType} onChange={e => setPalletType(e.target.value as PalletType)} className={inputCls}>
              {(Object.keys(PALLETS) as PalletType[]).map(p => (
                <option key={p} value={p}>{t[`left_pallet_${p}`]} · {PALLETS[p].length}×{PALLETS[p].width}</option>
              ))}
            </select>
          </div>
        )}
        <div className="grid grid-cols-3 gap-2 mb-2">
          {([
            ...(tab === 'box' ? [['length', t.left_length_mm, t.left_length], ['width', t.left_width_mm, t.left_width]] as const : []),
            ['height', tab === 'box' ? t.left_height_mm : t.left_pallet_height, tab === 'box' ? t.left_height : t.left_pallet_height],
            ['weight', t.left_weight_kg, t.left_weight_kg],
            ['qty', t.left_qty, t.left_qty],
            ['stop', t.left_stop, t.left_stop],
          ] as const).map(([key, label, short]) => (
            <label key={key} className={`block ${tab === 'pallet' && key === 'height' ? 'col-span-2' : ''}`} title={key === 'stop' ? t.left_stop_hint : label}>
              <span className={labelCls}>{short}</span>
              <input type="number" min={key === 'weight' ? 0 : 1} value={form[key]} aria-label={label}
                onChange={e => { setFormError(null); setForm(f => ({ ...f, [key]: e.target.value })); }}
                onKeyDown={e => { if (e.key === 'Enter') handleAdd(); }}
                className={inputCls} />
            </label>
          ))}
        </div>
        {tab === 'box' ? (
          <>
            <div className="mb-2">
              <label className="block text-[11px] text-gray-500 dark:text-slate-400 mb-1">{t.left_rotation}</label>
              <select value={rotation} onChange={e => setRotation(e.target.value as RotationRule)} className={inputCls}>
                <option value="none">{t.left_rot_none}</option>
                <option value="horizontal">{t.left_rot_horizontal}</option>
                <option value="any">{t.left_rot_any}</option>
              </select>
            </div>
            <label className="flex items-start gap-2 mb-1.5 text-[11px] text-gray-600 dark:text-slate-300 cursor-pointer">
              <input type="checkbox" checked={stackable} onChange={e => setStackable(e.target.checked)} className="mt-0.5 accent-blue-600" />
              {t.left_stackable}
            </label>
            <label className="flex items-start gap-2 mb-3 text-[11px] text-gray-600 dark:text-slate-300 cursor-pointer">
              <input type="checkbox" checked={floorOnly} onChange={e => setFloorOnly(e.target.checked)} className="mt-0.5 accent-blue-600" />
              {t.left_floor_only}
            </label>
          </>
        ) : (
          <>
            <label className="flex items-start gap-2 mb-1.5 text-[11px] text-gray-600 dark:text-slate-300 cursor-pointer">
              <input type="checkbox" checked={palletStackable} onChange={e => setPalletStackable(e.target.checked)} className="mt-0.5 accent-blue-600" />
              {t.left_stackable}
            </label>
            <p className="mb-3 text-[10px] leading-snug text-gray-500 dark:text-slate-400">{t.left_pallet_note}</p>
          </>
        )}
        <div className="flex gap-2">
          {editing && (
            <button onClick={stopEdit}
              className="px-3 py-2 rounded-lg border border-gray-300 dark:border-slate-600 text-xs text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-slate-800 transition-colors">
              {t.modal_cancel}
            </button>
          )}
          <button onClick={handleAdd}
            className="flex-1 py-2 rounded-lg border border-blue-600 text-blue-700 dark:text-blue-300 dark:border-blue-500 text-xs font-semibold hover:bg-blue-50 dark:hover:bg-blue-900/30 transition-colors">
            {editing ? t.list_save : t.left_add}
          </button>
        </div>
        {formError && <p className="mt-2 text-[11px] text-red-600 dark:text-red-400 leading-snug" role="alert">{formError}</p>}
        </>)}
      </div>

      <CargoList store={store} editingId={editing?.id ?? null} onEdit={startEdit} />
    </aside>
  );
}
