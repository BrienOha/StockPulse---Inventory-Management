import { useCountUp } from '../hooks/useCountUp.js';

const currencyFormatter = new Intl.NumberFormat('en-PH', {
  style: 'currency',
  currency: 'PHP',
});

export function SummaryCards({ summary, lowStockOnly, onToggleLowStock }) {
  const safe = summary || {
    total_products: 0,
    total_units: 0,
    low_stock_count: 0,
    out_of_stock_count: 0,
    total_value: 0,
  };

  const animatedProducts = Math.round(useCountUp(safe.total_products, 520));
  const animatedUnits = Math.round(useCountUp(safe.total_units, 580));
  const animatedAlerts = Math.round(useCountUp(safe.low_stock_count, 500));
  const animatedValue = useCountUp(safe.total_value, 640);

  return (
    <section className="summary-grid" aria-label="Inventory summary metrics">
      <div
        className="summary-card bento-tile flat-wipe kpi-products"
        style={{ '--tile-delay': '0ms' }}
      >
        <div className="summary-card-top">
          <span className="summary-label-group">
            <span className="summary-dot dot-blue" aria-hidden="true" />
            <span className="summary-label">Total Products</span>
          </span>
          <span className="summary-icon accent" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
              <path d="m3.3 7 8.7 5 8.7-5" />
              <path d="M12 22V12" />
            </svg>
          </span>
        </div>
        <div className="summary-value">{animatedProducts}</div>
        <div className="summary-sub">Active SKUs in PostgreSQL</div>
      </div>

      <div
        className="summary-card bento-tile flat-wipe kpi-units"
        style={{ '--tile-delay': '60ms' }}
      >
        <div className="summary-card-top">
          <span className="summary-label-group">
            <span className="summary-dot dot-violet" aria-hidden="true" />
            <span className="summary-label">Total Units On Hand</span>
          </span>
          <span className="summary-icon violet" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="m12 2 10 5-10 5L2 7l10-5Z" />
              <path d="m2 17 10 5 10-5" />
              <path d="m2 12 10 5 10-5" />
            </svg>
          </span>
        </div>
        <div className="summary-value">{animatedUnits.toLocaleString()}</div>
        <div className="summary-sub">Combined stock quantity</div>
      </div>

      <button
        type="button"
        className={`summary-card bento-tile flat-wipe kpi-alert interactive ${
          safe.low_stock_count > 0 ? 'alert-active' : ''
        } ${lowStockOnly ? 'filter-selected' : ''}`}
        style={{ '--tile-delay': '120ms' }}
        onClick={onToggleLowStock}
        aria-pressed={lowStockOnly}
      >
        <div className="summary-card-top">
          <span className="summary-label-group">
            <span className="summary-dot dot-coral" aria-hidden="true" />
            <span className="summary-label">Low / Out-of-Stock Alerts</span>
          </span>
          <span className={`summary-icon ${safe.low_stock_count > 0 ? 'warn' : ''}`} aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
              <path d="M12 9v4" />
              <path d="M12 17h.01" />
            </svg>
          </span>
        </div>
        <div className="summary-value">{animatedAlerts}</div>
        <div className="summary-sub">
          {safe.out_of_stock_count} out of stock • {lowStockOnly ? 'Showing alerts only' : 'Click to filter'}
        </div>
      </button>

      <div
        className="summary-card bento-tile flat-wipe kpi-value"
        style={{ '--tile-delay': '180ms' }}
      >
        <div className="summary-card-top">
          <span className="summary-label-group">
            <span className="summary-dot dot-mint" aria-hidden="true" />
            <span className="summary-label">Total Inventory Value</span>
          </span>
          <span className="summary-icon emerald" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="12" y1="2" x2="12" y2="22" />
              <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
            </svg>
          </span>
        </div>
        <div className="summary-value">{currencyFormatter.format(animatedValue)}</div>
        <div className="summary-sub">Units × Unit Price</div>
      </div>
    </section>
  );
}
