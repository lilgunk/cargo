import { Trash2, FileText, ShieldCheck, ShieldAlert, AlertTriangle, ChevronRight } from 'lucide-react';
import type { CargoStore } from '../../hooks/useCargoStore';
import { useSettings } from '../../contexts/SettingsContext';
import { WeightBalance } from '../WeightBalance/WeightBalance';
import { UnplacedDialog } from '../UnplacedDialog/UnplacedDialog';
import { openReport } from '../../services/reportService';

/** Compact 2-column KPI tile: full-width label on top so PL/RU/EN never clip beside the %. */
function MetricTile({ label, value, limit, unit, digits, overText }: {
  label: string; value: number; limit: number; unit: string; digits: number; overText: string;
}) {
  const share = limit > 0 ? value / limit : 0;
  const pct = Math.round(share * 100);
  const over = share > 1;

  return (
    <div className="rounded-control bg-field/80 px-2.5 py-2 min-w-0">
      <div className="text-[13px] font-medium text-muted leading-tight">{label}</div>
      <div className={`text-[24px] font-bold leading-tight tabular-nums mt-0.5 mb-1.5 ${over ? 'text-danger' : 'text-ink'}`}>
        {pct}%
      </div>
      <div className="h-1.5 rounded-full bg-panel overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-500 ${over ? 'bg-danger' : 'bg-accent'}`}
          style={{ width: `${Math.min(100, Math.max(0, share * 100))}%` }}
        />
      </div>
      <div className="mt-1.5 text-[13px] leading-tight tracking-tight whitespace-nowrap tabular-nums text-muted">
        {Number(value.toFixed(digits))}/{Number(limit.toFixed(digits))} {unit}
        {over && <span className="block whitespace-normal text-danger font-medium">{overText}</span>}
      </div>
    </div>
  );
}

export function RightPanel({ store, projectName, className = '' }: {
  store: CargoStore;
  projectName?: string;
  className?: string;
}) {
  const { t, lang } = useSettings();
  const { usedVolume, cargoVolume, maxVolume, placedWeight, totalWeight, totalItems, vehicle, cargoItems, placed, unplaced, plan } = store;

  const verified = plan?.violations.length === 0;

  return (
    <aside className={`bg-panel rounded-panel shadow-panel flex flex-col overflow-hidden ${className}`}>
      <div className="flex-1 min-h-0 overflow-y-auto ns-scroll p-3.5 space-y-2.5">
        <h2 className="text-[18px] font-bold text-ink leading-tight">{t.right_title}</h2>

        {/* Volume & Mass — single compact 2-column row */}
        <div className="grid grid-cols-2 gap-2">
          <MetricTile
            label={t.right_volume_short}
            value={plan ? usedVolume : cargoVolume}
            limit={maxVolume}
            unit={t.unit_m3}
            digits={1}
            overText={t.right_over}
          />
          <MetricTile
            label={t.right_mass_short}
            value={plan ? placedWeight : totalWeight}
            limit={vehicle.maxWeight}
            unit={t.unit_kg}
            digits={1}
            overText={t.right_over}
          />
        </div>

        {!plan && cargoItems.length > 0 && (
          <p className="text-[13px] text-muted leading-snug">{t.right_before}</p>
        )}

        {plan && unplaced.length === 0 && (
          <div className="flex items-center gap-2 text-[13px] font-semibold text-ok">
            <ShieldCheck size={15} className="flex-shrink-0" />
            <span className="flex-1 leading-snug">{t.right_all_placed}</span>
            <span className="tabular-nums flex-shrink-0">{placed.length}/{totalItems}</span>
          </div>
        )}

        {/* Unplaced alert — strictly ABOVE weight balance; ONLY shown when items did not fit */}
        {plan && unplaced.length > 0 && (
          <button
            type="button"
            onClick={() => store.setUnplacedOpen(true)}
            className="w-full flex items-center gap-2 p-2.5 rounded-control border border-danger/35 bg-danger-soft text-left hover:bg-danger/15 transition-colors"
          >
            <AlertTriangle size={16} className="text-danger flex-shrink-0" />
            <span className="flex-1 text-[13px] font-semibold text-danger leading-snug">
              {t.right_unplaced} ({unplaced.length})
            </span>
            <span className="inline-flex items-center text-[13px] font-semibold text-danger flex-shrink-0">
              {t.unplaced_details}
              <ChevronRight size={14} />
            </span>
          </button>
        )}

        {/* Straps alert (above) + CoG top-down diagram & split bars */}
        {plan && <WeightBalance store={store} />}

        {/* Compact verification status */}
        {plan && (
          <div className="pt-2 border-t border-line/60 space-y-1">
            <div className={`flex items-center gap-2 text-[13px] ${verified ? 'text-muted' : 'font-semibold text-danger'}`}>
              {verified ? <ShieldCheck size={15} className="flex-shrink-0 text-ok" /> : <ShieldAlert size={15} className="flex-shrink-0" />}
              <span>{verified ? t.right_verified : `${t.right_violations}: ${plan.violations.length}`}</span>
            </div>

            <p className="text-[13px] leading-snug text-muted">
              {t.right_best_of.replace('{n}', String(plan.variantsTried))}. {t.right_heuristic_note}
            </p>
          </div>
        )}
      </div>

      {/* Report and clear actions anchored at bottom */}
      <div className="p-3 border-t border-line/70 flex-shrink-0 space-y-1 bg-panel">
        <button
          type="button"
          disabled={!plan}
          title={plan ? undefined : t.report_need_plan}
          onClick={() => plan && openReport({
            projectName: projectName || t.report_title,
            vehicle,
            plan,
            totalUnits: totalItems,
            t,
            stops: Object.fromEntries(cargoItems.map(c => [c.id, c.stop ?? 1])),
            locale: lang === 'pl' ? 'pl-PL' : lang === 'ru' ? 'ru-RU' : 'en-GB',
          })}
          className="w-full h-10 ns-btn-secondary"
        >
          <FileText size={16} />
          {t.right_report}
        </button>

        <button
          type="button"
          onClick={store.clearPlan}
          disabled={!plan}
          className="w-full h-8 rounded-control text-[13px] font-medium text-muted hover:text-danger hover:bg-danger-soft disabled:opacity-40 transition-colors inline-flex items-center justify-center gap-1.5"
        >
          <Trash2 size={14} />
          {t.right_clear}
        </button>
      </div>

      {store.unplacedOpen && unplaced.length > 0 && (
        <UnplacedDialog unplaced={unplaced} cargoItems={cargoItems} onClose={() => store.setUnplacedOpen(false)} />
      )}
    </aside>
  );
}
