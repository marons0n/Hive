import express from 'express';
import * as messageController from '../controllers/messageController';

const router = express.Router();

// Unread messages count for the current user
router.get('/unread-count', messageController.getUnreadCount);

export default router;
