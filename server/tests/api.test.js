import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { InventoryService } from '../services/InventoryService.js';
import { createApp } from '../app.js';
import { AppError } from '../utils/AppError.js';

function createInMemoryRepos() {
  const products = [
    {
      id: 1,
      sku: 'ELC-1001',
      name: 'USB-C Dock',
      category: 'Electronics',
      quantity: 10,
      min_stock: 5,
      unit_price: 2000,
      created_at: '2026-12-19T00:00:00.000Z',
      updated_at: '2026-12-19T00:00:00.000Z',
    },
    {
      id: 2,
      sku: 'OFC-2001',
      name: 'Marker Set',
      category: 'Office Supplies',
      quantity: 3,
      min_stock: 5,
      unit_price: 150,
      created_at: '2026-12-19T00:00:00.000Z',
      updated_at: '2026-12-19T00:00:00.000Z',
    },
  ];
  const transactions = [];
  let nextProductId = 3;
  let nextTxId = 1;

  const productRepository = {
    async findAll({ search, category, lowStockOnly } = {}) {
      return products.filter((p) => {
        if (search && !`${p.sku} ${p.name} ${p.category}`.toLowerCase().includes(search.toLowerCase())) {
          return false;
        }
        if (category && p.category !== category) return false;
        if (lowStockOnly && p.quantity > p.min_stock) return false;
        return true;
      });
    },
    async findById(id) {
      return products.find((p) => p.id === id) || null;
    },
    async findBySku(sku) {
      return products.find((p) => p.sku.toLowerCase() === sku.toLowerCase()) || null;
    },
    async create(data) {
      const created = {
        id: nextProductId++,
        ...data,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      products.push(created);
      return created;
    },
    async update(id, data) {
      const idx = products.findIndex((p) => p.id === id);
      if (idx === -1) return null;
      products[idx] = { ...products[idx], ...data, updated_at: new Date().toISOString() };
      return products[idx];
    },
    async delete(id) {
      const idx = products.findIndex((p) => p.id === id);
      if (idx === -1) return null;
      const [removed] = products.splice(idx, 1);
      return removed;
    },
  };

  const transactionRepository = {
    async findAll({ productId, type } = {}) {
      return transactions.filter((t) => {
        if (productId && t.product_id !== productId) return false;
        if (type && t.type !== type) return false;
        return true;
      });
    },
    async recordStockTransaction({ product_id, type, quantity, note }) {
      const product = products.find((p) => p.id === product_id);
      if (!product) {
        throw new AppError(`Product with id ${product_id} not found`, 404, 'PRODUCT_NOT_FOUND');
      }
      const nextQty = type === 'IN' ? product.quantity + quantity : product.quantity - quantity;
      if (nextQty < 0) {
        throw new AppError('Insufficient stock', 400, 'INSUFFICIENT_STOCK');
      }
      product.quantity = nextQty;
      const transaction = {
        id: nextTxId++,
        product_id,
        product_sku: product.sku,
        product_name: product.name,
        type,
        quantity,
        note,
        created_at: new Date().toISOString(),
      };
      transactions.unshift(transaction);
      return { transaction, product: { ...product } };
    },
  };

  return { productRepository, transactionRepository };
}

describe('Express REST API & InventoryService', () => {
  let server;
  let baseUrl;
  let dbHealthy = true;

  before(async () => {
    const repos = createInMemoryRepos();
    const inventoryService = new InventoryService(repos);
    const app = createApp({
      inventoryService,
      checkDb: async () => {
        if (!dbHealthy) throw new Error('DB down');
        return true;
      },
    });

    await new Promise((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
  });

  it('GET /api/health returns 200 when DB is connected and 503 when unavailable', async () => {
    const okRes = await fetch(`${baseUrl}/api/health`);
    assert.equal(okRes.status, 200);
    const okBody = await okRes.json();
    assert.equal(okBody.status, 'ok');

    dbHealthy = false;
    const failRes = await fetch(`${baseUrl}/api/health`);
    assert.equal(failRes.status, 503);
    dbHealthy = true;
  });

  it('GET /api/products returns enriched products and dashboard summary', async () => {
    const res = await fetch(`${baseUrl}/api/products`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.products.length, 2);
    assert.equal(body.summary.total_products, 2);
    assert.equal(body.summary.low_stock_count, 1);
    assert.equal(body.products[1].stock_status, 'LOW_STOCK');
  });

  it('POST /api/products validates payload and prevents duplicate SKU', async () => {
    const badRes = await fetch(`${baseUrl}/api/products`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sku: '', name: 'Broken', category: 'Test', quantity: -1 }),
    });
    assert.equal(badRes.status, 400);

    const dupRes = await fetch(`${baseUrl}/api/products`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sku: 'ELC-1001',
        name: 'Duplicate',
        category: 'Electronics',
        quantity: 5,
        min_stock: 2,
        unit_price: 100,
      }),
    });
    assert.equal(dupRes.status, 409);

    const createRes = await fetch(`${baseUrl}/api/products`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sku: 'NET-9001',
        name: 'Gigabit Switch',
        category: 'Networking',
        quantity: 8,
        min_stock: 4,
        unit_price: 1500,
      }),
    });
    assert.equal(createRes.status, 201);
    const created = await createRes.json();
    assert.equal(created.product.sku, 'NET-9001');
  });

  it('POST /api/transactions updates stock and rejects negative stock-out', async () => {
    const inRes = await fetch(`${baseUrl}/api/transactions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ product_id: 2, type: 'IN', quantity: 5, note: 'Restock' }),
    });
    assert.equal(inRes.status, 201);
    const inBody = await inRes.json();
    assert.equal(inBody.product.quantity, 8);
    assert.equal(inBody.product.stock_status, 'IN_STOCK');

    const overOutRes = await fetch(`${baseUrl}/api/transactions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ product_id: 2, type: 'OUT', quantity: 50, note: 'Too many' }),
    });
    assert.equal(overOutRes.status, 400);
    const errBody = await overOutRes.json();
    assert.equal(errBody.error.code, 'INSUFFICIENT_STOCK');
  });
});
