import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Truck, X } from 'lucide-react';
import { useSettings } from '../../contexts/SettingsContext';
import { vehicleService } from '../../services/vehicleService';
import type { VehicleId } from '../../types';

export function NewProjectModal({ onConfirm, onClose }: {
  onConfirm: (name: string, vehicleId: VehicleId) => void;
  onClose: () => void;
}) {
  const { t } = useSettings();
  const [name, setName] = useState('');
  const [vehicleId, setVehicleId] = useState<VehicleId>('large');

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  // portal: a transformed ancestor (tab animation) must not clip the overlay
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/50 animate-fade-in"
      onClick={e => e.target === e.currentTarget && onClose()}>
      <form role="dialog" aria-modal="true" aria-labelledby="new-project-title"
        onSubmit={e => { e.preventDefault(); onConfirm(name.trim() || t.modal_title, vehicleId); }}
        className="bg-panel text-ink rounded-panel shadow-float w-full max-w-[520px] max-h-[90dvh] mx-4 overflow-y-auto animate-fade-in">
        <div className="flex items-center justify-between px-6 py-4 border-b border-line/70">
          <h2 id="new-project-title" className="text-[18px] font-bold">{t.modal_title}</h2>
          <button type="button" onClick={onClose} aria-label={t.common_close} className="w-10 h-10 -mr-2 rounded-control flex items-center justify-center text-muted hover:text-ink hover:bg-field transition-colors">
            <X size={16} />
          </button>
        </div>
        <div className="px-6 py-5 space-y-5">
          <div>
            <label htmlFor="new-project-name" className="block text-[14px] font-medium text-ink mb-1.5">{t.modal_name}</label>
            <input id="new-project-name" autoFocus maxLength={120} value={name} onChange={e => setName(e.target.value)}
              placeholder={t.modal_placeholder}
              className="ns-input" />
          </div>
          <div>
            <label className="block text-[14px] font-medium text-ink mb-2">{t.modal_vehicle}</label>
            <div className="space-y-2">
              {vehicleService.getAll().map(v => (
                <button type="button" key={v.id} aria-pressed={vehicleId === v.id} onClick={() => setVehicleId(v.id)}
                  className={`w-full flex items-center gap-4 p-3 rounded-control border-2 transition-colors text-left ${
                    vehicleId === v.id
                      ? 'border-accent bg-accent-soft'
                      : 'border-transparent bg-field hover:border-line'
                  }`}>
                  <div className="w-16 h-10 bg-white rounded-lg p-1 flex items-center justify-center flex-shrink-0 overflow-hidden">
                    {v.images?.side
                      ? <img src={v.images.side} alt="" className="w-full h-full object-contain" />
                      : <Truck size={18} className="text-navy" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-[15px] font-semibold">{v.name}</div>
                    <div className="text-[13px] text-muted tabular-nums mt-0.5">
                      {v.length / 1000}×{v.width / 1000}×{v.height / 1000} {t.modal_m} · {t.modal_up_to} {v.maxWeight} {t.modal_kg}
                    </div>
                  </div>
                  {vehicleId === v.id && (
                    <div className="w-5 h-5 rounded-full bg-accent flex items-center justify-center flex-shrink-0">
                      <Check size={11} className="text-white" />
                    </div>
                  )}
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-3 px-6 py-4 border-t border-line/70">
          <button type="button" onClick={onClose}
            className="flex-1 h-12 ns-btn-secondary">
            {t.modal_cancel}
          </button>
          <button type="submit"
            className="flex-1 h-12 ns-btn-primary">
            {t.modal_create}
          </button>
        </div>
      </form>
    </div>,
    document.body,
  );
}
