import { AppError } from '../utils/AppError.js';

function mapTransactionRow(row) {
  if (!row) return null;
  return {
    id: Number(row.id),
    product_id: Number(row.product_id),
    product_sku: row.product_sku ?? undefined,
    product_name: row.product_name ?? undefined,
    type: row.type,
    quantity: Number(row.quantity),
    note: row.note,
    created_at: row.created_at,
  };
}

function mapProductRow(row) {
  if (!row) return null;
  return {
    id: Number(row.id),
    sku: row.sku,
    name: row.name,
    category: row.category,
    quantity: Number(row.quantity),
    min_stock: Number(row.min_stock),
    unit_price: Number(row.unit_price),
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export class TransactionRepository {
  constructor(pool) {
    this.pool = pool;
  }

  async findAll({ productId, type, limit = 100 } = {}) {
    const conditions = [];
    const params = [];

    if (productId) {
      params.push(Number(productId));
      conditions.push(`t.product_id = $${params.length}`);
    }

    if (type && (type === 'IN' || type === 'OUT')) {
      params.push(type);
      conditions.push(`t.type = $${params.length}`);
    }

    params.push(Math.min(Math.max(Number(limit) || 100, 1), 500));
    const limitIdx = params.length;

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const sql = `
      SELECT t.id, t.product_id, p.sku AS product_sku, p.name AS product_name,
             t.type, t.quantity, t.note, t.created_at
      FROM stock_transactions t
      JOIN products p ON p.id = t.product_id
      ${whereClause}
      ORDER BY t.created_at DESC, t.id DESC
      LIMIT $${limitIdx}
    `;

    const { rows } = await this.pool.query(sql, params);
    return rows.map(mapTransactionRow);
  }

  async findByProductId(productId) {
    const { rows } = await this.pool.query(
      `SELECT t.id, t.product_id, p.sku AS product_sku, p.name AS product_name,
              t.type, t.quantity, t.note, t.created_at
       FROM stock_transactions t
       JOIN products p ON p.id = t.product_id
       WHERE t.product_id = $1
       ORDER BY t.created_at DESC, t.id DESC`,
      [productId]
    );
    return rows.map(mapTransactionRow);
  }

  async recordStockTransaction({ product_id, type, quantity, note = '' }) {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');

      const productResult = await client.query(
        `SELECT id, sku, name, category, quantity, min_stock, unit_price, created_at, updated_at
         FROM products
         WHERE id = $1
         FOR UPDATE`,
        [product_id]
      );

      if (productResult.rows.length === 0) {
        throw new AppError(`Product with id ${product_id} not found`, 404, 'PRODUCT_NOT_FOUND');
      }

      const product = productResult.rows[0];
      const currentQty = Number(product.quantity);
      const nextQty = type === 'IN' ? currentQty + quantity : currentQty - quantity;

      if (nextQty < 0) {
        throw new AppError(
          `Insufficient stock for ${product.name}: available ${currentQty}, requested stock-out ${quantity}`,
          400,
          'INSUFFICIENT_STOCK'
        );
      }

      const updatedProductResult = await client.query(
        `UPDATE products
         SET quantity = $1,
             updated_at = NOW()
         WHERE id = $2
         RETURNING id, sku, name, category, quantity, min_stock, unit_price, created_at, updated_at`,
        [nextQty, product_id]
      );

      const txResult = await client.query(
        `INSERT INTO stock_transactions (product_id, type, quantity, note)
         VALUES ($1, $2, $3, $4)
         RETURNING id, product_id, type, quantity, note, created_at`,
        [product_id, type, quantity, note]
      );

      await client.query('COMMIT');

      const updatedProduct = mapProductRow(updatedProductResult.rows[0]);
      const transaction = mapTransactionRow({
        ...txResult.rows[0],
        product_sku: updatedProduct.sku,
        product_name: updatedProduct.name,
      });

      return { transaction, product: updatedProduct };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }
}
