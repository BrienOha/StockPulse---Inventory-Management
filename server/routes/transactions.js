import { Router } from 'express';

export function createTransactionsRouter(inventoryService) {
  const router = Router();

  router.get('/', async (req, res, next) => {
    try {
      const { productId, type, limit } = req.query;
      const transactions = await inventoryService.listTransactions({
        productId,
        type,
        limit,
      });
      res.json({ transactions });
    } catch (error) {
      next(error);
    }
  });

  router.post('/', async (req, res, next) => {
    try {
      const result = await inventoryService.recordTransaction(req.body);
      res.status(201).json(result);
    } catch (error) {
      next(error);
    }
  });

  return router;
}
