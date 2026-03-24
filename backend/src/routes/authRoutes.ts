import express from 'express';
import * as authController from '../controllers/authController';

const router = express.Router();

router.post('/register', authController.register);
router.post('/verify-email', authController.verifyEmail);
router.post('/check-email', authController.checkEmail);
router.post('/login', authController.login);
router.post('/logout', authController.logout);

export default router;
