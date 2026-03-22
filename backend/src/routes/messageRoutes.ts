import express from 'express';
import * as messageController from '../controllers/messageController';

const router = express.Router();

// Send a message to another user
router.post('/', messageController.sendMessage);

// Unread messages count for the current user
router.get('/unread-count', messageController.getUnreadCount);

// Fetch a thread between the current user and another user
router.get('/with/:userId', messageController.getThreadWithUser);

export default router;
