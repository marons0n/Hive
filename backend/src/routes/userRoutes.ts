import express from 'express';
import * as userController from '../controllers/userController';
import * as favoriteController from '../controllers/favoriteController';

const router = express.Router();

router.get('/me', userController.getMe);
router.put('/me', userController.updateMe);
router.patch('/me', userController.updateMe);
router.delete('/me', userController.deleteMe);

// Favorites (alias routes under /users/:userId)
router.post('/:userId/favorites', favoriteController.addFavorite);
router.get('/:userId/favorites', favoriteController.getFavorites);
router.delete('/:userId/favorites/:listingId', favoriteController.removeFavorite);
// Search
router.get('/search', userController.searchUsers);

router.get('/:userId', userController.getUserById);
router.get('/:userId/listings', userController.getUserListings);

export default router;
