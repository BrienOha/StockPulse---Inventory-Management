import { Router } from 'express';

export function createProductsRouter(inventoryService) {
  const router = Router();

  router.get('/', async (req, res, next) => {
    try {
      const { search, category, lowStock } = req.query;
      const result = await inventoryService.listProducts({
        search,
        category,
        lowStockOnly: lowStock === 'true' || lowStock === '1',
      });
      res.json(result);
    } catch (error) {
      next(error);
    }
  });

  router.get('/:id', async (req, res, next) => {
    try {
      const product = await inventoryService.getProductById(req.params.id);
      res.json({ product });
    } catch (error) {
      next(error);
    }
  });

  router.post('/', async (req, res, next) => {
    try {
      const product = await inventoryService.createProduct(req.body);
      res.status(201).json({ product });
    } catch (error) {
      next(error);
    }
  });

  router.put('/:id', async (req, res, next) => {
    try {
      const product = await inventoryService.updateProduct(req.params.id, req.body);
      res.json({ product });
    } catch (error) {
      next(error);
    }
  });

  router.delete('/:id', async (req, res, next) => {
    try {
      const product = await inventoryService.deleteProduct(req.params.id);
      res.json({ deleted: product });
    } catch (error) {
      next(error);
    }
  });

  return router;
}
