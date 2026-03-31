import express from 'express';
import * as favoriteController from '../controllers/favoriteController';

const router = express.Router();

router.post('/', favoriteController.addFavorite);
router.get('/', favoriteController.getFavorites);
router.delete('/:listingId', favoriteController.removeFavorite);

export default router;
