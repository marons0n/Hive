import { Request, Response } from 'express';
import prisma from '../utils/prisma';

const requireAuth = (req: Request): number | null => {
    const userId = req.session?.userId;
    return userId ? userId : null;
};

const sortedPair = (a: number, b: number) => {
    return a < b ? { userAId: a, userBId: b } : { userAId: b, userBId: a };
};

const getOrCreateConversationId = async (userId1: number, userId2: number): Promise<number> => {
    const { userAId, userBId } = sortedPair(userId1, userId2);
    const conversation = await prisma.conversation.upsert({
        where: { userAId_userBId: { userAId, userBId } },
        update: { updatedAt: new Date() },
        create: { userAId, userBId },
        select: { id: true },
    });
    return conversation.id;
};

export const sendMessage = async (req: Request, res: Response) => {
    try {
        const senderId = requireAuth(req);
        if (!senderId) {
            return res.status(401).json({ error: 'Unauthorized' });
        }

        const body = req.body ?? {};
        const recipientId = Number(body.recipientId);
        const listingId = body.listingId === undefined || body.listingId === null ? null : Number(body.listingId);
        const content = typeof body.content === 'string' ? body.content.trim() : '';

        if (!Number.isInteger(recipientId) || recipientId <= 0) {
            return res.status(400).json({ error: 'Invalid recipientId' });
        }

        if (recipientId === senderId) {
            return res.status(400).json({ error: 'recipientId must be different from sender' });
        }

        if (!content) {
            return res.status(400).json({ error: 'Message content is required' });
        }

        const recipient = await prisma.user.findUnique({ where: { id: recipientId }, select: { id: true } });
        if (!recipient) {
            return res.status(404).json({ error: 'Recipient not found' });
        }

        if (listingId !== null) {
            if (!Number.isInteger(listingId) || listingId <= 0) {
                return res.status(400).json({ error: 'Invalid listingId' });
            }
            const listing = await prisma.listing.findUnique({ where: { id: listingId }, select: { id: true } });
            if (!listing) {
                return res.status(404).json({ error: 'Listing not found' });
            }
        }

        const conversationId = await getOrCreateConversationId(senderId, recipientId);

        const created = await prisma.message.create({
            data: {
                conversationId,
                senderId,
                recipientId,
                listingId: listingId === null ? undefined : listingId,
                content,
                isRead: false,
            },
        });

        return res.status(201).json({
            id: created.id,
            conversationId: created.conversationId,
            senderId: created.senderId,
            recipientId: created.recipientId,
            listingId: created.listingId,
            content: created.content,
            isRead: created.isRead,
            createdAt: created.createdAt,
        });
    } catch (error) {
        console.error('Error sending message:', error);
        return res.status(500).json({ error: 'Internal server error' });
    }
};

export const getThreadWithUser = async (req: Request, res: Response) => {
    try {
        const currentUserId = requireAuth(req);
        if (!currentUserId) {
            return res.status(401).json({ error: 'Unauthorized' });
        }

        const otherUserId = Number(req.params.userId);
        if (!Number.isInteger(otherUserId) || otherUserId <= 0) {
            return res.status(400).json({ error: 'Invalid userId' });
        }

        const messages = await prisma.message.findMany({
            where: {
                OR: [
                    { senderId: currentUserId, recipientId: otherUserId },
                    { senderId: otherUserId, recipientId: currentUserId },
                ],
            },
            orderBy: { createdAt: 'asc' },
        });

        return res.status(200).json({
            messages: messages.map((m) => ({
                id: m.id,
                conversationId: m.conversationId,
                senderId: m.senderId,
                recipientId: m.recipientId,
                listingId: m.listingId,
                content: m.content,
                isRead: m.isRead,
                createdAt: m.createdAt,
            })),
        });
    } catch (error) {
        console.error('Error fetching messages:', error);
        return res.status(500).json({ error: 'Internal server error' });
    }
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
