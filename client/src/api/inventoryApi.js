async function request(path, options = {}) {
  const response = await fetch(path, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const message = data?.error?.message || `Request failed (${response.status})`;
    const error = new Error(message);
    error.status = response.status;
    error.code = data?.error?.code;
    throw error;
  }

  return data;
}

export const inventoryApi = {
  getHealth() {
    return request('/api/health');
  },

  getProducts({ search = '', category = '', lowStock = false } = {}) {
    const params = new URLSearchParams();
    if (search.trim()) params.set('search', search.trim());
    if (category) params.set('category', category);
    if (lowStock) params.set('lowStock', 'true');
    const qs = params.toString();
    return request(`/api/products${qs ? `?${qs}` : ''}`);
  },

  createProduct(payload) {
    return request('/api/products', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateProduct(id, payload) {
    return request(`/api/products/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  deleteProduct(id) {
    return request(`/api/products/${id}`, {
      method: 'DELETE',
    });
  },

  getTransactions({ type = '', productId = '' } = {}) {
    const params = new URLSearchParams();
    if (type) params.set('type', type);
    if (productId) params.set('productId', productId);
    const qs = params.toString();
    return request(`/api/transactions${qs ? `?${qs}` : ''}`);
  },

  recordTransaction(payload) {
    return request('/api/transactions', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
};
