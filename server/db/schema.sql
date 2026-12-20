-- IT 120 Inventory Management System
-- PostgreSQL Schema & Idempotent Seed Data

CREATE TABLE IF NOT EXISTS products (
  id SERIAL PRIMARY KEY,
  sku VARCHAR(64) NOT NULL UNIQUE,
  name VARCHAR(255) NOT NULL,
  category VARCHAR(100) NOT NULL,
  quantity INTEGER NOT NULL DEFAULT 0 CHECK (quantity >= 0),
  min_stock INTEGER NOT NULL DEFAULT 5 CHECK (min_stock >= 0),
  unit_price NUMERIC(12, 2) NOT NULL DEFAULT 0.00 CHECK (unit_price >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS stock_transactions (
  id SERIAL PRIMARY KEY,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  type VARCHAR(10) NOT NULL CHECK (type IN ('IN', 'OUT')),
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  note TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_products_category ON products (category);
CREATE INDEX IF NOT EXISTS idx_products_quantity ON products (quantity);
CREATE INDEX IF NOT EXISTS idx_stock_transactions_product_id ON stock_transactions (product_id);
CREATE INDEX IF NOT EXISTS idx_stock_transactions_created_at ON stock_transactions (created_at DESC);

-- Idempotent initial seed data for demonstration
INSERT INTO products (sku, name, category, quantity, min_stock, unit_price)
VALUES
  ('ELC-1001', 'USB-C Docking Station', 'Electronics', 18, 5, 2450.00),
  ('ELC-1002', 'Wireless Optical Mouse', 'Electronics', 4, 8, 650.00),
  ('ELC-1003', '24-Inch IPS Monitor', 'Electronics', 0, 3, 7890.00),
  ('OFC-2001', 'A4 Bond Paper (Ream)', 'Office Supplies', 42, 15, 245.00),
  ('OFC-2002', 'Whiteboard Marker Set', 'Office Supplies', 6, 10, 180.00),
  ('NET-3001', 'Cat6 Ethernet Patch Cable 5m', 'Networking', 25, 10, 195.00)
ON CONFLICT (sku) DO NOTHING;

INSERT INTO stock_transactions (product_id, type, quantity, note)
SELECT p.id, 'IN', p.quantity, 'Initial inventory balance'
FROM products p
WHERE p.quantity > 0
  AND NOT EXISTS (SELECT 1 FROM stock_transactions LIMIT 1);
