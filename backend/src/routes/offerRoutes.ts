import express from 'express';
import * as offerController from '../controllers/offerController';

const router = express.Router();

router.post('/', offerController.createOffer);
router.get('/:offerId', offerController.getOffer);
router.patch('/:offerId', offerController.respondToOffer);
router.post('/:offerId/complete', offerController.completeOffer);

export default router;
