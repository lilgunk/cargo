import { AlertTriangle, ShieldAlert } from 'lucide-react';
import { useSettings } from '../../contexts/SettingsContext';
import { weightDistribution } from '../../algorithm/weightDistribution';
import type { CargoStore } from '../../hooks/useCargoStore';
import type { Vehicle } from '../../types';

function SplitBar({ left, labelLeft, labelRight, warn }: {
  left: number; labelLeft: string; labelRight: string; warn?: boolean;
}) {
  const l = Math.round(left * 100);
  return (
    <div>
      <div className="flex justify-between gap-2 text-[13px] text-muted mb-1 tabular-nums leading-tight">
        <span>{labelLeft} <b className="text-ink font-semibold">{l}%</b></span>
        <span><b className="text-ink font-semibold">{100 - l}%</b> {labelRight}</span>
      </div>
      <div className="relative h-1.5 rounded-full bg-field overflow-hidden">
        <div
          className={`absolute inset-y-0 left-0 rounded-full transition-all duration-300 ${warn ? 'bg-danger' : 'bg-accent'}`}
          style={{ width: `${l}%` }}
        />
        <div className="absolute inset-y-0 left-1/2 w-[2px] -ml-px bg-panel" />
      </div>
    </div>
  );
}

/** Top-down van floor diagram with live Centre of Gravity marker. */
function TopCogDiagram({ vehicle, cx, cy, warn }: {
  vehicle: Vehicle; cx: number; cy: number; warn: boolean;
}) {
  const holdX = 46;
  const holdY = 6;
  const holdW = 190;
  const holdH = 66;
  const sx = holdW / vehicle.length;
  const sy = holdH / vehicle.width;

  const dotX = holdX + Math.max(4, Math.min(holdW - 4, cx * sx));
  const dotY = holdY + Math.max(4, Math.min(holdH - 4, cy * sy));
  const arches = vehicle.wheelArches ?? [];

  return (
    <div className="rounded-control bg-field/80 border border-line/60 px-2 py-1">
      <svg viewBox="0 0 248 78" className="w-full h-auto max-h-[54px] block" fill="none" aria-hidden="true">
        {/* Cab nose on the left */}
        <path
          d={`M46 ${holdY} L22 ${holdY + 4} C12 ${holdY + 7} 8 ${holdY + 17} 8 ${holdY + holdH / 2} C8 ${holdY + holdH - 17} 12 ${holdY + holdH - 7} 22 ${holdY + holdH - 4} L46 ${holdY + holdH} Z`}
          className="fill-panel stroke-line"
          strokeWidth="1.5"
        />
        {/* Windshield hint */}
        <path
          d={`M35 ${holdY + 10} C26 ${holdY + 14} 23 ${holdY + 25} 23 ${holdY + holdH / 2} C23 ${holdY + holdH - 25} 26 ${holdY + holdH - 14} 35 ${holdY + holdH - 10}`}
          className="stroke-accent/45"
          strokeWidth="2"
          strokeLinecap="round"
        />

        {/* Cargo hold floor */}
        <rect
          x={holdX}
          y={holdY}
          width={holdW}
          height={holdH}
          rx="4"
          className="fill-panel stroke-line"
          strokeWidth="1.5"
        />

        {/* Wheel arches along top & bottom walls */}
        {arches.map((a, idx) => {
          const ax = holdX + a.startX * sx;
          const aw = (a.endX - a.startX) * sx;
          const intr = a.intrusionPerSide * sy;
          return (
            <g key={idx}>
              <rect x={ax} y={holdY} width={aw} height={intr} rx="2" className="fill-field stroke-line" strokeWidth="1" />
              <rect x={ax} y={holdY + holdH - intr} width={aw} height={intr} rx="2" className="fill-field stroke-line" strokeWidth="1" />
            </g>
          );
        })}

        {/* Centre crosshairs */}
        <line
          x1={holdX + holdW / 2}
          y1={holdY + 4}
          x2={holdX + holdW / 2}
          y2={holdY + holdH - 4}
          className="stroke-line"
          strokeWidth="1"
          strokeDasharray="3 3"
        />
        <line
          x1={holdX + 4}
          y1={holdY + holdH / 2}
          x2={holdX + holdW - 4}
          y2={holdY + holdH / 2}
          className="stroke-line"
          strokeWidth="1"
          strokeDasharray="3 3"
        />

        {/* Live Centre of Gravity point */}
        <circle
          cx={dotX}
          cy={dotY}
          r="10"
          className={warn ? 'fill-danger/20' : 'fill-accent/20'}
        />
        <circle
          cx={dotX}
          cy={dotY}
          r="4.5"
          className={warn ? 'fill-danger stroke-panel' : 'fill-accent stroke-panel'}
          strokeWidth="2"
        />
      </svg>
    </div>
  );
}

