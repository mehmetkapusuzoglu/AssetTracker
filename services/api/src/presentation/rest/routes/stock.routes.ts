import { Router } from 'express';
import { StockController } from '../controllers/stock.controller';

const router = Router();
const controller = new StockController();

router.get('/search', controller.searchSymbols.bind(controller));
router.get('/details', controller.getStockDetails.bind(controller));

export { router as stockRoutes };
