import { Router } from 'express';
import { GoldController } from '../controllers/gold.controller';

const router = Router();
const goldController = new GoldController();

router.get('/types', (req, res) => goldController.getGoldTypes(req, res));
router.get('/details', (req, res) => goldController.getGoldDetails(req, res));

export default router;
