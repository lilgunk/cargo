import { useMemo, useRef, useState } from 'react';
import { vehicleService } from '../services/vehicleService';
import { DEFAULT_SUPPORT_RATIO } from '../algorithm/packCargo';
import { verifyPacking } from '../algorithm/verifyPacking';
import { looseUnits } from '../algorithm/transitStability';
import { computePlan, type PlanResult } from '../algorithm/computePlan';
import type { CargoItem, CargoKind, RotationRule, VehicleId } from '../types';
import type { SavedProject } from '../services/projectService';

const COLORS = [
  '#818cf8', '#34d399', '#fbbf24', '#f87171', '#60a5fa', '#a78bfa', '#fb923c', '#4ade80',
  '#f472b6', '#2dd4bf', '#a3e635', '#e879f9', '#38bdf8', '#c08457', '#6366f1', '#059669',
];

export interface NewCargo {
  name: string;
  length: number;
  width: number;
  height: number;
  weight: number;
  quantity: number;
  rotation: RotationRule;
  stackable: boolean;
  floorOnly?: boolean;
  kind?: CargoKind;
  stop?: number;
}

export type { PlanResult };

const AUTO_NAME = /^Ładunek \d+$/;

/** Same size, weight and loading rules (name, colour and quantity aside). */
function sameSpec(a: NewCargo, b: NewCargo): boolean {
  return a.length === b.length && a.width === b.width && a.height === b.height && a.weight === b.weight
    && a.rotation === b.rotation && a.stackable === b.stackable && !!a.floorOnly === !!b.floorOnly
    && (a.kind ?? 'box') === (b.kind ?? 'box') && (a.stop ?? 1) === (b.stop ?? 1);
}

function freeAutoName(items: CargoItem[]): string {
  let n = items.length + 1;
  while (items.some(c => c.name === `Ładunek ${n}`)) n++;
  return `Ładunek ${n}`;
}

