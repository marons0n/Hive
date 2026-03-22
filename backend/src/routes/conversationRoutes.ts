import express from 'express';
import * as conversationController from '../controllers/conversationController';

const router = express.Router();

router.post('/', conversationController.createOrGetConversation);
router.get('/', conversationController.listConversations);
router.get('/:conversationId/messages', conversationController.getConversationMessages);
router.post('/:conversationId/messages', conversationController.sendConversationMessage);
router.patch('/:conversationId/mark-read', conversationController.markConversationRead);

export default router;
