import { Request, Response } from 'express';
import prisma from '../utils/prisma';
import { requireAuth } from '../utils/auth';

export const getMe = async (req: Request, res: Response) => {
    try {
        const userId = requireAuth(req);
        if (!userId) {
            return res.status(401).json({ error: 'Unauthorized' });
        }

        const user = await prisma.user.findUnique({
            where: { id: userId },
            select: {
                id: true,
                email: true,
                firstName: true,
                lastName: true,
                university: true,
                graduationYear: true,
                phoneNumber: true,
                profilePictureUrl: true,
                bio: true,
                rating: true,
                totalReviews: true,
                isActive: true,
                lastLogin: true,
                expoPushToken: true,
                createdAt: true,
                updatedAt: true,
            },
        });

        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }

        return res.status(200).json({ user });
    } catch (error) {
        console.error('Error fetching current user:', error);
        return res.status(500).json({ error: 'Internal server error' });
    }
};

export const updateMe = async (req: Request, res: Response) => {
    try {
        const userId = requireAuth(req);
        if (!userId) {
            return res.status(401).json({ error: 'Unauthorized' });
        }

        // Only allow updating a safe subset of fields.
        const {
            firstName,
            lastName,
            university,
            graduationYear,
            phoneNumber,
            profilePictureUrl,
            bio,
            expoPushToken,
        } = req.body ?? {};
        
        console.log(`[DEBUG-TOKEN-BACKEND] updateMe called for User ${userId}. expoPushToken in body: ${expoPushToken}`);

        const updated = await prisma.user.update({
            where: { id: userId },
            data: {
                ...(firstName !== undefined ? { firstName } : {}),
                ...(lastName !== undefined ? { lastName } : {}),
                ...(university !== undefined ? { university } : {}),
                ...(graduationYear !== undefined ? { graduationYear: Number(graduationYear) } : {}),
                ...(phoneNumber !== undefined ? { phoneNumber } : {}),
                ...(profilePictureUrl !== undefined ? { profilePictureUrl } : {}),
                ...(bio !== undefined ? { bio } : {}),
                ...(expoPushToken !== undefined ? { expoPushToken } : {}),
            },
            select: {
                id: true,
                email: true,
                firstName: true,
                lastName: true,
                university: true,
                graduationYear: true,
                phoneNumber: true,
                profilePictureUrl: true,
                bio: true,
                rating: true,
                totalReviews: true,
                isActive: true,
                lastLogin: true,
                expoPushToken: true,
                createdAt: true,
                updatedAt: true,
            },
        });

        return res.status(200).json({ user: updated });
    } catch (error: any) {
        // Prisma throws when record doesn't exist
        if (error?.code === 'P2025') {
            return res.status(404).json({ error: 'User not found' });
        }
        console.error('Error updating current user:', error);
        return res.status(500).json({ error: 'Internal server error' });
    }
};

export const deleteMe = async (req: Request, res: Response) => {
    try {
        const userId = requireAuth(req);
        if (!userId) {
            return res.status(401).json({ error: 'Unauthorized' });
        }

        await prisma.user.delete({ where: { id: userId } });

        // destroy session after deleting user
        req.session.destroy((err) => {
            if (err) {
                console.error('Session destroy error after user deletion:', err);
                // user is already deleted; indicate success anyway
            }
            return res.status(204).send();
        });
    } catch (error: any) {
        if (error?.code === 'P2025') {
            return res.status(404).json({ error: 'User not found' });
        }
        console.error('Error deleting current user:', error);
        return res.status(500).json({ error: 'Internal server error' });
    }
};

export const getUserById = async (req: Request, res: Response) => {
    try {
        const userId = Number(req.params.userId);
        if (!userId || Number.isNaN(userId)) {
            return res.status(400).json({ error: 'Invalid userId' });
        }

        const user = await prisma.user.findUnique({
            where: { id: userId },
            select: {
                id: true,
                firstName: true,
                lastName: true,
                university: true,
                profilePictureUrl: true,
                bio: true,
                rating: true,
                totalReviews: true,
                createdAt: true,
            },
        });

        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }

        // Match docs shape more closely
        return res.status(200).json({
            id: user.id,
            firstName: user.firstName,
            lastName: user.lastName,
            university: user.university,
            profilePicture: user.profilePictureUrl,
            bio: user.bio,
            rating: user.rating,
            totalReviews: user.totalReviews,
            memberSince: user.createdAt,
        });
    } catch (error) {
        console.error('Error fetching user by id:', error);
        return res.status(500).json({ error: 'Internal server error' });
    }
};

export const getUserListings = async (req: Request, res: Response) => {
    try {
        const userId = Number(req.params.userId);
        if (!userId || Number.isNaN(userId)) {
            return res.status(400).json({ error: 'Invalid userId' });
        }

        // Keep semantics consistent with GET /users/:userId
        // If the user doesn't exist, return 404 rather than an empty listings page.
        const userExists = await prisma.user.findUnique({
            where: { id: userId },
            select: { id: true },
        });

        if (!userExists) {
            return res.status(404).json({ error: 'User not found' });
        }

        const page = parseInt(req.query.page as string) || 0;
        const size = parseInt(req.query.size as string) || 20;
        const status = (req.query.status as string | undefined) ?? 'ACTIVE';

        // Validate status matches Prisma enum values
        const normalizedStatus = status.toUpperCase();
        if (!['ACTIVE', 'SOLD', 'INACTIVE'].includes(normalizedStatus)) {
            return res.status(400).json({ error: 'Invalid status' });
        }

        const whereClause: any = {
            userId,
            status: normalizedStatus,
        };

        const totalElements = await prisma.listing.count({ where: whereClause });
        const totalPages = Math.ceil(totalElements / size);

        const listings = await prisma.listing.findMany({
            where: whereClause,
            include: {
                listingImages: {
                    orderBy: { displayOrder: 'asc' },
                    take: 1,
                },
            },
            orderBy: { createdAt: 'desc' },
            skip: page * size,
            take: size,
        });

        const content = listings.map((l) => ({
            id: l.id,
            title: l.title,
            // keep price as-is (schema uses String)
            price: l.price,
            condition: 'GOOD',
            images: l.listingImages.map((img) => img.thumbnailUrl || img.imageUrl),
            status: l.status,
            createdAt: l.createdAt,
        }));

        return res.status(200).json({
            content,
            totalElements,
            totalPages,
            currentPage: page,
        });
    } catch (error) {
        console.error("Error fetching user's listings:", error);
        return res.status(500).json({ error: 'Internal server error' });
    }
};

export const searchUsers = async (req: Request, res: Response) => {
    try {
        const userId = requireAuth(req);
        if (!userId) return res.status(401).json({ error: 'Unauthorized' });

        const query = (req.query.q as string) || '';
        if (!query || query.trim().length === 0) {
            return res.status(200).json({ content: [] });
        }

        const users = await prisma.user.findMany({
            where: {
                OR: [
                    { firstName: { contains: query, mode: 'insensitive' } },
                    { lastName: { contains: query, mode: 'insensitive' } },
                ],
                NOT: { id: userId },
            },
            take: 20,
            select: {
                id: true,
                firstName: true,
                lastName: true,
                profilePictureUrl: true,
            },
        });

        const content = users.map((u) => ({
            id: u.id,
            name: `${u.firstName} ${u.lastName}`.trim(),
            profilePicture: u.profilePictureUrl,
        }));

        return res.status(200).json({ content });
    } catch (error) {
        console.error('Error searching users:', error);
        return res.status(500).json({ error: 'Internal server error' });
    }
};
