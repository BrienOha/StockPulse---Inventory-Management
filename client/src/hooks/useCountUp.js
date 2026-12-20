import { useEffect, useRef, useState } from 'react';

export function useCountUp(target, duration = 560) {
  const safeTarget = Number.isFinite(Number(target)) ? Number(target) : 0;
  const [value, setValue] = useState(safeTarget);
  const currentRef = useRef(safeTarget);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced || duration <= 0 || currentRef.current === safeTarget) {
      currentRef.current = safeTarget;
      setValue(safeTarget);
      return;
    }

    const startVal = currentRef.current;
    const delta = safeTarget - startVal;
    let rafId = null;
    let startTime = null;

    const step = (ts) => {
      if (startTime === null) startTime = ts;
      const t = Math.min(1, (ts - startTime) / duration);
      const eased = 1 - (1 - t) ** 3;
      const next = t < 1 ? startVal + delta * eased : safeTarget;
      currentRef.current = next;
      setValue(next);
      if (t < 1) rafId = window.requestAnimationFrame(step);
    };

    rafId = window.requestAnimationFrame(step);
    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, [safeTarget, duration]);

  return value;
}
