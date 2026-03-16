import { Request, Response } from 'express';
import prisma from '../utils/prisma';

export const getRecentlyViewedListings = async (req: Request, res: Response) => {
    try {
        let userId = req.session.userId;

        // TODO: MOCK USER ID FOR FRONTEND TESTING
        if (!userId) {
            console.log('No session user, falling back to mock user ID 1');
            const mockUser = await prisma.user.findFirst();
            userId = mockUser?.id || 1;
        }

        const recentlyViewed = await prisma.recentViewed.findMany({
            where: { userId },
            orderBy: { clickedOn: 'desc' },
            take: 10,
            include: {
                listing: {
                    include: {
                        listingImages: {
                            orderBy: { displayOrder: 'asc' },
                            take: 1
                        }
                    }
                }
            }
        });

        const formattedListings = recentlyViewed.map(rv => {
            const listing = rv.listing;
            const thumbnail = listing.listingImages[0]?.thumbnailUrl || listing.listingImages[0]?.imageUrl || null;
            return {
                id: listing.id,
                title: listing.title,
                price: listing.price,
                thumbnailUrl: thumbnail,
                viewedAt: rv.clickedOn
            };
        });

        res.status(200).json({ listings: formattedListings });
    } catch (error) {
        console.error('Error fetching recently viewed listings:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

export const getAllListings = async (req: Request, res: Response) => {
    try {
        const page = parseInt(req.query.page as string) || 0;
        const size = parseInt(req.query.size as string) || 20;
        const search = req.query.search as string;
        const categoryIds = req.query.categoryIds ? (req.query.categoryIds as string).split(',').map(Number) : undefined;
        // Other filters from requirements
        const minPrice = req.query.minPrice ? parseFloat(req.query.minPrice as string) : undefined;
        const maxPrice = req.query.maxPrice ? parseFloat(req.query.maxPrice as string) : undefined;
        // const condition = req.query.condition as string; // Assuming 'condition' gets added later if needed
        const listingType = req.query.listingType as any; // ITEM or SERVICE

        const whereClause: any = {
            status: 'ACTIVE'
        };

        if (search) {
            whereClause.OR = [
                { title: { contains: search, mode: 'insensitive' } },
                { description: { contains: search, mode: 'insensitive' } }
            ];
        }

        if (categoryIds && categoryIds.length > 0) {
            whereClause.listingCategories = {
                some: {
                    categoryId: { in: categoryIds }
                }
            };
        }

        if (listingType) {
            whereClause.type = listingType;
        }

        // Add additional price filter if needed later. Schema's price is a String, we'd need to convert to map to numerical logic.
        // Prisma String type does not support > or < for min or max price numerically, usually price should be Decimal or Float.

        const totalElements = await prisma.listing.count({ where: whereClause });
        const totalPages = Math.ceil(totalElements / size);

        const listings = await prisma.listing.findMany({
            where: whereClause,
            include: {
                user: {
                    select: { id: true, firstName: true, lastName: true, profilePictureUrl: true }
                },
                listingCategories: {
                    include: { category: true }
                },
                listingImages: {
                    orderBy: { displayOrder: 'asc' },
                    take: 1
                }
            },
            orderBy: { createdAt: 'desc' },
            skip: page * size,
            take: size
        });

        const formattedListings = listings.map(l => ({
            id: l.id,
            userId: l.userId,
            userName: `${l.user.firstName} ${l.user.lastName}`,
            userProfilePicture: l.user.profilePictureUrl,
            title: l.title,
            description: l.description,
            price: l.price,
            condition: "GOOD", // Placeholder as it's missing from schema
            categories: l.listingCategories.map(lc => ({ id: lc.category.id, name: lc.category.name })),
            images: l.listingImages.map(img => ({ thumbnailUrl: img.thumbnailUrl || img.imageUrl })),
            location: "TBD", // Placeholder
            isTradeable: l.isTradable,
            viewsCount: l.viewsCount,
            isFavorited: false, // Could be resolved per user if session is checked
            createdAt: l.createdAt
        }));

        res.status(200).json({
            content: formattedListings,
            totalElements,
            totalPages,
            currentPage: page
        });
    } catch (error) {
        console.error('Error fetching all listings:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

export const getListingDetails = async (req: Request, res: Response) => {
    try {
        const listingId = parseInt(req.params.listingId as string);
        if (isNaN(listingId)) {
            return res.status(400).json({ error: 'Invalid listingId' });
        }

        const listing = await prisma.listing.findUnique({
            where: { id: listingId },
            include: {
                user: {
                    select: { id: true, firstName: true, lastName: true, profilePictureUrl: true, rating: true }
                },
                listingCategories: {
                    include: { category: true }
                },
                listingImages: {
                    orderBy: { displayOrder: 'asc' }
                }
            }
        });

        if (!listing) {
            return res.status(404).json({ error: 'Listing not found' });
        }

        // Increment views count 
        await prisma.listing.update({
            where: { id: listingId },
            data: { viewsCount: { increment: 1 } }
        });

        const formattedListing = {
            id: listing.id,
            userId: listing.userId,
            userName: `${listing.user.firstName} ${listing.user.lastName}`,
            userProfilePicture: listing.user.profilePictureUrl,
            userRating: listing.user.rating,
            title: listing.title,
            description: listing.description,
            price: listing.price,
            condition: "GOOD",
            categories: listing.listingCategories.map(lc => ({ id: lc.category.id, name: lc.category.name })),
            listingType: listing.type,
            images: listing.listingImages.map(img => ({ id: img.id, imageUrl: img.imageUrl, displayOrder: img.displayOrder })),
            location: "TBD",
            latitude: null,
            longitude: null,
            distance: null,
            isTradeable: listing.isTradable,
            status: listing.status,
            viewsCount: listing.viewsCount + 1, // Reflect latest state
            isFavorited: false,
            createdAt: listing.createdAt,
            updatedAt: listing.updatedAt
        };

        res.status(200).json(formattedListing);
    } catch (error) {
        console.error('Error fetching listing details:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

export const createListing = async (req: Request, res: Response) => {
    try {
        const userId = req.session.userId || 1; // FALLBACK TO MOCK ID 1 FOR TESTING
        
        const {
            title,
            description,
            price,
            categoryIds,
            listingType,
            isTradeable
        } = req.body;

        if (!title || !description || !price || !listingType) {
            return res.status(400).json({ error: 'Missing required fields' });
        }

        // Validate types
        const type = listingType === 'SERVICE' ? 'SERVICE' : 'ITEM';

        const newListing = await prisma.listing.create({
            data: {
                userId,
                title,
                description,
                price: price.toString(),
                type,
                isTradable: Boolean(isTradeable),
                status: 'ACTIVE',
                listingCategories: {
                    create: (categoryIds || []).map((cId: number, index: number) => ({
                        categoryId: cId,
                        displayOrder: index
                    }))
                }
            },
            include: {
                listingCategories: {
                    include: { category: true }
                }
            }
        });

        const responseObj = {
            id: newListing.id,
            userId: newListing.userId,
            title: newListing.title,
            description: newListing.description,
            price: newListing.price,
            categories: newListing.listingCategories.map(lc => ({ id: lc.category.id, name: lc.category.name })),
            condition: "GOOD", // Missing from schema
            status: newListing.status,
            createdAt: newListing.createdAt
        };

        res.status(201).json(responseObj);
    } catch (error) {
        console.error('Error creating listing:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

export const uploadListingImages = async (req: Request, res: Response) => {
    try {
        const listingId = parseInt(req.params.listingId as string);
        if (isNaN(listingId)) {
            return res.status(400).json({ error: 'Invalid listing ID' });
        }

        const files = req.files as Express.Multer.File[];
        if (!files || files.length === 0) {
            return res.status(400).json({ error: 'No files uploaded' });
        }

        const serverUrl = process.env.API_URL || 'http://localhost:8080';

        // Check current images count to calculate display order
        const currentCount = await prisma.listingImage.count({
            where: { listingId }
        });

        if (currentCount + files.length > 10) {
           return res.status(400).json({ error: 'Maximum 10 images allowed' });
        }

        const imagesToCreate = files.map((file, index) => {
            const imageUrl = `${serverUrl}/uploads/listings/${file.filename}`;
            return {
                listingId,
                imageUrl,
                thumbnailUrl: imageUrl, // for simplicity we use the same image as thumbnail
                displayOrder: currentCount + index,
            };
        });

        await prisma.listingImage.createMany({
            data: imagesToCreate
        });

        const createdImages = await prisma.listingImage.findMany({
            where: { listingId },
            orderBy: { displayOrder: 'asc' }
        });

        const formattedImages = createdImages.map(img => ({
            id: img.id,
            imageUrl: img.imageUrl,
            thumbnailUrl: img.thumbnailUrl,
            displayOrder: img.displayOrder
        }));

        res.status(200).json({ images: formattedImages });
    } catch (error) {
        console.error('Error uploading listing images:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

