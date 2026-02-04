import { Router } from 'express';
import { PriceController } from '../controllers/price.controller';

const router = Router();
const controller = new PriceController();

router.get('/current', controller.getCurrentPrice.bind(controller));
router.post('/bulk', controller.updatePrices.bind(controller));

export { router as priceRoutes };
