import { Request, Response } from 'express';
import prisma from '../utils/prisma';

const requireAuth = (req: Request): number | null => {
    const userId = req.session?.userId;
    return userId ? userId : null;
};

export const getUnreadCount = async (req: Request, res: Response) => {
    try {
        const currentUserId = requireAuth(req);
        if (!currentUserId) {
            return res.status(401).json({ error: 'Unauthorized' });
        }

        const unreadCount = await prisma.message.count({
            where: { recipientId: currentUserId, isRead: false },
        });

        return res.status(200).json({ unreadCount });
    } catch (error) {
        console.error('Error fetching unread count:', error);
        return res.status(500).json({ error: 'Internal server error' });
    }
};
