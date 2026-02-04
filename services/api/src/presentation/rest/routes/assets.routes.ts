import { Router } from 'express';
import { AssetController } from '../controllers/asset.controller';

const router = Router();
const controller = new AssetController();

router.get('/', controller.getAll.bind(controller));
router.get('/:id', controller.getById.bind(controller));
router.post('/', controller.create.bind(controller));
router.patch('/:id', controller.update.bind(controller));
router.delete('/:id', controller.delete.bind(controller));
router.post('/:id/update-price', controller.updatePrice.bind(controller));

export { router as assetRoutes };
