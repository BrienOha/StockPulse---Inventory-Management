import { useEffect, useState } from 'react';

export function TransactionModal({ products, initialProduct, initialType = 'IN', onClose, onSubmit }) {
  const [productId, setProductId] = useState(
    initialProduct ? String(initialProduct.id) : products[0] ? String(products[0].id) : ''
  );
  const [type, setType] = useState(initialType);
  const [quantity, setQuantity] = useState('1');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [errorNonce, setErrorNonce] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  const selectedProduct = products.find((p) => String(p.id) === String(productId));
  const qtyNum = Number(quantity) || 0;
  const projected = selectedProduct
    ? type === 'IN'
      ? selectedProduct.quantity + qtyNum
      : selectedProduct.quantity - qtyNum
    : null;

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await onSubmit({
        product_id: Number(productId),
        type,
        quantity: Number(quantity),
        note: note.trim(),
      });
      onClose();
    } catch (err) {
      setError(err.message);
      setErrorNonce((n) => n + 1);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tx-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-card">
        <div className="modal-header">
          <h2 id="tx-modal-title">Record Stock Transaction</h2>
          <button type="button" className="banner-close" onClick={onClose} aria-label="Close modal">
            ×
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {error && (
              <div key={errorNonce} className="banner banner-error reject-shake" role="alert">
                {error}
              </div>
            )}

            <div className="form-field">
              <label htmlFor="tx-product">Product *</label>
              <select
                id="tx-product"
                className="select"
                value={productId}
                onChange={(e) => setProductId(e.target.value)}
                required
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.sku} — {p.name} (Stock: {p.quantity})
                  </option>
                ))}
              </select>
            </div>

            <div className="form-grid">
              <div className="form-field">
                <label htmlFor="tx-type">Movement Type *</label>
                <select
                  id="tx-type"
                  className="select"
                  value={type}
                  onChange={(e) => setType(e.target.value)}
                >
                  <option value="IN">Stock-In (+)</option>
                  <option value="OUT">Stock-Out (-)</option>
                </select>
              </div>

              <div className="form-field">
                <label htmlFor="tx-quantity">Quantity *</label>
                <input
                  id="tx-quantity"
                  type="number"
                  min="1"
                  step="1"
                  className="input"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  required
                />
              </div>
            </div>

            {selectedProduct && (
              <div
                key={projected < 0 ? `tx-warn-${errorNonce}` : 'tx-ok'}
                className={`tx-summary-card ${projected < 0 ? 'warn' : ''}`}
              >
                <div className="tx-summary-row">
                  <div className="tx-summary-metric">
                    <span className="tx-summary-label">Current Stock</span>
                    <span className="tx-summary-num">{selectedProduct.quantity}</span>
                  </div>

                  <span className={`tx-summary-delta ${type === 'IN' ? 'in' : 'out'}`}>
                    {type === 'IN' ? `+${qtyNum}` : `-${qtyNum}`}
                  </span>

                  <div className="tx-summary-metric right">
                    <span className="tx-summary-label">Projected Stock</span>
                    <span className="tx-summary-num projected">{projected}</span>
                  </div>
                </div>
                {projected < 0 && (
                  <div className="tx-summary-warn-text">
                    Insufficient stock — this movement will be rejected by the backend atomic guard.
                  </div>
                )}
              </div>
            )}

            <div className="form-field">
              <label htmlFor="tx-note">Reference / Note</label>
              <textarea
                id="tx-note"
                rows={3}
                className="textarea"
                placeholder="e.g. Purchase Order #1042 or Department issuance"
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-pill btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-pill btn-primary"
              disabled={submitting || !productId}
            >
              {submitting ? 'Recording…' : type === 'IN' ? 'Record Stock-In' : 'Record Stock-Out'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
