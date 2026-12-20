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

export class ProductRepository {
  constructor(pool) {
    this.pool = pool;
  }

  async findAll({ search, category, lowStockOnly } = {}) {
    const conditions = [];
    const params = [];

    if (search && search.trim() !== '') {
      params.push(`%${search.trim()}%`);
      const idx = params.length;
      conditions.push(`(sku ILIKE $${idx} OR name ILIKE $${idx} OR category ILIKE $${idx})`);
    }

    if (category && category.trim() !== '') {
      params.push(category.trim());
      conditions.push(`category = $${params.length}`);
    }

    if (lowStockOnly) {
      conditions.push('quantity <= min_stock');
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const sql = `
      SELECT id, sku, name, category, quantity, min_stock, unit_price, created_at, updated_at
      FROM products
      ${whereClause}
      ORDER BY id ASC
    `;

    const { rows } = await this.pool.query(sql, params);
    return rows.map(mapProductRow);
  }

  async findById(id) {
    const { rows } = await this.pool.query(
      `SELECT id, sku, name, category, quantity, min_stock, unit_price, created_at, updated_at
       FROM products
       WHERE id = $1`,
      [id]
    );
    return mapProductRow(rows[0]);
  }

  async findBySku(sku) {
    const { rows } = await this.pool.query(
      `SELECT id, sku, name, category, quantity, min_stock, unit_price, created_at, updated_at
       FROM products
       WHERE LOWER(sku) = LOWER($1)`,
      [sku]
    );
    return mapProductRow(rows[0]);
  }

  async create({ sku, name, category, quantity, min_stock, unit_price }) {
    const { rows } = await this.pool.query(
      `INSERT INTO products (sku, name, category, quantity, min_stock, unit_price)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, sku, name, category, quantity, min_stock, unit_price, created_at, updated_at`,
      [sku, name, category, quantity, min_stock, unit_price]
    );
    return mapProductRow(rows[0]);
  }

  async update(id, { sku, name, category, quantity, min_stock, unit_price }) {
    const { rows } = await this.pool.query(
      `UPDATE products
       SET sku = $1,
           name = $2,
           category = $3,
           quantity = $4,
           min_stock = $5,
           unit_price = $6,
           updated_at = NOW()
       WHERE id = $7
       RETURNING id, sku, name, category, quantity, min_stock, unit_price, created_at, updated_at`,
      [sku, name, category, quantity, min_stock, unit_price, id]
    );
    return mapProductRow(rows[0]);
  }

  async delete(id) {
    const { rows } = await this.pool.query(
      `DELETE FROM products
       WHERE id = $1
       RETURNING id, sku, name, category, quantity, min_stock, unit_price, created_at, updated_at`,
      [id]
    );
    return mapProductRow(rows[0]);
  }

  async adjustStock(id, delta) {
    const { rows } = await this.pool.query(
      `UPDATE products
       SET quantity = quantity + $1,
           updated_at = NOW()
       WHERE id = $2 AND quantity + $1 >= 0
       RETURNING id, sku, name, category, quantity, min_stock, unit_price, created_at, updated_at`,
      [delta, id]
    );
    return mapProductRow(rows[0]);
  }
}
