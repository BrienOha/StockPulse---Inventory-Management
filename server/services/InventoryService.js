import { AppError } from '../utils/AppError.js';

function parsePositiveInt(value, fieldName) {
  const num = Number(value);
  if (!Number.isInteger(num) || num <= 0) {
    throw new AppError(`${fieldName} must be a positive integer`, 400, 'VALIDATION_ERROR');
  }
  return num;
}

function parseNonNegativeInt(value, fieldName) {
  const num = Number(value);
  if (!Number.isInteger(num) || num < 0) {
    throw new AppError(`${fieldName} must be a non-negative integer`, 400, 'VALIDATION_ERROR');
  }
  return num;
}

function parseNonNegativeNumber(value, fieldName) {
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) {
    throw new AppError(`${fieldName} must be a non-negative number`, 400, 'VALIDATION_ERROR');
  }
  return Math.round(num * 100) / 100;
}

function validateProductPayload(payload = {}) {
  const sku = typeof payload.sku === 'string' ? payload.sku.trim().toUpperCase() : '';
  const name = typeof payload.name === 'string' ? payload.name.trim() : '';
  const category = typeof payload.category === 'string' ? payload.category.trim() : '';

  if (!sku || sku.length > 64) {
    throw new AppError('SKU is required and must be at most 64 characters', 400, 'VALIDATION_ERROR');
  }
  if (!name || name.length > 255) {
    throw new AppError('Product name is required and must be at most 255 characters', 400, 'VALIDATION_ERROR');
  }
  if (!category || category.length > 100) {
    throw new AppError('Category is required and must be at most 100 characters', 400, 'VALIDATION_ERROR');
  }

  const quantity = parseNonNegativeInt(payload.quantity ?? 0, 'quantity');
  const min_stock = parseNonNegativeInt(payload.min_stock ?? 5, 'min_stock');
  const unit_price = parseNonNegativeNumber(payload.unit_price ?? 0, 'unit_price');

  return { sku, name, category, quantity, min_stock, unit_price };
}

function enrichProduct(product) {
  if (!product) return null;
  let stock_status = 'IN_STOCK';
  if (product.quantity === 0) {
    stock_status = 'OUT_OF_STOCK';
  } else if (product.quantity <= product.min_stock) {
    stock_status = 'LOW_STOCK';
  }
  return {
    ...product,
    stock_status,
    total_value: Math.round(product.quantity * product.unit_price * 100) / 100,
  };
}

function buildSummary(products) {
  let total_units = 0;
  let low_stock_count = 0;
  let out_of_stock_count = 0;
  let total_value = 0;
  const categories = new Set();

  for (const product of products) {
    total_units += product.quantity;
    total_value += product.quantity * product.unit_price;
    categories.add(product.category);
    if (product.quantity === 0) {
      out_of_stock_count += 1;
      low_stock_count += 1;
    } else if (product.quantity <= product.min_stock) {
      low_stock_count += 1;
    }
  }

  return {
    total_products: products.length,
    total_units,
    low_stock_count,
    out_of_stock_count,
    total_value: Math.round(total_value * 100) / 100,
    categories: Array.from(categories).sort(),
  };
}

export class InventoryService {
  constructor({ productRepository, transactionRepository }) {
    this.productRepository = productRepository;
    this.transactionRepository = transactionRepository;
  }

  async listProducts({ search, category, lowStockOnly } = {}) {
    const hasFilter = Boolean((search && search.trim()) || (category && category.trim()) || lowStockOnly);
    const filtered = await this.productRepository.findAll({
      search,
      category,
      lowStockOnly: Boolean(lowStockOnly),
    });
    const allProducts = hasFilter ? await this.productRepository.findAll() : filtered;

    return {
      products: filtered.map(enrichProduct),
      summary: buildSummary(allProducts),
    };
  }

  async getProductById(id) {
    const numericId = parsePositiveInt(id, 'id');
    const product = await this.productRepository.findById(numericId);
    if (!product) {
      throw new AppError(`Product with id ${numericId} not found`, 404, 'PRODUCT_NOT_FOUND');
    }
    return enrichProduct(product);
  }

  async createProduct(payload) {
    const data = validateProductPayload(payload);
    const existing = await this.productRepository.findBySku(data.sku);
    if (existing) {
      throw new AppError(`A product with SKU "${data.sku}" already exists`, 409, 'DUPLICATE_SKU');
    }
    const created = await this.productRepository.create(data);
    return enrichProduct(created);
  }

  async updateProduct(id, payload) {
    const numericId = parsePositiveInt(id, 'id');
    const existing = await this.productRepository.findById(numericId);
    if (!existing) {
      throw new AppError(`Product with id ${numericId} not found`, 404, 'PRODUCT_NOT_FOUND');
    }

    const data = validateProductPayload(payload);
    const duplicate = await this.productRepository.findBySku(data.sku);
    if (duplicate && duplicate.id !== numericId) {
      throw new AppError(`A product with SKU "${data.sku}" already exists`, 409, 'DUPLICATE_SKU');
    }

    const updated = await this.productRepository.update(numericId, data);
    return enrichProduct(updated);
  }

  async deleteProduct(id) {
    const numericId = parsePositiveInt(id, 'id');
    const deleted = await this.productRepository.delete(numericId);
    if (!deleted) {
      throw new AppError(`Product with id ${numericId} not found`, 404, 'PRODUCT_NOT_FOUND');
    }
    return enrichProduct(deleted);
  }

  async listTransactions({ productId, type, limit } = {}) {
    const parsedProductId = productId ? parsePositiveInt(productId, 'productId') : undefined;
    const normalizedType = type ? String(type).toUpperCase() : undefined;
    if (normalizedType && normalizedType !== 'IN' && normalizedType !== 'OUT') {
      throw new AppError('Transaction type filter must be IN or OUT', 400, 'VALIDATION_ERROR');
    }

    return this.transactionRepository.findAll({
      productId: parsedProductId,
      type: normalizedType,
      limit,
    });
  }

  async recordTransaction(payload = {}) {
    const product_id = parsePositiveInt(payload.product_id, 'product_id');
    const type = typeof payload.type === 'string' ? payload.type.trim().toUpperCase() : '';
    if (type !== 'IN' && type !== 'OUT') {
      throw new AppError('Transaction type must be either IN or OUT', 400, 'VALIDATION_ERROR');
    }

    const quantity = parsePositiveInt(payload.quantity, 'quantity');
    const note = typeof payload.note === 'string' ? payload.note.trim().slice(0, 500) : '';

    const result = await this.transactionRepository.recordStockTransaction({
      product_id,
      type,
      quantity,
      note,
    });

    return {
      transaction: result.transaction,
      product: enrichProduct(result.product),
    };
  }
}
