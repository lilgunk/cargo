import { AlertTriangle, ShieldCheck } from 'lucide-react';
import { useSettings } from '../../contexts/SettingsContext';
import { weightDistribution } from '../../algorithm/weightDistribution';
import type { CargoStore } from '../../hooks/useCargoStore';

function SplitBar({ left, labelLeft, labelRight, warn }: { left: number; labelLeft: string; labelRight: string; warn?: boolean }) {
  const l = Math.round(left * 100);
  return (
    <div>
      <div className="flex justify-between text-[10px] text-gray-500 dark:text-slate-400 mb-1">
        <span>{labelLeft} <b className="text-gray-800 dark:text-gray-100 tabular-nums">{l}%</b></span>
        <span><b className="text-gray-800 dark:text-gray-100 tabular-nums">{100 - l}%</b> {labelRight}</span>
      </div>
      <div className="relative h-1.5 rounded-full bg-gray-200 dark:bg-slate-700 overflow-hidden">
        <div className={`absolute inset-y-0 left-0 ${warn ? 'bg-amber-500' : 'bg-blue-500'}`} style={{ width: `${l}%` }} />
        <div className="absolute inset-y-0 left-1/2 w-px bg-white dark:bg-slate-900" />
      </div>
    </div>
  );
}

/** Centre of gravity, left/right and front/rear split, and the units that need straps. */
export function WeightBalance({ store }: { store: CargoStore }) {
  const { placed, vehicle, loose, showLoose, toggleLoose } = store;
  const { t } = useSettings();
  const wd = weightDistribution(placed, vehicle);
  if (!wd.centre) return null;
  const warnings = [wd.lateralImbalance && t.weight_warn_lateral, wd.highCentre && t.weight_warn_high].filter(Boolean) as string[];

  return (
    <div className="px-4 pt-3 pb-3 border-b border-gray-200 dark:border-slate-700 flex-shrink-0 space-y-2.5">
      <div className="text-xs font-semibold text-gray-800 dark:text-gray-200">{t.weight_title}</div>
      <SplitBar left={wd.leftShare} labelLeft={t.weight_left} labelRight={t.weight_right} warn={wd.lateralImbalance} />
      <SplitBar left={wd.frontShare} labelLeft={t.weight_front} labelRight={t.weight_rear} />
      <div className="text-[10px] text-gray-500 dark:text-slate-400 space-y-0.5">
        <div className="flex justify-between"><span>{t.weight_centre_x}</span><span className="tabular-nums text-gray-800 dark:text-gray-200">{Math.round(wd.centre.x)} mm</span></div>
        <div className="flex justify-between"><span>{t.weight_centre_z}</span><span className="tabular-nums text-gray-800 dark:text-gray-200">{Math.round(wd.centre.z)} mm</span></div>
      </div>
      {loose.size === 0 ? (
        <p className="flex gap-1.5 text-[11px] leading-snug text-green-700 dark:text-green-400">
          <ShieldCheck size={13} className="flex-shrink-0 mt-px" />{t.transit_ok}
        </p>
      ) : (
        <div className="rounded-lg border border-amber-300 dark:border-amber-500/40 bg-amber-50 dark:bg-amber-500/10 px-2.5 py-2">
          <p className="flex gap-1.5 text-[11px] leading-snug text-amber-800 dark:text-amber-300">
            <AlertTriangle size={13} className="flex-shrink-0 mt-px" />{t.transit_loose.replace('{n}', String(loose.size))}
          </p>
          <button onClick={toggleLoose} aria-pressed={showLoose}
            className="mt-1.5 ml-[19px] text-[11px] font-semibold text-amber-800 dark:text-amber-300 underline underline-offset-2">
            {showLoose ? t.legend_clear : t.transit_show}
          </button>
        </div>
      )}
      {warnings.map(w => (
        <p key={w} className="flex gap-1.5 text-[10px] leading-snug text-amber-700 dark:text-amber-400">
          <AlertTriangle size={12} className="flex-shrink-0 mt-px" />{w}
        </p>
      ))}
    </div>
  );
}
