// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { NaStykKick } from './NaStykKick';
import { HINGE_X, LAST_FRAME, T, sceneAt } from './timeline';

const BOX_RIGHT = 542.5; // box's rightmost point at offset 0, as drawn in the scene

describe('NaStyk kick timeline', () => {
  it('starts as in the logo: box sticking out, door open, no "Weszło."', () => {
    const s = sceneAt(0);
    expect(BOX_RIGHT + s.boxX).toBeGreaterThan(HINGE_X + 40);
    expect(s.door).toBe(0);
    expect(s.word).toBe(0);
  });

  it('box is inside before the door starts to close, and the door ends shut', () => {
    expect(BOX_RIGHT + sceneAt(T.doorStart).boxX).toBeLessThanOrEqual(HINGE_X);
    expect(sceneAt(T.doorShut).door).toBe(1);
    expect(sceneAt(LAST_FRAME).door).toBe(1);
  });

  it('the van drives off out of the picture before "Weszło."', () => {
    expect(sceneAt(T.driveStart).vanX).toBe(0);
    expect(sceneAt(T.driveOut).vanX).toBeLessThanOrEqual(-800);
    expect(sceneAt(T.driveOut).word).toBe(0);
  });

  it('everything is still during the pause and at the end, except "Weszło."', () => {
    const a = sceneAt(T.driveDustEnd + 1);
    const b = sceneAt(T.wordIn);
    expect({ ...a, word: 0 }).toEqual({ ...b, word: 0 });
    expect(sceneAt(LAST_FRAME).word).toBe(1);
  });
});

describe('<NaStykKick />', () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('shows the first frame until play()', () => {
    render(<NaStykKick />);
    expect(screen.getByRole('img').getAttribute('aria-label')).toBe('NaStyk');
  });

  it('with prefers-reduced-motion shows the final frame right away', () => {
    vi.stubGlobal('matchMedia', (q: string) => ({ matches: q.includes('reduce'), media: q }));
    render(<NaStykKick autoPlay />);
    expect(screen.getByRole('img').getAttribute('aria-label')).toBe('NaStyk — Weszło.');
  });

  it('play() runs to the last frame and calls onComplete', async () => {
    let now = 0;
    const queue: FrameRequestCallback[] = [];
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => queue.push(cb));
    vi.stubGlobal('cancelAnimationFrame', () => {});
    const done = vi.fn();
    render(<NaStykKick autoPlay onComplete={done} />);
    await act(async () => {
      while (queue.length) {
        queue.shift()!(now);
        now += 1000 / 60;
      }
    });
    expect(done).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('img').getAttribute('aria-label')).toBe('NaStyk — Weszło.');
  });
});
