import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { useSettings } from '../../contexts/SettingsContext';
import type { CargoItem, UnplacedUnit } from '../../types';
import { UnplacedList } from '../UnplacedList/UnplacedList';

/** Centered pop-up with the cargo that did not fit and what to change. */
export function UnplacedDialog({ unplaced, cargoItems, onClose }: {
  unplaced: UnplacedUnit[]; cargoItems: CargoItem[]; onClose: () => void;
}) {
  const { t } = useSettings();
  const closeBtn = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeBtn.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-navy/55 p-4 animate-fade-in"
      onClick={e => e.target === e.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="unplaced-title"
        className="w-full max-w-md max-h-[82vh] flex flex-col bg-panel rounded-panel shadow-float border border-line/70"
      >
        <div className="flex items-start justify-between gap-3 px-6 pt-5 pb-3">
          <div>
            <h2 id="unplaced-title" className="text-[18px] font-bold text-ink">{t.unplaced_dialog_title}</h2>
            <p className="text-[13px] text-muted mt-0.5">{t.unplaced_dialog_sub}</p>
          </div>
          <button
            ref={closeBtn}
            type="button"
            onClick={onClose}
            aria-label={t.common_close}
            className="w-9 h-9 rounded-control flex items-center justify-center text-muted hover:text-ink hover:bg-field transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        <div className="px-6 pb-4 overflow-y-auto">
          <UnplacedList unplaced={unplaced} cargoItems={cargoItems} />
        </div>

        <div className="px-6 py-4 border-t border-line/70 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="ns-btn-primary h-11 px-6"
          >
            {t.unplaced_dialog_ok}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
