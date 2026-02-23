import express from 'express';
import * as listingController from '../controllers/listingController';

const router = express.Router();

router.get('/', listingController.getAllListings);
router.get('/recently-viewed', listingController.getRecentlyViewedListings);
router.get('/:listingId', listingController.getListingDetails);

export default router;
