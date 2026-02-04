import { Router } from 'express';
import { ExchangeRateController } from '../controllers/exchange-rate.controller';

const router = Router();
const controller = new ExchangeRateController();

router.get('/all', controller.getAllRates.bind(controller));
router.get('/', controller.getRate.bind(controller));

export { router as exchangeRateRoutes };
