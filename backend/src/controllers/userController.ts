import { Request, Response } from 'express';
import prisma from '../utils/prisma';

const assertAuthenticated = (req: Request): number | null => {
    // session typing is declared in src/types/express-session.d.ts
    const userId = req.session?.userId;
    if (!userId) return null;
    return userId;
};

export const getMe = async (req: Request, res: Response) => {
    try {
        const userId = assertAuthenticated(req);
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
        const userId = assertAuthenticated(req);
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
        } = req.body ?? {};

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
        const userId = assertAuthenticated(req);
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
