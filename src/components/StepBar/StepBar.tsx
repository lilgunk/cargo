import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play, SkipBack, SkipForward } from 'lucide-react';
import type { CargoStore } from '../../hooks/useCargoStore';
import { useSettings } from '../../contexts/SettingsContext';

/**
 * Step-by-step loading control dock: readable from a metre away at the van doors,
 * with 48px prev/next touch targets, playback controls, and scrubber slider.
 */
export function StepBar({ store }: { store: CargoStore }) {
  const { t } = useSettings();
  const { placed, step, setStep } = store;
  const [playing, setPlaying] = useState(false);
  const total = placed.length;

  // playback stops by itself at the last step
  const isPlaying = playing && step < total;

  useEffect(() => {
    if (!isPlaying) return;
    const id = setTimeout(() => setStep(step + 1), 600);
    return () => clearTimeout(id);
  }, [isPlaying, step, setStep]);

  if (total === 0) return null;
  const current = step > 0 ? placed[step - 1] : null;
  // manual navigation stops playback
  const go = (n: number) => { setPlaying(false); setStep(n); };

  const smallBtn =
    'w-7 h-7 sm:w-8 sm:h-8 flex-shrink-0 rounded-lg flex items-center justify-center text-muted hover:text-ink hover:bg-field disabled:opacity-35 transition-colors';

  return (
    <div className="px-3 py-3 sm:px-4">
      <div className="flex items-center gap-2 sm:gap-3">
        {/* 48px Previous button */}
        <button
          type="button"
          onClick={() => go(step - 1)}
          disabled={step === 0}
          aria-label={t.step_prev}
          className="w-12 h-12 flex-shrink-0 rounded-control bg-field hover:bg-accent-soft text-ink disabled:opacity-35 flex items-center justify-center transition-colors"
        >
          <ChevronLeft size={22} />
        </button>

        {/* Center step info — large step counter + playback + current cargo */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-1.5">
            <span className="text-[17px] sm:text-[20px] font-bold leading-tight text-ink tabular-nums whitespace-nowrap">
              {t.step_label} {step} / {total}
            </span>

            <div className="flex items-center flex-shrink-0">
              <button type="button" className={smallBtn} onClick={() => go(0)} disabled={step === 0} aria-label={t.step_first}>
                <SkipBack size={14} />
              </button>
              <button
                type="button"
                onClick={() => { if (step >= total) setStep(0); setPlaying(!isPlaying); }}
                aria-label={isPlaying ? t.step_pause : t.step_play}
                className="w-8 h-8 flex-shrink-0 rounded-full bg-accent-soft hover:bg-accent text-accent hover:text-white flex items-center justify-center transition-colors"
              >
                {isPlaying ? <Pause size={14} /> : <Play size={14} className="ml-0.5" />}
              </button>
              <button type="button" className={smallBtn} onClick={() => go(total)} disabled={step === total} aria-label={t.step_last}>
                <SkipForward size={14} />
              </button>
            </div>
          </div>

          <div
            className="text-[13px] sm:text-[14px] text-muted truncate mt-0.5 leading-snug"
            title={current?.name}
          >
            {current ? (
              <>
                <span
                  className="inline-block w-2.5 h-2.5 rounded-sm mr-1.5 align-middle"
                  style={{ backgroundColor: current.color }}
                />
                <span className="font-semibold text-ink">{current.name}</span>
                <span className="tabular-nums"> · {current.length}×{current.width}×{current.height}</span>
                <span> · {t[`support_${current.support}`]}</span>
              </>
            ) : (
              t.step_empty
            )}
          </div>
        </div>

        {/* 48px Next button (primary electric blue for one-handed loader use) */}
        <button
          type="button"
          onClick={() => go(step + 1)}
          disabled={step === total}
          aria-label={t.step_next}
          className="w-12 h-12 flex-shrink-0 rounded-control bg-accent hover:bg-accent-hover text-white disabled:opacity-35 flex items-center justify-center transition-colors"
        >
          <ChevronRight size={22} />
        </button>
      </div>

      {/* Scrubber slider */}
      <input
        type="range"
        min={0}
        max={total}
        value={step}
        onChange={e => go(Number(e.target.value))}
        aria-label={t.step_label}
        className="w-full mt-2.5 h-2 accent-accent cursor-pointer block"
      />
    </div>
  );
}
