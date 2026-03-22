import { Request, Response } from 'express';
import prisma from '../utils/prisma';

const requireAuth = (req: Request): number | null => {
    const userId = req.session?.userId;
    return userId ? userId : null;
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

        const created = await prisma.message.create({
            data: {
                senderId,
                recipientId,
                listingId: listingId === null ? undefined : listingId,
                content,
            },
        });

        return res.status(201).json({
            id: created.id,
            senderId: created.senderId,
            recipientId: created.recipientId,
            listingId: created.listingId,
            content: created.content,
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
                senderId: m.senderId,
                recipientId: m.recipientId,
                listingId: m.listingId,
                content: m.content,
                createdAt: m.createdAt,
            })),
        });
    } catch (error) {
        console.error('Error fetching messages:', error);
        return res.status(500).json({ error: 'Internal server error' });
    }
};