/** Centre of gravity diagram, front/rear and left/right split, plus straps alert ONLY when needed. */
export function WeightBalance({ store }: { store: CargoStore }) {
  const { placed, vehicle, loose, showLoose, toggleLoose } = store;
  const { t } = useSettings();
  const wd = weightDistribution(placed, vehicle);
  if (!wd.centre) return null;
  const warnings = [wd.lateralImbalance && t.weight_warn_lateral, wd.highCentre && t.weight_warn_high].filter(Boolean) as string[];

  return (
    <div className="space-y-2">
      {/* Straps warning: stays above Weight Balance and renders ONLY when loose units exist */}
      {loose.size > 0 && (
        <div className="rounded-control border border-danger/35 bg-danger-soft p-2.5">
          <div className="flex items-start gap-2">
            <ShieldAlert size={16} className="text-danger flex-shrink-0 mt-0.5" />
            <div className="min-w-0 flex-1">
              <p className="text-[13px] leading-snug font-semibold text-danger">
                {t.transit_loose.replace('{n}', String(loose.size))}
              </p>
              <button
                type="button"
                onClick={toggleLoose}
                aria-pressed={showLoose}
                className="mt-1.5 inline-flex items-center px-2.5 py-1 rounded-lg bg-panel text-[13px] font-semibold text-danger border border-danger/30 hover:bg-danger hover:text-white transition-colors"
              >
                {showLoose ? t.legend_clear : t.transit_show}
              </button>
            </div>
          </div>
        </div>
      )}

      <h3 className="text-[15px] font-bold text-ink leading-tight">{t.weight_title}</h3>

      <TopCogDiagram vehicle={vehicle} cx={wd.centre.x} cy={wd.centre.y} warn={wd.lateralImbalance} />

      <div className="space-y-1.5">
        <SplitBar left={wd.frontShare} labelLeft={t.weight_front} labelRight={t.weight_rear} />
        <SplitBar left={wd.leftShare} labelLeft={t.weight_left} labelRight={t.weight_right} warn={wd.lateralImbalance} />
      </div>

      <div className="text-[13px] text-muted space-y-0.5 leading-snug">
        <div className="flex items-baseline justify-between gap-2">
          <span>{t.weight_centre_x}</span>
          <span className="tabular-nums font-semibold text-ink flex-shrink-0">{Math.round(wd.centre.x)} mm</span>
        </div>
        <div className="flex items-baseline justify-between gap-2">
          <span>{t.weight_centre_z}</span>
          <span className="tabular-nums font-semibold text-ink flex-shrink-0">{Math.round(wd.centre.z)} mm</span>
        </div>
      </div>

      {warnings.map(w => (
        <div key={w} className="flex gap-2 rounded-control bg-danger-soft/70 border border-danger/25 px-2.5 py-2 text-[13px] leading-snug text-danger">
          <AlertTriangle size={15} className="flex-shrink-0 mt-0.5" />
          <span>{w}</span>
        </div>
      ))}
    </div>
  );
}
