import express from 'express';
import * as userController from '../controllers/userController';

const router = express.Router();

router.get('/me', userController.getMe);
router.put('/me', userController.updateMe);
router.delete('/me', userController.deleteMe);

router.get('/:userId', userController.getUserById);
router.get('/:userId/listings', userController.getUserListings);

export default router;
