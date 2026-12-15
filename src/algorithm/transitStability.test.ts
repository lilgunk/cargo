import { describe, expect, it } from 'vitest';
import type { PlacedUnit, Vehicle } from '../types';
import { fallRisk, looseUnits } from './transitStability';

const van: Vehicle = { id: 'v', name: 'Test', length: 3000, width: 1000, height: 1800, maxWeight: 1500, wheelArches: [] };
let step = 0;
const unit = (o: Partial<PlacedUnit>): PlacedUnit => ({
  step: ++step, cargoId: 'a', name: 'a', color: '', weight: 10, x: 0, y: 0, z: 0,
  length: 500, width: 1000, height: 400, support: 'floor', ...o,
});
const loose = (...units: PlacedUnit[]) => looseUnits(units, van).map(l => l.drop);

describe('what can fall while driving', () => {
  it('cargo standing on the floor does not fall', () => {
    expect(loose(unit({}), unit({ x: 500 }))).toEqual([]);
  });
  it('the open side of a stack: every higher box drops further', () => {
    expect(loose(unit({}), unit({ z: 400 }), unit({ z: 800 }))).toEqual([400, 800]);
  });
  it('a neighbour as high as the box holds it', () => {
    expect(loose(unit({}), unit({ z: 400 }), unit({ x: 500, height: 800 }))).toEqual([]);
  });
  it('a neighbour lower than the middle of the box does not hold it, but shortens the drop', () => {
    expect(loose(unit({}), unit({ z: 400 }), unit({ x: 500, height: 200 }))).toEqual([200]);
  });
  it('a gap smaller than half of the box still holds, a bigger one does not', () => {
    expect(loose(unit({}), unit({ z: 400 }), unit({ x: 700, height: 800 }))).toEqual([]);
    expect(loose(unit({}), unit({ z: 400 }), unit({ x: 800, height: 800 }))).toEqual([400]);
  });
  it('a tall narrow item standing free tips over', () => {
    expect(loose(unit({ length: 300, height: 1600 }))).toEqual([800]);
    expect(loose(unit({ length: 900, height: 1600 }))).toEqual([]);
  });
  it('the risk is zero for a single layer and grows with the height of the stack', () => {
    const low = [unit({}), unit({ z: 400 })];
    const high = [...low, unit({ z: 800 })];
    expect(fallRisk([unit({})], van)).toBe(0);
    expect(fallRisk(high, van)).toBeGreaterThan(fallRisk(low, van));
  });
});
