import express from 'express';
import * as listingController from '../controllers/listingController';
import { upload } from '../middleware/uploadMiddleware';

const router = express.Router();

router.post('/', listingController.createListing);
router.get('/', listingController.getAllListings);

router.put('/:listingId', listingController.updateListing);
router.delete('/:listingId', listingController.deleteListing);

router.get('/recently-viewed', listingController.getRecentlyViewedListings);
router.get('/:listingId', listingController.getListingDetails);
router.put('/:listingId', listingController.updateListing);
router.delete('/:listingId', listingController.deleteListing);

router.post('/:listingId/images', upload.array('files', 10), listingController.uploadListingImages);

export default router;
