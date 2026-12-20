import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { ProductRepository } from '../repositories/ProductRepository.js';
import { TransactionRepository } from '../repositories/TransactionRepository.js';

function createMockPool(queryHandler, connectHandler) {
  const calls = [];
  return {
    calls,
    async query(sql, params) {
      calls.push({ sql, params });
      return queryHandler(sql, params);
    },
    async connect() {
      return connectHandler();
    },
  };
}

describe('ProductRepository', () => {
  it('findAll builds parameterized filters for search, category, and lowStockOnly', async () => {
    const sampleRow = {
      id: 1,
      sku: 'ELC-1002',
      name: 'Wireless Optical Mouse',
      category: 'Electronics',
      quantity: 4,
      min_stock: 8,
      unit_price: '650.00',
      created_at: '2026-12-19T00:00:00.000Z',
      updated_at: '2026-12-19T00:00:00.000Z',
    };
    const pool = createMockPool(() => ({ rows: [sampleRow] }));
    const repo = new ProductRepository(pool);

    const results = await repo.findAll({
      search: 'Mouse',
      category: 'Electronics',
      lowStockOnly: true,
    });

    assert.equal(results.length, 1);
    assert.equal(results[0].unit_price, 650);
    assert.equal(pool.calls.length, 1);
    assert.match(pool.calls[0].sql, /\$1/);
    assert.match(pool.calls[0].sql, /\$2/);
    assert.match(pool.calls[0].sql, /quantity <= min_stock/);
    assert.deepEqual(pool.calls[0].params, ['%Mouse%', 'Electronics']);
  });

  it('create inserts product using parameterized query and normalizes numeric fields', async () => {
    const pool = createMockPool((sql, params) => ({
      rows: [
        {
          id: 7,
          sku: params[0],
          name: params[1],
          category: params[2],
          quantity: params[3],
          min_stock: params[4],
          unit_price: String(params[5]),
          created_at: '2026-12-19T00:00:00.000Z',
          updated_at: '2026-12-19T00:00:00.000Z',
        },
      ],
    }));
    const repo = new ProductRepository(pool);

    const created = await repo.create({
      sku: 'TST-001',
      name: 'Keyboard',
      category: 'Electronics',
      quantity: 12,
      min_stock: 5,
      unit_price: 1250.5,
    });

    assert.equal(created.id, 7);
    assert.equal(created.sku, 'TST-001');
    assert.equal(created.unit_price, 1250.5);
    assert.deepEqual(pool.calls[0].params, ['TST-001', 'Keyboard', 'Electronics', 12, 5, 1250.5]);
  });

  it('update, findById, findBySku, delete, and adjustStock execute parameterized SQL', async () => {
    const baseRow = {
      id: 2,
      sku: 'OFC-2001',
      name: 'Bond Paper',
      category: 'Office Supplies',
      quantity: 20,
      min_stock: 10,
      unit_price: '245.00',
      created_at: '2026-12-19T00:00:00.000Z',
      updated_at: '2026-12-19T00:00:00.000Z',
    };
    const pool = createMockPool(() => ({ rows: [baseRow] }));
    const repo = new ProductRepository(pool);

    assert.equal((await repo.findById(2)).sku, 'OFC-2001');
    assert.equal((await repo.findBySku('OFC-2001')).id, 2);
    assert.equal(
      (
        await repo.update(2, {
          sku: 'OFC-2001',
          name: 'Bond Paper A4',
          category: 'Office Supplies',
          quantity: 25,
          min_stock: 10,
          unit_price: 250,
        })
      ).id,
      2
    );
    assert.equal((await repo.adjustStock(2, -5)).id, 2);
    assert.equal((await repo.delete(2)).id, 2);
    assert.equal(pool.calls.length, 5);
  });
});

describe('TransactionRepository', () => {
  it('recordStockTransaction commits atomic stock-in with row lock and releases client', async () => {
    const clientCalls = [];
    let released = false;

    const mockClient = {
      async query(sql, params) {
        clientCalls.push({ sql: sql.trim(), params });
        if (sql.includes('FOR UPDATE')) {
          return {
            rows: [
              {
                id: 1,
                sku: 'ELC-1001',
                name: 'USB-C Dock',
                category: 'Electronics',
                quantity: 10,
                min_stock: 5,
                unit_price: '2450.00',
              },
            ],
          };
        }
        if (sql.includes('UPDATE products')) {
          return {
            rows: [
              {
                id: 1,
                sku: 'ELC-1001',
                name: 'USB-C Dock',
                category: 'Electronics',
                quantity: params[0],
                min_stock: 5,
                unit_price: '2450.00',
              },
            ],
          };
        }
        if (sql.includes('INSERT INTO stock_transactions')) {
          return {
            rows: [
              {
                id: 99,
                product_id: params[0],
                type: params[1],
                quantity: params[2],
                note: params[3],
                created_at: '2026-12-19T00:00:00.000Z',
              },
            ],
          };
        }
        return { rows: [] };
      },
      release() {
        released = true;
      },
    };

    const pool = createMockPool(null, () => mockClient);
    const repo = new TransactionRepository(pool);

    const result = await repo.recordStockTransaction({
      product_id: 1,
      type: 'IN',
      quantity: 5,
      note: 'Supplier delivery',
    });

    assert.equal(result.product.quantity, 15);
    assert.equal(result.transaction.id, 99);
    assert.equal(result.transaction.product_sku, 'ELC-1001');
    assert.equal(clientCalls[0].sql, 'BEGIN');
    assert.equal(clientCalls[clientCalls.length - 1].sql, 'COMMIT');
    assert.equal(released, true);
  });

  it('recordStockTransaction rolls back and rejects stock-out that would go negative', async () => {
    const clientCalls = [];
    let released = false;

    const mockClient = {
      async query(sql, params) {
        clientCalls.push({ sql: sql.trim(), params });
        if (sql.includes('FOR UPDATE')) {
          return {
            rows: [
              {
                id: 2,
                sku: 'ELC-1002',
                name: 'Wireless Mouse',
                category: 'Electronics',
                quantity: 3,
                min_stock: 5,
                unit_price: '650.00',
              },
            ],
          };
        }
        return { rows: [] };
      },
      release() {
        released = true;
      },
    };

    const pool = createMockPool(null, () => mockClient);
    const repo = new TransactionRepository(pool);

    await assert.rejects(
      () =>
        repo.recordStockTransaction({
          product_id: 2,
          type: 'OUT',
          quantity: 10,
          note: 'Excessive dispatch',
        }),
      (err) => err.statusCode === 400 && err.code === 'INSUFFICIENT_STOCK'
    );

    assert.equal(clientCalls[0].sql, 'BEGIN');
    assert.equal(clientCalls[clientCalls.length - 1].sql, 'ROLLBACK');
    assert.equal(released, true);
  });

  it('recordStockTransaction rolls back with 404 when product does not exist', async () => {
    const clientCalls = [];
    let released = false;

    const mockClient = {
      async query(sql) {
        clientCalls.push(sql.trim());
        return { rows: [] };
      },
      release() {
        released = true;
      },
    };

    const pool = createMockPool(null, () => mockClient);
    const repo = new TransactionRepository(pool);

    await assert.rejects(
      () => repo.recordStockTransaction({ product_id: 999, type: 'IN', quantity: 2 }),
      (err) => err.statusCode === 404 && err.code === 'PRODUCT_NOT_FOUND'
    );

    assert.equal(clientCalls[clientCalls.length - 1], 'ROLLBACK');
    assert.equal(released, true);
  });
});
