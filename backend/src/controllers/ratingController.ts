import { Request, Response } from 'express';
import prisma from '../utils/prisma';

const assertAuthenticated = (req: Request): number | null => {
    const userId = req.session?.userId;
    if (!userId) return null;
    return userId;
};

export const createRating = async (req: Request, res: Response) => {
    try {
        const raterId = assertAuthenticated(req);
        if (!raterId) {
            return res.status(401).json({ error: 'Unauthorized' });
        }

        const { rateeId, listingId, rating } = req.body;

        if (!rateeId || !listingId || rating === undefined) {
            return res.status(400).json({ error: 'Missing required fields' });
        }

        const ratingNum = parseInt(String(rating));
        if (isNaN(ratingNum) || ratingNum < 1 || ratingNum > 5) {
            return res.status(400).json({ error: 'Rating must be an integer between 1 and 5' });
        }

        if (raterId === rateeId) {
            return res.status(400).json({ error: 'You cannot rate yourself' });
        }

        const existing = await prisma.rating.findUnique({
            where: {
                raterId_rateeId_listingId: {
                    raterId,
                    rateeId,
                    listingId
                }
            }
        });

        if (existing) {
            return res.status(409).json({ error: 'You have already rated this transaction' });
        }

        const createdRating = await prisma.$transaction(async (tx: any) => {
            const newRating = await tx.rating.create({
                data: {
                    raterId,
                    rateeId,
                    listingId,
                    rating: ratingNum
                }
            });

            const aggregations = await tx.rating.aggregate({
                where: { rateeId },
                _avg: { rating: true },
                _count: { rating: true }
            });

            const newAvg = aggregations._avg.rating || 0;
            const cnt = aggregations._count.rating || 0;

            await tx.user.update({
                where: { id: rateeId },
                data: {
                    rating: newAvg,
                    totalRatings: cnt
                }
            });

            return newRating;
        });

        return res.status(201).json(createdRating);
    } catch (error) {
        console.error('Error creating rating:', error);
        return res.status(500).json({ error: 'Internal server error' });
    }
};
