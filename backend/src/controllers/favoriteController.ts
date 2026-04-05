import { Request, Response } from 'express';
import prisma from '../utils/prisma';

const assertAuthenticated = (req: Request): number | null => {
    const userId = req.session?.userId;
    if (!userId) return null;
    return userId;
};

const resolveUserId = (req: Request, res: Response): number | null => {
    const sessionUserId = assertAuthenticated(req);
    if (!sessionUserId) {
        res.status(401).json({ error: 'Unauthorized' });
        return null;
    }

    const paramUserIdRaw = (req.params as any)?.userId;
    if (paramUserIdRaw === undefined) return sessionUserId;

    const paramUserId = Number(paramUserIdRaw);
    if (!paramUserId || Number.isNaN(paramUserId)) {
        res.status(400).json({ error: 'Invalid userId' });
        return null;
    }

    if (paramUserId !== sessionUserId) {
        res.status(403).json({ error: 'Forbidden' });
        return null;
    }

    return sessionUserId;
};

export const addFavorite = async (req: Request, res: Response) => {
    try {
        const userId = resolveUserId(req, res);
        if (!userId) return;

        const listingId = Number(req.body.listingId);
        if (!listingId || Number.isNaN(listingId)) {
            return res.status(400).json({ error: 'Invalid listingId' });
        }

        const favorite = await prisma.favorite.create({
            data: {
                userId,
                listingId,
            },
        });

        return res.status(201).json(favorite);
    } catch (error: any) {
        // P2002 is Prisma's unique constraint violation error code
        if (error.code === 'P2002') {
            return res.status(409).json({ error: 'Listing already in favorites' });
        }
        console.error('Error adding favorite:', error);
        return res.status(500).json({ error: 'Internal server error' });
    }
};

export const getFavorites = async (req: Request, res: Response) => {
    try {
        const userId = resolveUserId(req, res);
        if (!userId) return;

        const page = parseInt(req.query.page as string) || 0;
        const size = parseInt(req.query.size as string) || 20;

        const totalElements = await prisma.favorite.count({ where: { userId } });
        const totalPages = Math.ceil(totalElements / size);

        const favorites = await prisma.favorite.findMany({
            where: { userId },
            skip: page * size,
            take: size,
            orderBy: { createdAt: 'desc' },
            include: {
                listing: {
                    include: {
                        listingImages: {
                            orderBy: { displayOrder: 'asc' },
                            take: 1,
                        }
                    }
                }
            }
        });

        const content = favorites.map(f => ({
            id: f.id,
            listing: {
                id: f.listing.id,
                title: f.listing.title,
                price: f.listing.price,
                thumbnailUrl: f.listing.listingImages[0]?.thumbnailUrl || f.listing.listingImages[0]?.imageUrl || null,
                status: f.listing.status,
            },
            createdAt: f.createdAt,
        }));

        return res.status(200).json({
            content,
            totalElements,
            totalPages,
        });

    } catch (error) {
        console.error('Error fetching favorites:', error);
        return res.status(500).json({ error: 'Internal server error' });
    }
};

export const removeFavorite = async (req: Request, res: Response) => {
    try {
        const userId = resolveUserId(req, res);
        if (!userId) return;

        const listingId = Number(req.params.listingId);
        if (!listingId || Number.isNaN(listingId)) {
            return res.status(400).json({ error: 'Invalid listingId' });
        }

        await prisma.favorite.delete({
            where: {
                userId_listingId: {
                    userId,
                    listingId,
                }
            }
        });

        return res.status(204).send();
    } catch (error: any) {
        if (error.code === 'P2025') {
            return res.status(204).send(); // Record didn't exist, practically success
        }
        console.error('Error removing favorite:', error);
        return res.status(500).json({ error: 'Internal server error' });
    }
};
