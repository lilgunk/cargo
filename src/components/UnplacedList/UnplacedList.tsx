import {
  AlertTriangle, Activity, Boxes, DoorOpen, Layers, LayoutGrid, Lightbulb, MapPin, Maximize2, Scale, Weight,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useSettings } from '../../contexts/SettingsContext';
import type { CargoItem, UnplacedReason, UnplacedUnit } from '../../types';

const REASON_ICON: Record<UnplacedReason, LucideIcon> = {
  TOO_LARGE: Maximize2,
  DOOR_OPENING: DoorOpen,
  PAYLOAD_EXCEEDED: Weight,
  NO_SPACE: Boxes,
  NO_FLOOR_SPACE: LayoutGrid,
  NOT_STACKABLE: Layers,
  INSUFFICIENT_SUPPORT: Scale,
  UNSTABLE: Activity,
  DELIVERY_ORDER: MapPin,
};

interface Group { reason: UnplacedReason; count: number; items: { id: string; name: string; color: string; count: number }[] }

/** Cargo that did not fit — one clear card per reason, with affected items and action hint. */
export function UnplacedList({ unplaced, cargoItems }: { unplaced: UnplacedUnit[]; cargoItems: CargoItem[] }) {
  const { t } = useSettings();
  const groups = new Map<UnplacedReason, Group>();
  for (const u of unplaced) {
    const g = groups.get(u.reason) ?? { reason: u.reason, count: 0, items: [] };
    g.count++;
    const it = g.items.find(i => i.id === u.cargoId);
    if (it) it.count++;
    else g.items.push({ id: u.cargoId, name: u.name, color: cargoItems.find(c => c.id === u.cargoId)?.color ?? '#94a3b8', count: 1 });
    groups.set(u.reason, g);
  }
  const sorted = [...groups.values()].sort((a, b) => b.count - a.count);
  const total = cargoItems.reduce((s, c) => s + c.quantity, 0);

  return (
    <>
      <div className="flex items-center justify-between mb-3">
        <span className="flex items-center gap-1.5 text-[14px] font-semibold text-danger">
          <AlertTriangle size={15} /> {t.right_unplaced} ({unplaced.length})
        </span>
        <span className="text-[13px] text-muted tabular-nums">{unplaced.length} / {total} {t.unit_pcs}</span>
      </div>
      <div className="space-y-2.5">
        {sorted.map(g => {
          const Icon = REASON_ICON[g.reason] ?? AlertTriangle;
          return (
            <div key={g.reason} className="rounded-control border border-danger/30 bg-danger-soft/70 p-3">
              <div className="flex items-start gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-danger text-white flex items-center justify-center flex-shrink-0">
                  <Icon size={15} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-[14px] font-semibold leading-snug text-ink">{t[`reason_${g.reason}`]}</span>
                    <span className="flex-shrink-0 px-2 py-0.5 rounded-lg bg-danger text-white text-[13px] font-semibold tabular-nums">
                      × {g.count}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {g.items.slice(0, 6).map(i => (
                      <span
                        key={i.id}
                        className="inline-flex items-center gap-1.5 max-w-full px-2 py-0.5 rounded-lg bg-panel border border-line text-[13px] text-ink"
                      >
                        <span className="w-2.5 h-2.5 rounded-sm flex-shrink-0" style={{ backgroundColor: i.color }} />
                        <span className="truncate">{i.name}</span>
                        {i.count > 1 && <span className="text-muted tabular-nums">×{i.count}</span>}
                      </span>
                    ))}
                    {g.items.length > 6 && (
                      <span className="px-1.5 py-0.5 text-[13px] text-muted">+{g.items.length - 6}</span>
                    )}
                  </div>
                </div>
              </div>
              <div className="flex gap-2 mt-2.5 pt-2.5 border-t border-danger/20 text-[13px] leading-snug text-muted">
                <Lightbulb size={15} className="flex-shrink-0 mt-0.5 text-accent" />
                <span>{t[`hint_${g.reason}`]}</span>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}
