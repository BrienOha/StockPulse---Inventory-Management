import { useEffect, useState } from 'react';

const EMPTY_FORM = {
  sku: '',
  name: '',
  category: '',
  quantity: '0',
  min_stock: '5',
  unit_price: '0',
};

export function ProductModal({ product, onClose, onSave }) {
  const isEdit = Boolean(product);
  const [form, setForm] = useState(
    product
      ? {
          sku: product.sku,
          name: product.name,
          category: product.category,
          quantity: String(product.quantity),
          min_stock: String(product.min_stock),
          unit_price: String(product.unit_price),
        }
      : EMPTY_FORM
  );
  const [error, setError] = useState('');
  const [errorNonce, setErrorNonce] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await onSave({
        sku: form.sku.trim(),
        name: form.name.trim(),
        category: form.category.trim(),
        quantity: Number(form.quantity),
        min_stock: Number(form.min_stock),
        unit_price: Number(form.unit_price),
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
      aria-labelledby="product-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-card">
        <div className="modal-header">
          <h2 id="product-modal-title">{isEdit ? 'Edit Product' : 'Add New Product'}</h2>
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

            <div className="form-grid">
              <div className="form-field">
                <label htmlFor="sku">SKU *</label>
                <input
                  id="sku"
                  name="sku"
                  className="input"
                  placeholder="e.g. ELC-1004"
                  value={form.sku}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="form-field">
                <label htmlFor="category">Category *</label>
                <input
                  id="category"
                  name="category"
                  className="input"
                  placeholder="e.g. Electronics"
                  value={form.category}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>

            <div className="form-field">
              <label htmlFor="name">Product Name *</label>
              <input
                id="name"
                name="name"
                className="input"
                placeholder="e.g. Mechanical Keyboard"
                value={form.name}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-grid">
              <div className="form-field">
                <label htmlFor="quantity">Current Stock Quantity *</label>
                <input
                  id="quantity"
                  name="quantity"
                  type="number"
                  min="0"
                  step="1"
                  className="input"
                  value={form.quantity}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="form-field">
                <label htmlFor="min_stock">Minimum Stock Threshold *</label>
                <input
                  id="min_stock"
                  name="min_stock"
                  type="number"
                  min="0"
                  step="1"
                  className="input"
                  value={form.min_stock}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>

            <div className="form-field">
              <label htmlFor="unit_price">Unit Price (PHP) *</label>
              <input
                id="unit_price"
                name="unit_price"
                type="number"
                min="0"
                step="0.01"
                className="input"
                value={form.unit_price}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-pill btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-pill btn-primary" disabled={submitting}>
              {submitting ? 'Saving…' : isEdit ? 'Save Changes' : 'Create Product'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
