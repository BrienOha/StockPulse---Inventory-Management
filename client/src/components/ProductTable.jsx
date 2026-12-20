const currencyFormatter = new Intl.NumberFormat('en-PH', {
  style: 'currency',
  currency: 'PHP',
});

function StatusBadge({ status }) {
  if (status === 'OUT_OF_STOCK') {
    return (
      <span className="badge badge-out-of-stock">
        <span className="badge-dot" aria-hidden="true" />
        Out of Stock
      </span>
    );
  }
  if (status === 'LOW_STOCK') {
    return (
      <span className="badge badge-low-stock">
        <span className="badge-dot" aria-hidden="true" />
        Low Stock
      </span>
    );
  }
  return (
    <span className="badge badge-in-stock">
      <span className="badge-dot" aria-hidden="true" />
      In Stock
    </span>
  );
}

export function ProductTable({
  products,
  loading,
  onQuickTransaction,
  onEdit,
  onDelete,
  confirmDeleteId,
  onCancelDelete,
}) {
  if (loading) {
    return (
      <div className="empty-state">
        <div className="empty-state-icon" aria-hidden="true">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 12a9 9 0 1 1-6.219-8.56" />
          </svg>
        </div>
        <p className="empty-state-title">Loading inventory records…</p>
      </div>
    );
  }

  if (products.length === 0) {
    return (
      <div className="empty-state">
        <div className="empty-state-icon" aria-hidden="true">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.3-4.3" />
          </svg>
        </div>
        <p className="empty-state-title">No products match the current filter</p>
        <p className="empty-state-sub">Try clearing your search criteria or add a new product.</p>
      </div>
    );
  }

  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>SKU</th>
            <th>Product Name</th>
            <th>Category</th>
            <th className="num">Stock / Min</th>
            <th className="num">Unit Price</th>
            <th>Status</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {products.map((product, index) => {
            const qtyClass =
              product.stock_status === 'OUT_OF_STOCK'
                ? 'out'
                : product.stock_status === 'LOW_STOCK'
                ? 'low'
                : '';

            const rowClass =
              product.stock_status === 'OUT_OF_STOCK'
                ? 'data-row row-out-of-stock'
                : product.stock_status === 'LOW_STOCK'
                ? 'data-row row-low-stock'
                : 'data-row';

            return (
              <tr
                key={product.id}
                className={rowClass}
                style={{ '--row-delay': `${Math.min(index, 10) * 32}ms` }}
              >
                <td>
                  <span className="sku-pill">{product.sku}</span>
                </td>
                <td className="product-name-cell">{product.name}</td>
                <td>
                  <span className="category-tag">{product.category}</span>
                </td>
                <td className="num">
                  <span className={`stock-qty ${qtyClass}`}>{product.quantity}</span>
                  <span className="stock-min-muted"> / {product.min_stock}</span>
                </td>
                <td className="num">{currencyFormatter.format(product.unit_price)}</td>
                <td>
                  <StatusBadge status={product.stock_status} />
                </td>
                <td>
                  <div className="actions-cell">
                    <div className="action-group" aria-label="Stock movement actions">
                      <button
                        type="button"
                        className="btn btn-sm btn-pill btn-in"
                        onClick={() => onQuickTransaction(product, 'IN')}
                      >
                        + In
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm btn-pill btn-out"
                        onClick={() => onQuickTransaction(product, 'OUT')}
                      >
                        - Out
                      </button>
                    </div>

                    <span className="action-divider" aria-hidden="true" />

                    <div className="action-group" aria-label="Record management actions">
                      <button
                        type="button"
                        className="btn btn-sm btn-pill btn-secondary"
                        onClick={() => onEdit(product)}
                      >
                        Edit
                      </button>
                      {confirmDeleteId === product.id ? (
                        <>
                          <button
                            type="button"
                            className="btn btn-sm btn-pill btn-danger"
                            onClick={() => onDelete(product.id, true)}
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-pill btn-secondary"
                            onClick={onCancelDelete}
                          >
                            Cancel
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          className="btn btn-sm btn-pill btn-ghost-danger"
                          onClick={() => onDelete(product.id, false)}
                        >
                          Delete
                        </button>
                      )}
                    </div>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
