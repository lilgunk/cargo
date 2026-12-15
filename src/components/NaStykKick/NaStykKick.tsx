import { useCallback, useEffect, useImperativeHandle, useRef, useState, type CSSProperties, type Ref } from 'react';
import { NaStykKickScene } from './NaStykKickScene';
import { FPS, LAST_FRAME } from './timeline';

export type NaStykKickHandle = {
  /** Plays the kick once from the first frame. Restarts if already playing. */
  play: () => void;
};

type Props = {
  ref?: Ref<NaStykKickHandle>;
  /** Play once on mount. Default: false (shows the first frame until play()). */
  autoPlay?: boolean;
  /** Render "Weszło." caption below the logo. Default: true. */
  showWord?: boolean;
  onComplete?: () => void;
  className?: string;
  style?: CSSProperties;
};

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/**
 * NaStyk brand animation for the app. Transparent background, plays once per play() call.
 * With prefers-reduced-motion the final frame is shown right away.
 */
export function NaStykKick({ ref, autoPlay = false, showWord = true, onComplete, className, style }: Props) {
  const [frame, setFrame] = useState(() => (prefersReducedMotion() ? LAST_FRAME : 0));
  const raf = useRef(0);
  const onCompleteRef = useRef(onComplete);
  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  const play = useCallback(() => {
    cancelAnimationFrame(raf.current);
    // Every state change happens in an animation frame, never synchronously in the caller.
    if (prefersReducedMotion()) {
      raf.current = requestAnimationFrame(() => {
        setFrame(LAST_FRAME);
        onCompleteRef.current?.();
      });
      return;
    }
    let start = -1;
    const tick = (now: number) => {
      if (start < 0) start = now;
      const f = Math.min(LAST_FRAME, Math.floor(((now - start) / 1000) * FPS));
      setFrame(f);
      if (f < LAST_FRAME) raf.current = requestAnimationFrame(tick);
      else onCompleteRef.current?.();
    };
    raf.current = requestAnimationFrame(tick);
  }, []);

  useImperativeHandle(ref, () => ({ play }), [play]);

  useEffect(() => {
    if (autoPlay) play();
    return () => cancelAnimationFrame(raf.current);
  }, [autoPlay, play]);

  return <NaStykKickScene frame={frame} showWord={showWord} className={className} style={style} />;
}
