import { Router } from 'express';
import { CurrencyController } from '../controllers/currency.controller';

const router = Router();
const currencyController = new CurrencyController();

router.get('/types', (req, res) => currencyController.getCurrencyTypes(req, res));
router.get('/details', (req, res) => currencyController.getCurrencyDetails(req, res));

export default router;
