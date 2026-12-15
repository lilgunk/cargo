import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Check, ChevronDown, Truck, Zap } from 'lucide-react';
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

export function LeftPanel({ store, className = '' }: { store: CargoStore; className?: string }) {
  const { vehicleId, setVehicleId, vehicle, cargoItems, addCargo, updateCargo, totalItems, optimizing } = store;
  const { t } = useSettings();
  const [ddOpen, setDdOpen] = useState(false);
  const ddRef = useRef<HTMLDivElement>(null);

  const [tab, setTab] = useState<Tab>('box');
  const [form, setForm] = useState({ name: '', length: '600', width: '400', height: '300', weight: '15', qty: '1', stop: '1' });
  const [rotation, setRotation] = useState<RotationRule>('horizontal');
  const [stackable, setStackable] = useState(true);
  const [floorOnly, setFloorOnly] = useState(false);
  const [palletType, setPalletType] = useState<PalletType>('eur');
  const [palletStackable, setPalletStackable] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [addedToast, setAddedToast] = useState<string | null>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);
  // the edited item may disappear meanwhile (removed, another project opened)
  const editing = cargoItems.find(c => c.id === editingId) ?? null;
  const tooMany = totalItems > MAX_UNITS;

  useEffect(() => {
    if (!addedToast) return;
    const id = window.setTimeout(() => setAddedToast(null), 2600);
    return () => window.clearTimeout(id);
  }, [addedToast]);

  useEffect(() => {
    if (!ddOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setDdOpen(false); };
    const onClick = (e: MouseEvent) => {
      if (ddRef.current && !ddRef.current.contains(e.target as Node)) setDdOpen(false);
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('mousedown', onClick);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('mousedown', onClick);
    };
  }, [ddOpen]);

  function openNewForm() {
    setEditingId(null);
    setFormError(null);
    setAddedToast(null);
    setFormOpen(true);
  }

  function startEdit(c: CargoItem) {
    setEditingId(c.id);
    setFormOpen(true);
    setFormError(null);
    setAddedToast(null);
    setForm({
      name: c.name,
      length: String(c.length),
      width: String(c.width),
      height: String(c.height),
      weight: String(c.weight),
      qty: String(c.quantity),
      stop: String(c.stop ?? 1),
    });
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

  function closeForm() {
    setEditingId(null);
    setFormError(null);
    setAddedToast(null);
    setFormOpen(false);
    setForm(f => ({ ...f, name: '', qty: '1' }));
  }

  function handleAdd(keepOpen = false) {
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
    if (totalItems - (editing?.quantity ?? 0) + qty > MAX_UNITS) {
      setFormError(t.left_err_too_many.replace('{n}', String(MAX_UNITS)));
      return;
    }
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
    if (editing) {
      updateCargo(editing.id, fields);
      closeForm();
    } else {
      addCargo(fields);
      setForm(f => ({ ...f, name: '', qty: '1' }));
      if (keepOpen) {
        const label = name || `${l}×${w}×${h} · ${qty} ${t.unit_pcs}`;
        setAddedToast(t.left_added_toast.replace('{name}', label));
        nameInputRef.current?.focus();
      } else {
        setAddedToast(null);
        setFormOpen(false);
      }
    }
  }

  const labelCls = 'block text-[13px] font-medium text-muted mb-1 truncate';

  return (
    <aside className={`bg-panel rounded-panel shadow-panel flex flex-col overflow-hidden ${className}`}>
      {/* Vehicle in one clean row with thumbnail + dropdown */}
      <div className="px-3.5 py-3 border-b border-line/70 flex-shrink-0 relative" ref={ddRef}>
        <button
          type="button"
          onClick={() => setDdOpen(o => !o)}
          aria-expanded={ddOpen}
          aria-label={`${t.left_vehicle}: ${vehicle.name}`}
          className="w-full flex items-center gap-3 p-1.5 -m-1.5 rounded-control hover:bg-field transition-colors text-left"
        >
          <div className="w-12 h-8 rounded-lg bg-field dark:bg-white/95 flex items-center justify-center p-1 flex-shrink-0 overflow-hidden">
            {vehicle.images?.side ? (
              <img src={vehicle.images.side} alt="" className="w-full h-full object-contain" />
            ) : (
              <Truck size={18} className="text-navy" />
            )}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-[14px] font-semibold text-ink leading-snug break-words">{vehicle.name}</div>
            <div className="text-[13px] text-muted tabular-nums mt-0.5 leading-snug">
              {vehicle.length}×{vehicle.width}×{vehicle.height} {t.left_mm} · {vehicle.maxWeight} {t.unit_kg}
            </div>
          </div>
          <ChevronDown
            size={16}
            className={`text-muted flex-shrink-0 transition-transform ${ddOpen ? 'rotate-180' : ''}`}
          />
        </button>

        {ddOpen && (
          <div className="absolute left-3 right-3 top-full mt-1.5 bg-panel border border-line/80 rounded-control shadow-float overflow-hidden z-30 p-1 animate-fade-in">
            {vehicleService.getAll().map(v => {
              const active = vehicleId === v.id;
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => { setVehicleId(v.id); setDdOpen(false); }}
                  className={`w-full text-left px-3 py-2.5 rounded-lg transition-colors ${
                    active ? 'bg-accent-soft text-accent font-semibold' : 'text-ink hover:bg-field'
                  }`}
                >
                  <div className="text-[14px] truncate">{v.name}</div>
                  <div className="text-[13px] text-muted tabular-nums">
                    {v.length}×{v.width}×{v.height} {t.left_mm} · {v.maxWeight} {t.unit_kg}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Main content: either Add/Edit Form OR Cargo List in the exact same panel */}
      {formOpen ? (
        <div className="flex-1 min-h-0 flex flex-col overflow-hidden animate-fade-in">
          <div className="px-4 py-3 border-b border-line/60 flex items-center justify-between gap-2 flex-shrink-0">
            <button
              type="button"
              onClick={closeForm}
              className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-accent hover:underline"
            >
              <ArrowLeft size={16} />
              {t.nav_back_list}
            </button>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto ns-scroll px-4 py-2.5 space-y-2.5">
            <h2 className="text-[16px] font-bold text-ink leading-snug break-words">
              {editing ? `${t.list_editing}: ${editing.name}` : t.left_add_title}
            </h2>

            {/* Box / Pallet segmented control */}
            <div className="grid grid-cols-2 gap-1 p-1 rounded-control bg-field">
              {(['box', 'pallet'] as Tab[]).map(tb => (
                <button
                  key={tb}
                  type="button"
                  onClick={() => setTab(tb)}
                  className={`h-8 rounded-[9px] text-[14px] font-semibold transition-colors ${
                    tab === tb ? 'bg-panel text-ink shadow-sm' : 'text-muted hover:text-ink'
                  }`}
                >
                  {tb === 'box' ? t.left_box : t.left_pallet}
                </button>
              ))}
            </div>

            <label className="block">
              <span className={labelCls}>{t.left_name}</span>
              <input
                ref={nameInputRef}
                type="text"
                value={form.name}
                placeholder={t.left_name_ph}
                maxLength={60}
                onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                className="ns-input-sm"
              />
            </label>

            {tab === 'pallet' && (
              <label className="block">
                <span className={labelCls}>{t.left_pallet_type}</span>
                <select
                  value={palletType}
                  onChange={e => setPalletType(e.target.value as PalletType)}
                  className="ns-input-sm tabular-nums"
                >
                  {(Object.keys(PALLETS) as PalletType[]).map(p => (
                    <option key={p} value={p}>
                      {t[`left_pallet_${p}`]} · {PALLETS[p].length}×{PALLETS[p].width}
                    </option>
                  ))}
                </select>
              </label>
            )}

            <div className="grid grid-cols-3 gap-2">
              {([
                ...(tab === 'box'
                  ? ([['length', t.left_length_mm, t.left_length], ['width', t.left_width_mm, t.left_width]] as const)
                  : []),
                ['height', tab === 'box' ? t.left_height_mm : t.left_pallet_height, tab === 'box' ? t.left_height : t.left_pallet_height],
                ['weight', t.left_weight_kg, t.left_weight_kg],
                ['qty', t.left_qty, t.left_qty],
                ['stop', t.left_stop, t.left_stop],
              ] as const).map(([key, label, short]) => (
                <label
                  key={key}
                  className={`block ${tab === 'pallet' && key === 'height' ? 'col-span-2' : ''}`}
                  title={key === 'stop' ? t.left_stop_hint : label}
                >
                  <span className={labelCls}>{short}</span>
                  <input
                    type="number"
                    min={key === 'weight' ? 0 : 1}
                    value={form[key]}
                    aria-label={label}
                    onChange={e => { setFormError(null); setForm(f => ({ ...f, [key]: e.target.value })); }}
                    onKeyDown={e => { if (e.key === 'Enter') handleAdd(); }}
                    className="ns-input-sm tabular-nums"
                  />
                </label>
              ))}
            </div>

            {tab === 'box' ? (
              <div className="space-y-2.5">
                <label className="block">
                  <span className={labelCls}>{t.left_rotation}</span>
                  <select
                    value={rotation}
                    onChange={e => setRotation(e.target.value as RotationRule)}
                    className="ns-input-sm"
                  >
                    <option value="none">{t.left_rot_none}</option>
                    <option value="horizontal">{t.left_rot_horizontal}</option>
                    <option value="any">{t.left_rot_any}</option>
                  </select>
                </label>

                <label className="flex items-start gap-2.5 text-[14px] text-ink cursor-pointer">
                  <input
                    type="checkbox"
                    checked={stackable}
                    onChange={e => setStackable(e.target.checked)}
                    className="mt-0.5 w-4 h-4 accent-accent rounded"
                  />
                  <span>{t.left_stackable}</span>
                </label>
                <label className="flex items-start gap-2.5 text-[14px] text-ink cursor-pointer">
                  <input
                    type="checkbox"
                    checked={floorOnly}
                    onChange={e => setFloorOnly(e.target.checked)}
                    className="mt-0.5 w-4 h-4 accent-accent rounded"
                  />
                  <span>{t.left_floor_only}</span>
                </label>
              </div>
            ) : (
              <div className="space-y-2">
                <label className="flex items-start gap-2.5 text-[14px] text-ink cursor-pointer">
                  <input
                    type="checkbox"
                    checked={palletStackable}
                    onChange={e => setPalletStackable(e.target.checked)}
                    className="mt-0.5 w-4 h-4 accent-accent rounded"
                  />
                  <span>{t.left_stackable}</span>
                </label>
                <p className="text-[13px] leading-snug text-muted">{t.left_pallet_note}</p>
              </div>
            )}

            {formError && (
              <p className="text-[13px] font-medium text-danger leading-snug" role="alert">
                {formError}
              </p>
            )}

            {addedToast && (
              <div
                role="status"
                className="flex items-center gap-2 rounded-control bg-ok-soft text-ok px-3 py-2 text-[13px] font-semibold animate-fade-in"
              >
                <Check size={15} className="flex-shrink-0" />
                <span className="min-w-0 truncate">{addedToast}</span>
              </div>
            )}

            {editing ? (
              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={closeForm}
                  className="ns-btn-secondary h-11 px-4"
                >
                  {t.modal_cancel}
                </button>
                <button
                  type="button"
                  onClick={() => handleAdd(false)}
                  className="flex-1 ns-btn-primary h-11"
                >
                  {t.list_save}
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => handleAdd(true)}
                  className="w-full h-11 ns-btn-secondary"
                >
                  {t.left_add_next}
                </button>
                <button
                  type="button"
                  onClick={() => handleAdd(false)}
                  className="w-full h-11 ns-btn-primary"
                >
                  {t.left_add}
                </button>
              </div>
            )}
          </div>
        </div>
      ) : (
        <CargoList store={store} editingId={editing?.id ?? null} onEdit={startEdit} onOpenAdd={openNewForm} />
      )}

      {/* Sticky 52px primary CTA; hidden while the form is open, so the form's own buttons have room */}
      <div className={`p-3.5 border-t border-line/70 flex-shrink-0 bg-panel ${formOpen ? 'hidden' : ''}`}>
        <button
          type="button"
          onClick={() => { setFormOpen(false); void store.optimize(); }}
          disabled={optimizing || cargoItems.length === 0 || tooMany}
          className="w-full h-[52px] ns-btn-primary"
        >
          {optimizing ? (
            <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
          ) : (
            <Zap size={17} />
          )}
          {optimizing ? t.right_optimizing : t.right_optimize}
        </button>
        {tooMany && (
          <p className="mt-2 text-[13px] leading-snug text-danger font-medium">
            {t.right_too_many.replace('{n}', String(MAX_UNITS))}
          </p>
        )}
      </div>
    </aside>
  );
}