/** The planner starts with an empty cargo list (tests and the demo pass SAMPLE_CARGO). */
export function useCargoStore(initialCargo: CargoItem[] = []) {
  const defaultVehicle = vehicleService.getDefault();
  const [vehicleId, setVehicleIdRaw] = useState<VehicleId>(defaultVehicle.id);
  const [cargoItems, setCargoItems] = useState<CargoItem[]>(initialCargo);
  const [plan, setPlanRaw] = useState<PlanResult | null>(null);
  const [step, setStepRaw] = useState(0);
  const [optimizing, setOptimizing] = useState(false);
  const [unplacedOpen, setUnplacedOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showLoose, setShowLoose] = useState(false);
  // grows with every change of the input, so a plan computed for an older list is ignored
  const revision = useRef(0);

  // a new plan is shown complete; no plan → step 0
  function setPlan(p: PlanResult | null) {
    setPlanRaw(p);
    setShowLoose(false);
    setStepRaw(p?.placed.length ?? 0);
  }

  /** The vehicle or the cargo changed: the old plan no longer applies. */
  function invalidatePlan() {
    revision.current++;
    setOptimizing(false);
    setUnplacedOpen(false);
    setPlan(null);
  }

  function setStep(n: number) {
    setStepRaw(Math.max(0, Math.min(plan?.placed.length ?? 0, n)));
  }

  const vehicle = vehicleService.getById(vehicleId) ?? defaultVehicle;

  function setVehicleId(id: VehicleId) {
    setVehicleIdRaw(id);
    invalidatePlan();
  }

  /** Adds cargo; an identical item already on the list gets a higher quantity instead of a new row. */
  function addCargo(fields: NewCargo): boolean {
    setCargoItems(prev => {
      const typed = fields.name.trim();
      const twin = prev.find(c => sameSpec(c, fields) && (typed ? c.name === typed : AUTO_NAME.test(c.name)));
      if (twin) return prev.map(c => (c === twin ? { ...c, quantity: c.quantity + fields.quantity } : c));
      const used = new Set(prev.map(c => c.color));
      const color = COLORS.find(c => !used.has(c)) ?? COLORS[prev.length % COLORS.length];
      return [...prev, { id: `cargo-${crypto.randomUUID()}`, ...fields, name: typed || freeAutoName(prev), color }];
    });
    invalidatePlan();
    return true;
  }

  function updateCargo(id: string, changes: Partial<NewCargo>) {
    setCargoItems(prev => prev.map(c => (c.id === id ? { ...c, ...changes, name: changes.name?.trim() || c.name } : c)));
    invalidatePlan();
  }

  function removeCargo(id: string) {
    setCargoItems(prev => prev.filter(c => c.id !== id));
    setSelectedId(s => (s === id ? null : s));
    invalidatePlan();
  }

  /** Highlights one cargo item in the views; the same id again clears the highlight. */
  function toggleSelected(id: string) {
    setShowLoose(false);
    setSelectedId(s => (s === id ? null : id));
  }

  /** Highlights the units that need straps (instead of one cargo item) in the finished load. */
  function toggleLoose() {
    setSelectedId(null);
    setStepRaw(plan?.placed.length ?? 0);
    setShowLoose(on => !on);
  }

  function clearAll(newVehicleId?: VehicleId) {
    if (newVehicleId) setVehicleIdRaw(newVehicleId);
    setCargoItems([]);
    setSelectedId(null);
    invalidatePlan();
  }

  /** Removes the computed plan (the cargo list stays). */
  function clearPlan() {
    invalidatePlan();
  }

  /** Restores a saved project; the stored plan is re-checked by the verifier. */
  function loadProject(p: SavedProject) {
    const v = vehicleService.getById(p.vehicle.id) ?? p.vehicle;
    setSelectedId(null);
    invalidatePlan();
    setVehicleIdRaw(v.id);
    setCargoItems(p.cargoItems);
    setPlan(p.plan && {
      ...p.plan,
      violations: verifyPacking(p.cargoItems, v, p.plan.placed, DEFAULT_SUPPORT_RATIO),
      elapsedMs: 0,
    });
  }

  /** Computes the plan (in a Web Worker in the browser). */
  async function optimize(): Promise<PlanResult> {
    const started = ++revision.current;
    setOptimizing(true);
    try {
      const p = await computePlan(cargoItems, vehicle, DEFAULT_SUPPORT_RATIO);
      if (revision.current === started) {
        setPlan(p);
        setUnplacedOpen(p.unplaced.length > 0);
      }
      return p;
    } finally {
      if (revision.current === started) setOptimizing(false);
    }
  }

  // units that could fall while driving, by loading step
  const loose = useMemo(() => new Set(plan ? looseUnits(plan.placed, vehicle).map(l => l.step) : []), [plan, vehicle]);

  const placed   = plan?.placed ?? [];
  const unplaced = plan?.unplaced ?? [];

  const totalWeight   = cargoItems.reduce((s, c) => s + c.weight * c.quantity, 0);
  const totalItems    = cargoItems.reduce((s, c) => s + c.quantity, 0);
  const cargoVolumeMm3 = cargoItems.reduce((s, c) => s + c.length * c.width * c.height * c.quantity, 0);
  const placedVolumeMm3 = placed.reduce((s, u) => s + u.length * u.width * u.height, 0);
  const placedWeight  = placed.reduce((s, u) => s + u.weight, 0);
  const maxVolumeMm3  = vehicle.length * vehicle.width * vehicle.height;
  const usedVolume    = placedVolumeMm3 / 1e9;
  const cargoVolume   = cargoVolumeMm3 / 1e9;
  const maxVolume     = maxVolumeMm3 / 1e9;
  const freeVolume    = Math.max(0, maxVolume - usedVolume);
  const occupancy     = Math.min(100, Math.round((placedVolumeMm3 / maxVolumeMm3) * 100));

  return {
    vehicleId, setVehicleId,
    cargoItems, addCargo, updateCargo, removeCargo, clearAll, clearPlan,
    optimizing, unplacedOpen, setUnplacedOpen, selectedId, toggleSelected, loose, showLoose, toggleLoose,
    vehicle, plan, placed, unplaced, optimize, step, setStep, loadProject,
    totalWeight, totalItems, placedWeight,
    usedVolume, cargoVolume, maxVolume, freeVolume, occupancy,
  };
}

export type CargoStore = ReturnType<typeof useCargoStore>;
