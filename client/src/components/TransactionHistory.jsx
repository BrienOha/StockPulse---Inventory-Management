function formatDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  return d.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function TransactionHistory({ transactions, loading }) {
  if (loading) {
    return (
      <div className="empty-state">
        <div className="empty-state-icon" aria-hidden="true">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 12a9 9 0 1 1-6.219-8.56" />
          </svg>
        </div>
        <p className="empty-state-title">Loading transaction history…</p>
      </div>
    );
  }

  if (transactions.length === 0) {
    return (
      <div className="empty-state">
        <div className="empty-state-icon" aria-hidden="true">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 3v5h5" />
            <path d="M3.05 13A9 9 0 1 0 6 5.3L3 8" />
            <path d="M12 7v5l4 2" />
          </svg>
        </div>
        <p className="empty-state-title">No stock transactions recorded yet</p>
        <p className="empty-state-sub">Record a stock-in or stock-out movement to see audit history here.</p>
      </div>
    );
  }

  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Date &amp; Time</th>
            <th>SKU</th>
            <th>Product</th>
            <th>Type</th>
            <th className="num">Quantity</th>
            <th>Note</th>
          </tr>
        </thead>
        <tbody>
          {transactions.map((tx, index) => (
            <tr
              key={tx.id}
              className="data-row"
              style={{ '--row-delay': `${Math.min(index, 10) * 28}ms` }}
            >
              <td className="tx-date">{formatDate(tx.created_at)}</td>
              <td>
                <span className="sku-pill">{tx.product_sku || `#${tx.product_id}`}</span>
              </td>
              <td className="product-name-cell">{tx.product_name || `Product #${tx.product_id}`}</td>
              <td>
                <span className={`badge ${tx.type === 'IN' ? 'badge-tx-in' : 'badge-tx-out'}`}>
                  <span className="badge-dot" aria-hidden="true" />
                  {tx.type === 'IN' ? 'STOCK IN' : 'STOCK OUT'}
                </span>
              </td>
              <td className="num">
                <span className={`tx-qty ${tx.type === 'IN' ? 'in' : 'out'}`}>
                  {tx.type === 'IN' ? '+' : '-'}
                  {tx.quantity}
                </span>
              </td>
              <td className="tx-note">{tx.note || '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
