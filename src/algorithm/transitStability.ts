// Which units could fall while driving (braking, acceleration, cornering)?
//
// Simplified geometric test, no friction and no straps. A unit is HELD on a side when a
// wall or other cargo at the height of its centre is so close that the unit cannot slide
// by half of its own size — its centre then always stays above what it stands on.
// Otherwise it can slide off, and what matters is how deep it would drop on that side.
import type { PlacedUnit, Vehicle } from '../types';

export interface LooseUnit {
  step: number;
  /** how deep the unit would drop on its worst side (mm) */
  drop: number;
}

/** Smaller steps between neighbouring tops are normal in a layered load. */
export const DROP_TOLERANCE = 150; // mm
/** A unit standing free on the floor tips at 0.5 g when its base is narrower than half of its height. */
const TIP_RATIO = 0.5;
/** Every side is probed at three places across its width; the middle result counts. */
const PROBES = [1 / 6, 1 / 2, 5 / 6];

export function looseUnits(placed: PlacedUnit[], vehicle: Vehicle): LooseUnit[] {
  const solids = [
    ...placed.map(u => ({ x0: u.x, x1: u.x + u.length, y0: u.y, y1: u.y + u.width, z0: u.z, z1: u.z + u.height })),
    ...(vehicle.wheelArches ?? []).flatMap(a => [
      { x0: a.startX, x1: a.endX, y0: 0, y1: a.intrusionPerSide, z0: 0, z1: a.heightFromFloor },
      { x0: a.startX, x1: a.endX, y0: vehicle.width - a.intrusionPerSide, y1: vehicle.width, z0: 0, z1: a.heightFromFloor },
    ]),
  ];
  const out: LooseUnit[] = [];

  placed.forEach((u, i) => {
    const middle = u.z + u.height / 2;
    const mx = u.length / 2, my = u.width / 2;
    // only cargo within half a unit's size around it matters
    const near = solids.filter((s, j) => j !== i && s.z0 <= middle
      && s.x0 < u.x + u.length + mx && s.x1 > u.x - mx && s.y0 < u.y + u.width + my && s.y1 > u.y - my);
    let worst = 0;
    for (const axis of ['x', 'y'] as const) {
      const size = axis === 'x' ? u.length : u.width;
      const across = axis === 'x' ? u.width : u.length;
      const tips = u.z === 0 && size < TIP_RATIO * u.height;
      if (u.z === 0 && !tips) continue; // stands on the floor: it may slide, but not fall
      const limit = axis === 'x' ? vehicle.length : vehicle.width;
      for (const dir of [-1, 1]) {
        const face = dir < 0 ? u[axis] : u[axis] + size;
        const reach = face + dir * size / 2;
        if (reach <= 0 || reach >= limit) continue; // the wall holds it
        const lo = Math.min(face, reach), hi = Math.max(face, reach);
        const drops = PROBES.map(p => {
          const q = (axis === 'x' ? u.y : u.x) + across * p;
          let top = 0;
          for (const s of near) {
            const a0 = axis === 'x' ? s.x0 : s.y0, a1 = axis === 'x' ? s.x1 : s.y1;
            const b0 = axis === 'x' ? s.y0 : s.x0, b1 = axis === 'x' ? s.y1 : s.x1;
            if (a0 >= hi || a1 <= lo || q < b0 || q >= b1) continue;
            if (s.z1 >= middle) return 0; // held by this neighbour
            top = Math.max(top, s.z1);
          }
          return tips ? u.height / 2 : Math.max(0, u.z - top);
        }).sort((a, b) => a - b);
        worst = Math.max(worst, drops[1]);
      }
    }
    if (worst > DROP_TOLERANCE) out.push({ step: u.step, drop: worst });
  });
  return out;
}

/**
 * 0 = nothing can fall; grows with the mass of the loose units and the height they would
 * drop from, relative to the whole load falling from the roof.
 */
export function fallRisk(placed: PlacedUnit[], vehicle: Vehicle): number {
  const weight = new Map(placed.map(u => [u.step, u.weight]));
  const total = placed.reduce((s, u) => s + u.weight, 0);
  if (total === 0) return 0;
  return looseUnits(placed, vehicle).reduce((s, l) => s + weight.get(l.step)! * l.drop, 0) / (total * vehicle.height);
}
