import { Request, Response } from 'express';
import prisma from '../utils/prisma';

export const getAllCategories = async (req: Request, res: Response) => {
    try {
        const categories = await prisma.category.findMany({
            include: {
                _count: {
                    select: { listingCategories: true }
                }
            }
        });

        const formattedCategories = categories.map(cat => ({
            id: cat.id,
            name: cat.name,
            description: cat.description,
            listingCount: cat._count.listingCategories
        }));

        res.status(200).json({ categories: formattedCategories });
    } catch (error) {
        console.error('Error fetching categories:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};
