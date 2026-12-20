import { useEffect, useRef } from 'react';
import { useCountUp } from '../hooks/useCountUp.js';

const currencyFormatter = new Intl.NumberFormat('en-PH', {
  style: 'currency',
  currency: 'PHP',
  maximumFractionDigits: 0,
});

export function HeroSection({
  summary,
  health,
  hasProducts,
  onAddProduct,
  onRecordMovement,
  onExploreWorkspace,
}) {
  const stageRef = useRef(null);
  const frameRef = useRef(null);

  const safe = summary || {
    total_products: 0,
    total_units: 0,
    low_stock_count: 0,
    out_of_stock_count: 0,
    total_value: 0,
  };

  const healthyCount = Math.max(0, safe.total_products - safe.low_stock_count);
  const healthPct =
    safe.total_products > 0 ? Math.round((healthyCount / safe.total_products) * 100) : 100;

  const animatedSkus = Math.round(useCountUp(safe.total_products, 560));
  const animatedValue = Math.round(useCountUp(safe.total_value, 640));

  useEffect(() => {
    const stage = stageRef.current;
    const frame = frameRef.current;
    if (!stage || !frame) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    let rafId = null;
    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;

    const animate = () => {
      currentX += (targetX - currentX) * 0.12;
      currentY += (targetY - currentY) * 0.12;

      frame.style.transform = `perspective(1000px) rotateX(${currentX.toFixed(2)}deg) rotateY(${currentY.toFixed(2)}deg)`;

      if (Math.abs(targetX - currentX) > 0.02 || Math.abs(targetY - currentY) > 0.02) {
        rafId = window.requestAnimationFrame(animate);
      } else {
        rafId = null;
      }
    };

    const schedule = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(animate);
      }
    };

    const handlePointerMove = (e) => {
      const rect = stage.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / rect.width - 0.5;
      const ny = (e.clientY - rect.top) / rect.height - 0.5;
      targetY = nx * 8;
      targetX = -ny * 6;
      schedule();
    };

    const handlePointerLeave = () => {
      targetX = 0;
      targetY = 0;
      schedule();
    };

    stage.addEventListener('pointermove', handlePointerMove);
    stage.addEventListener('pointerleave', handlePointerLeave);

    return () => {
      stage.removeEventListener('pointermove', handlePointerMove);
      stage.removeEventListener('pointerleave', handlePointerLeave);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      frame.style.transform = '';
    };
  }, []);

  return (
    <section className="hero-showcase" aria-label="Inventory overview showcase">
      {/* Flat Floating Geometric Accents (matching system_explainer.mp4 deco shapes) */}
      <div className="hero-deco hero-deco-ring" aria-hidden="true">
        <svg width="34" height="34" viewBox="0 0 34 34" fill="none">
          <circle cx="17" cy="17" r="12" stroke="currentColor" strokeWidth="5" />
        </svg>
      </div>
      <div className="hero-deco hero-deco-dot" aria-hidden="true">
        <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
          <circle cx="9" cy="9" r="9" fill="currentColor" />
        </svg>
      </div>
      <div className="hero-deco hero-deco-plus" aria-hidden="true">
        <svg width="26" height="26" viewBox="0 0 26 26" fill="none">
          <rect x="10" y="2" width="6" height="22" rx="2" fill="currentColor" />
          <rect x="2" y="10" width="22" height="6" rx="2" fill="currentColor" />
        </svg>
      </div>
      <div className="hero-deco hero-deco-sq" aria-hidden="true">
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
          <rect x="2" y="2" width="16" height="16" rx="4" fill="currentColor" />
        </svg>
      </div>

      <div className="hero-copy">
        {health.checked && (
          <div className="hero-meta-row">
            <span className={`health-pill ${health.ok ? 'ok' : 'down'}`}>
              <span className="health-dot" aria-hidden="true" />
              {health.ok ? 'PostgreSQL Connected' : 'API / DB Offline'}
            </span>
          </div>
        )}

        <h2 className="hero-headline">
          <span className="reveal-mask">
            <span className="reveal-line" style={{ '--reveal-delay': '60ms' }}>
              Inventory that feels
            </span>
          </span>{' '}
          <span className="reveal-mask">
            <span className="reveal-line hero-headline-accent" style={{ '--reveal-delay': '150ms' }}>
              effortless.
            </span>
          </span>
        </h2>

        <div className="hero-cta-row">
          <button
            type="button"
            className="btn btn-pill btn-primary flat-wipe"
            onClick={onAddProduct}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M5 12h14" />
              <path d="M12 5v14" />
            </svg>
            Add Product
          </button>

          <button
            type="button"
            className="btn btn-pill btn-movement flat-wipe"
            onClick={onRecordMovement}
            disabled={!hasProducts}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="m17 2 4 4-4 4" />
              <path d="M3 11v-1a4 4 0 0 1 4-4h14" />
              <path d="m7 22-4-4 4-4" />
              <path d="M21 13v1a4 4 0 0 1-4 4H3" />
            </svg>
            Record Stock Movement
          </button>

          <button
            type="button"
            className="btn btn-pill btn-soft flat-wipe"
            onClick={onExploreWorkspace}
          >
            Inventory Workspace
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 5v14" />
              <path d="m19 12-7 7-7-7" />
            </svg>
          </button>
        </div>
      </div>

      <div className="hero-telemetry-stage" ref={stageRef}>
        <div className="hero-browser" ref={frameRef}>
          <div className="hero-browser-bar">
            <span className="hero-traffic-dots" aria-hidden="true">
              <span className="dot-red" />
              <span className="dot-amber" />
              <span className="dot-green" />
            </span>
            <span className="hero-browser-url">stockpulse.local / telemetry</span>
            <span className="hero-live-tag">LIVE</span>
          </div>

          <div className="hero-browser-body">
            <div className="telemetry-top-row">
              <div className="telemetry-stat">
                <span className="telemetry-label">Active SKUs</span>
                <span className="telemetry-num">{animatedSkus}</span>
              </div>
              <div className="telemetry-stat">
                <span className="telemetry-label">Total Valuation</span>
                <span className="telemetry-num accent">{currencyFormatter.format(animatedValue)}</span>
              </div>
            </div>

            <div className="telemetry-health-box">
              <div className="telemetry-health-head">
                <span className="telemetry-label">Stock Health Ratio</span>
                <span className="telemetry-pct">{healthPct}% Healthy</span>
              </div>
              <div
                className="telemetry-bar-track"
                role="progressbar"
                aria-label="Stock health percentage"
                aria-valuenow={healthPct}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div
                  className={`telemetry-bar-fill ${healthPct >= 70 ? 'healthy' : ''}`}
                  style={{ width: `${healthPct}%` }}
                />
              </div>
              <div className="telemetry-health-foot">
                <span>{healthyCount} in stock</span>
                <span>{safe.low_stock_count} alert{safe.low_stock_count === 1 ? '' : 's'}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
