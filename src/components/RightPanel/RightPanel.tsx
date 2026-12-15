import { Trash2, FileText, Zap, ShieldCheck, ShieldAlert, AlertTriangle, ChevronRight } from 'lucide-react';
import type { CargoStore } from '../../hooks/useCargoStore';
import { useSettings } from '../../contexts/SettingsContext';
import { MAX_UNITS } from '../../algorithm/packCargo';
import { WeightBalance } from '../WeightBalance/WeightBalance';
import { UnplacedDialog } from '../UnplacedDialog/UnplacedDialog';
import { openReport } from '../../services/reportService';

/** Share of a limit (volume, payload); amber when the cargo list exceeds it. */
function LimitBar({ label, value, limit, unit, digits, overText }: {
  label: string; value: number; limit: number; unit: string; digits: number; overText: string;
}) {
  const share = limit > 0 ? value / limit : 0;
  const over = share > 1;
  return (
    <div>
      <div className="flex items-baseline justify-between mb-1">
        <span className="text-xs text-gray-600 dark:text-slate-300">{label}</span>
        <span className="text-base font-semibold tabular-nums text-gray-900 dark:text-gray-100">{Math.round(share * 100)}%</span>
      </div>
      <div className="h-2 rounded-full bg-gray-200 dark:bg-slate-700 overflow-hidden">
        <div className={`h-full rounded-full transition-all duration-500 ${over ? 'bg-amber-500' : 'bg-blue-600'}`} style={{ width: `${Math.min(100, share * 100)}%` }} />
      </div>
      <div className="mt-1 text-[11px] tabular-nums text-gray-500 dark:text-slate-400">
        {Number(value.toFixed(digits))} / {Number(limit.toFixed(digits))} {unit}{over && <span className="text-amber-700 dark:text-amber-400"> — {overText}</span>}
      </div>
    </div>
  );
}

export function RightPanel({ store, projectName }: { store: CargoStore; projectName?: string }) {
  const { t, lang } = useSettings();
  const { usedVolume, cargoVolume, maxVolume, placedWeight, totalWeight, totalItems, vehicle, cargoItems, placed, unplaced, plan, optimizing } = store;

  const tooMany = totalItems > MAX_UNITS; // e.g. a project saved before the limit existed
  const verified = plan?.violations.length === 0; // from the independent verifier, not a guess about "optimality"

  return (
    <aside className="w-full lg:w-64 xl:w-72 bg-white dark:bg-slate-900 border-l border-gray-200 dark:border-slate-700 flex flex-col flex-shrink-0 lg:overflow-hidden">
      <div className="flex-1 min-h-0 lg:overflow-y-auto">
        <div className="px-4 py-4 border-b border-gray-200 dark:border-slate-700">
          <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100 mb-3">{t.right_title}</h2>
          <div className="space-y-3">
            <LimitBar label={t.right_volume_short} value={plan ? usedVolume : cargoVolume} limit={maxVolume} unit={t.unit_m3} digits={2} overText={t.right_over} />
            <LimitBar label={t.right_mass_short} value={plan ? placedWeight : totalWeight} limit={vehicle.maxWeight} unit={t.unit_kg} digits={1} overText={t.right_over} />
          </div>
          {!plan && cargoItems.length > 0 && <p className="mt-2 text-[11px] text-gray-500 dark:text-slate-400">{t.right_before}</p>}

          <button onClick={() => void store.optimize()} disabled={optimizing || cargoItems.length === 0 || tooMany}
            className="mt-4 w-full flex items-center justify-center gap-2 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed transition-colors">
            {optimizing
              ? <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              : <Zap size={14} />}
            {optimizing ? t.right_optimizing : t.right_optimize}
          </button>
          {tooMany && <p className="mt-2 text-[11px] leading-snug text-red-600 dark:text-red-400">{t.right_too_many.replace('{n}', String(MAX_UNITS))}</p>}
        </div>

        {plan && (
          <div className="px-4 py-3 border-b border-gray-200 dark:border-slate-700 space-y-2">
            {unplaced.length === 0 ? (
              <div className="flex items-center gap-2 text-xs font-medium text-green-700 dark:text-green-400">
                <ShieldCheck size={14} className="flex-shrink-0" /><span className="flex-1">{t.right_all_placed}</span>
                <span className="tabular-nums">{placed.length} / {totalItems}</span>
              </div>
            ) : (
              <button onClick={() => store.setUnplacedOpen(true)}
                className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg border border-amber-300 dark:border-amber-900/50 bg-amber-50 dark:bg-amber-950/20 text-left hover:bg-amber-100/70 dark:hover:bg-amber-900/20 transition-colors">
                <AlertTriangle size={14} className="text-amber-600 dark:text-amber-400 flex-shrink-0" />
                <span className="flex-1 text-xs font-medium text-amber-900 dark:text-amber-300">{t.right_unplaced}: {unplaced.length} {t.unit_pcs}</span>
                <span className="flex items-center text-[11px] text-amber-800 dark:text-amber-400">{t.unplaced_details}<ChevronRight size={12} /></span>
              </button>
            )}
            <div className={`flex items-center gap-2 text-xs ${verified ? 'text-gray-600 dark:text-slate-300' : 'font-semibold text-red-600 dark:text-red-400'}`}>
              {verified ? <ShieldCheck size={14} className="flex-shrink-0" /> : <ShieldAlert size={14} className="flex-shrink-0" />}
              <span>{verified ? t.right_verified : `${t.right_violations}: ${plan.violations.length}`}</span>
            </div>
            <p className="text-[11px] leading-snug text-gray-500 dark:text-slate-400">
              {t.right_best_of.replace('{n}', String(plan.variantsTried))}. {t.right_heuristic_note}
            </p>
          </div>
        )}

        {plan && <WeightBalance placed={placed} vehicle={vehicle} />}
      </div>

      {/* Actions on the finished plan */}
      <div className="px-4 py-3 border-t border-gray-200 dark:border-slate-700 flex-shrink-0 space-y-2">
        <button disabled={!plan} title={plan ? undefined : t.report_need_plan}
          onClick={() => plan && openReport({
            projectName: projectName || t.report_title, vehicle, plan, totalUnits: totalItems, t,
            stops: Object.fromEntries(cargoItems.map(c => [c.id, c.stop ?? 1])),
            locale: lang === 'pl' ? 'pl-PL' : lang === 'ru' ? 'ru-RU' : 'en-GB',
          })}
          className="w-full flex items-center justify-center gap-2 py-2 rounded-lg border border-gray-300 dark:border-slate-600 text-xs font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-slate-800 disabled:opacity-50 transition-colors">
          <FileText size={13} />{t.right_report}
        </button>
        <button onClick={store.clearPlan} disabled={!plan}
          className="w-full flex items-center justify-center gap-2 py-1.5 rounded-lg text-xs text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-slate-800 disabled:opacity-50 transition-colors">
          <Trash2 size={13} />{t.right_clear}
        </button>
      </div>
      {store.unplacedOpen && unplaced.length > 0 && (
        <UnplacedDialog unplaced={unplaced} cargoItems={cargoItems} onClose={() => store.setUnplacedOpen(false)} />
      )}
    </aside>
  );
}
