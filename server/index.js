import 'dotenv/config';
import { pool, checkDatabaseConnection } from './db/pool.js';
import { ProductRepository } from './repositories/ProductRepository.js';
import { TransactionRepository } from './repositories/TransactionRepository.js';
import { InventoryService } from './services/InventoryService.js';
import { createApp } from './app.js';

const productRepository = new ProductRepository(pool);
const transactionRepository = new TransactionRepository(pool);
const inventoryService = new InventoryService({
  productRepository,
  transactionRepository,
});

const app = createApp({
  inventoryService,
  checkDb: () => checkDatabaseConnection(pool),
});

const PORT = Number(process.env.APP_PORT || process.env.PORT || 3000);

const server = app.listen(PORT, '0.0.0.0', () => {
  console.log(`Inventory Management API listening on port ${PORT}`);
});

async function shutdown(signal) {
  console.log(`Received ${signal}, shutting down gracefully...`);
  server.close(async () => {
    await pool.end();
    process.exit(0);
  });
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
