import express from 'express';
import * as userController from '../controllers/userController';

const router = express.Router();

router.get('/me', userController.getMe);
router.put('/me', userController.updateMe);
router.delete('/me', userController.deleteMe);

export default router;
