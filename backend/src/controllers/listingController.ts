import { Request, Response } from 'express';
import { ListingStatus, ListingType } from '@prisma/client';
import prisma from '../utils/prisma';
import { requireAuth } from '../utils/auth';
import { parseBoolean, parseCategoryIds } from '../utils/parseUtils';


export const createListing = async (req: Request, res: Response) => {
    try {
        const userId = requireAuth(req);
        if (!userId) {
            return res.status(401).json({ error: 'Unauthorized' });
        }

        const body = req.body ?? {};
        const title = typeof body.title === 'string' ? body.title.trim() : '';
        const description = typeof body.description === 'string' ? body.description.trim() : '';

        const rawPrice = body.price;
        const price =
            typeof rawPrice === 'number'
                ? String(rawPrice)
                : typeof rawPrice === 'string'
                    ? rawPrice.trim()
                    : '';

        const rawListingType = body.listingType ?? body.type;
        const listingType = String(rawListingType ?? '').trim().toUpperCase();

        const rawIsTradeable = body.isTradeable ?? body.isTradable;
        const parsedIsTradable = rawIsTradeable === undefined ? false : parseBoolean(rawIsTradeable);

        const categoryIdsRaw = body.categoryIds;
        const categoryIdsParsed = parseCategoryIds(categoryIdsRaw);

        const tradeCategoryIdsRaw = body.tradeCategoryIds;
        const tradeCategoryIdsParsed = parseCategoryIds(tradeCategoryIdsRaw);

        if (!title || !description || !price || !listingType) {
            return res.status(400).json({ error: 'Missing required fields' });
        }

        if (!['ITEM', 'SERVICE'].includes(listingType)) {
            return res.status(400).json({ error: 'Invalid listingType' });
        }

        if (parsedIsTradable === null) {
            return res.status(400).json({ error: 'Invalid isTradeable' });
        }

        const categoryIdsPassed = categoryIdsParsed || [];
        const uniqueCategoryIds = Array.from(new Set(categoryIdsPassed));
        if (uniqueCategoryIds.length !== categoryIdsPassed.length) {
            return res.status(400).json({ error: 'Duplicate categoryIds are not allowed' });
        }

        const tradeCategoryIdsPassed = (parsedIsTradable && tradeCategoryIdsParsed) ? tradeCategoryIdsParsed : [];
        const uniqueTradeCategoryIds = Array.from(new Set(tradeCategoryIdsPassed));

        if (uniqueCategoryIds.length > 3) {
            return res.status(400).json({ error: 'categoryIds can have at most 3 category IDs' });
        }

        if (uniqueCategoryIds.length > 0) {
            const categories = await prisma.category.findMany({
                where: { id: { in: uniqueCategoryIds } },
                select: { id: true, name: true },
            });

            if (categories.length !== uniqueCategoryIds.length) {
                const found = new Set(categories.map((c) => c.id));
                const missing = uniqueCategoryIds.filter((id) => !found.has(id));
                return res.status(400).json({ error: `Unknown categoryIds: ${missing.join(',')}` });
            }
        }

        const created = await prisma.listing.create({
            data: {
                userId,
                title,
                description,
                price,
                type: listingType as ListingType,
                isTradable: parsedIsTradable,
                status: ListingStatus.ACTIVE,
                listingCategories: {
                    create: uniqueCategoryIds.map((categoryId, idx) => ({
                        categoryId,
                        displayOrder: idx,
                    })),
                },
                ...(parsedIsTradable && uniqueTradeCategoryIds.length > 0 ? {
                    listingTradeCategories: {
                        create: uniqueTradeCategoryIds.map((categoryId) => ({
                            categoryId,
                        })),
                    }
                } : {}),
            },
            include: {
                listingCategories: {
                    include: {
                        category: {
                            select: { id: true, name: true },
                        },
                    },
                    orderBy: { displayOrder: 'asc' },
                },
            },
        });

        return res.status(201).json({
            id: created.id,
            userId: created.userId,
            title: created.title,
            description: created.description,
            price: created.price,
            categories: created.listingCategories.map((lc) => ({
                id: lc.category.id,
                name: lc.category.name,
            })),
            condition: typeof body.condition === 'string' ? body.condition : 'GOOD',
            status: created.status,
            createdAt: created.createdAt,
        });
    } catch (error) {
        console.error('Error creating listing:', error);
        return res.status(500).json({ error: 'Internal server error' });
    }
};

export const getRecentlyViewedListings = async (req: Request, res: Response) => {
    try {
        let userId = req.session.userId;

        // TODO: MOCK USER ID FOR FRONTEND TESTING
        if (!userId) {
            console.log('No session user, falling back to mock user ID 1');
            const mockUser = await prisma.user.findFirst();
            userId = mockUser?.id || 1;
        }

        const page = parseInt(req.query.page as string) || 0;
        const size = parseInt(req.query.size as string) || 10;

        const totalElements = await prisma.recentViewed.count({ where: { userId } });
        const totalPages = Math.ceil(totalElements / size);

        const recentlyViewed = await prisma.recentViewed.findMany({
            where: { userId },
            orderBy: { clickedOn: 'desc' },
            skip: page * size,
            take: size,
            include: {
                listing: {
                    include: {
                        listingImages: {
                            orderBy: { displayOrder: 'asc' }
                        }
                    }
                }
            }
        });

        const formattedListings = recentlyViewed.map(rv => {
            const listing = rv.listing;
            return {
                id: listing.id,
                title: listing.title,
                price: listing.price,
                thumbnailUrl: listing.listingImages[0]?.thumbnailUrl || listing.listingImages[0]?.imageUrl || null,
                images: listing.listingImages.map(img => ({
                    id: img.id,
                    imageUrl: img.imageUrl,
                    thumbnailUrl: img.thumbnailUrl
                })),
                viewedAt: rv.clickedOn
            };
        });

        res.status(200).json({
            content: formattedListings,
            totalElements,
            totalPages,
            currentPage: page
        });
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

        const queryUserId = req.query.userId ? parseInt(req.query.userId as string) : undefined;
        const currentUserId = req.session?.userId;

        const statusParam = typeof req.query.status === 'string' ? req.query.status.trim().toUpperCase() : '';
        const hasStatusFilter = Boolean(statusParam);

        const whereClause: any = {
        };

        // Default behavior:
        // - General feed/search returns only ACTIVE listings.
        // - If userId query matches the current session user, return all statuses unless explicitly filtered.
        if (hasStatusFilter) {
            if (!['ACTIVE', 'SOLD', 'INACTIVE'].includes(statusParam)) {
                return res.status(400).json({ error: 'Invalid status' });
            }
            whereClause.status = statusParam;
        } else {
            const isOwnerQuery = Boolean(queryUserId && currentUserId && queryUserId === currentUserId);
            if (!isOwnerQuery) {
                whereClause.status = 'ACTIVE';
            }
        }

        if (queryUserId && !isNaN(queryUserId)) {
            whereClause.userId = queryUserId;
        } else if (currentUserId) {
            // Do not show a user's own listings on the general feed/search pages
            whereClause.userId = { not: currentUserId };
        }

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
                    orderBy: { displayOrder: 'asc' }
                }
            },
            orderBy: { createdAt: 'desc' },
            skip: page * size,
            take: size
        });

        let favoritedListingIds = new Set<number>();
        if (currentUserId && listings.length > 0) {
            const userFavorites = await prisma.favorite.findMany({
                where: {
                    userId: currentUserId,
                    listingId: { in: listings.map(l => l.id) }
                },
                select: { listingId: true }
            });
            favoritedListingIds = new Set(userFavorites.map(f => f.listingId));
        }

        const formattedListings = listings.map(l => ({
            id: l.id,
            userId: l.userId,
            userName: `${l.user.firstName} ${l.user.lastName}`,
            userProfilePicture: l.user.profilePictureUrl,
            title: l.title,
            description: l.description,
            price: l.price,
            status: l.status,
            condition: "GOOD", // Placeholder as it's missing from schema
            categories: l.listingCategories.map(lc => ({ id: lc.category.id, name: lc.category.name })),
            listingType: l.type,
            images: l.listingImages.map(img => ({
                id: img.id,
                imageUrl: img.imageUrl,
                thumbnailUrl: img.thumbnailUrl
            })),
            location: "TBD", // Placeholder
            isTradeable: l.isTradable,
            viewsCount: l.viewsCount,
            isFavorited: favoritedListingIds.has(l.id),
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

export const updateListing = async (req: Request, res: Response) => {
    try {
        const userId = requireAuth(req);
        if (!userId) {
            return res.status(401).json({ error: 'Unauthorized' });
        }

        const listingId = parseInt(req.params.listingId as string);
        if (isNaN(listingId)) {
            return res.status(400).json({ error: 'Invalid listingId' });
        }

        const existing = await prisma.listing.findUnique({
            where: { id: listingId },
            select: { id: true, userId: true, status: true },
        });

        if (!existing) {
            return res.status(404).json({ error: 'Listing not found' });
        }

        if (existing.userId !== userId) {
            return res.status(403).json({ error: 'Forbidden' });
        }

        const body = req.body ?? {};

        const nextTitle = typeof body.title === 'string' ? body.title.trim() : undefined;
        const nextDescription = typeof body.description === 'string' ? body.description.trim() : undefined;

        const rawPrice = body.price;
        const nextPrice =
            rawPrice === undefined
                ? undefined
                : typeof rawPrice === 'number'
                    ? String(rawPrice)
                    : typeof rawPrice === 'string'
                        ? rawPrice.trim()
                        : undefined;

        const rawListingType = body.listingType ?? body.type;
        const nextType = rawListingType === undefined ? undefined : String(rawListingType ?? '').trim().toUpperCase();

        const rawIsTradeable = body.isTradeable ?? body.isTradable;
        const nextIsTradable = rawIsTradeable === undefined ? undefined : parseBoolean(rawIsTradeable);

        const rawStatus = body.status;
        const nextStatus = rawStatus === undefined ? undefined : String(rawStatus ?? '').trim().toUpperCase();

        const categoryIdsRaw = body.categoryIds;
        const categoryIdsParsed = categoryIdsRaw === undefined ? undefined : parseCategoryIds(categoryIdsRaw);

        if (categoryIdsParsed === null) {
            return res.status(400).json({ error: 'Invalid categoryIds' });
        }

        if (nextType !== undefined && !['ITEM', 'SERVICE'].includes(nextType)) {
            return res.status(400).json({ error: 'Invalid listingType' });
        }

        if (nextIsTradable === null) {
            return res.status(400).json({ error: 'Invalid isTradeable' });
        }

        if (nextStatus !== undefined && !['ACTIVE', 'SOLD', 'INACTIVE'].includes(nextStatus)) {
            return res.status(400).json({ error: 'Invalid status' });
        }

        if (categoryIdsParsed && categoryIdsParsed.length > 3) {
            return res.status(400).json({ error: 'categoryIds can have at most 3 category IDs' });
        }

        if (categoryIdsParsed) {
            const uniqueCategoryIds = Array.from(new Set(categoryIdsParsed));
            if (uniqueCategoryIds.length !== categoryIdsParsed.length) {
                return res.status(400).json({ error: 'Duplicate categoryIds are not allowed' });
            }

            if (uniqueCategoryIds.length > 0) {
                const categories = await prisma.category.findMany({
                    where: { id: { in: uniqueCategoryIds } },
                    select: { id: true },
                });
                if (categories.length !== uniqueCategoryIds.length) {
                    const found = new Set(categories.map((c) => c.id));
                    const missing = uniqueCategoryIds.filter((id) => !found.has(id));
                    return res.status(400).json({ error: `Unknown categoryIds: ${missing.join(',')}` });
                }
            }
        }

        const hasAnyUpdate =
            nextTitle !== undefined ||
            nextDescription !== undefined ||
            nextPrice !== undefined ||
            nextType !== undefined ||
            nextIsTradable !== undefined ||
            nextStatus !== undefined ||
            categoryIdsRaw !== undefined;

        if (!hasAnyUpdate) {
            return res.status(400).json({ error: 'No fields to update' });
        }

        const updated = await prisma.listing.update({
            where: { id: listingId },
            data: {
                ...(nextTitle !== undefined ? { title: nextTitle } : {}),
                ...(nextDescription !== undefined ? { description: nextDescription } : {}),
                ...(nextPrice !== undefined ? { price: nextPrice } : {}),
                ...(nextType !== undefined ? { type: nextType as any } : {}),
                ...(nextIsTradable !== undefined ? { isTradable: nextIsTradable as boolean } : {}),
                ...(nextStatus !== undefined ? { status: nextStatus as any, soldAt: nextStatus === 'SOLD' ? new Date() : null } : {}),
                ...(categoryIdsParsed !== undefined
                    ? {
                        listingCategories: {
                            deleteMany: {},
                            create: categoryIdsParsed.map((categoryId, idx) => ({
                                categoryId,
                                displayOrder: idx,
                            })),
                        },
                    }
                    : {}),
            },
            include: {
                listingCategories: {
                    include: {
                        category: {
                            select: { id: true, name: true },
                        },
                    },
                    orderBy: { displayOrder: 'asc' },
                },
            },
        });

        return res.status(200).json({
            id: updated.id,
            userId: updated.userId,
            title: updated.title,
            description: updated.description,
            price: updated.price,
            listingType: updated.type,
            isTradeable: updated.isTradable,
            status: updated.status,
            categories: updated.listingCategories.map((lc) => ({
                id: lc.category.id,
                name: lc.category.name,
            })),
            updatedAt: updated.updatedAt,
        });
    } catch (error) {
        console.error('Error updating listing:', error);
        return res.status(500).json({ error: 'Internal server error' });
    }
};

export const deleteListing = async (req: Request, res: Response) => {
    try {
        const userId = requireAuth(req);
        if (!userId) {
            return res.status(401).json({ error: 'Unauthorized' });
        }

        const listingId = parseInt(req.params.listingId as string);
        if (isNaN(listingId)) {
            return res.status(400).json({ error: 'Invalid listingId' });
        }

        const existing = await prisma.listing.findUnique({
            where: { id: listingId },
            select: { id: true, userId: true },
        });

        if (!existing) {
            return res.status(404).json({ error: 'Listing not found' });
        }

        if (existing.userId !== userId) {
            return res.status(403).json({ error: 'Forbidden' });
        }

        // Delete all related records then the listing itself in a transaction.
        // The `offers` table exists in the DB but is not in the Prisma schema,
        // so we clean it up with a raw query.
        await prisma.$transaction([
            prisma.listingCategory.deleteMany({ where: { listingId } }),
            prisma.listingImage.deleteMany({ where: { listingId } }),
            prisma.favorite.deleteMany({ where: { listingId } }),
            prisma.review.deleteMany({ where: { listingId } }),
            prisma.recentViewed.deleteMany({ where: { listingId } }),
            prisma.message.updateMany({ where: { listingId }, data: { listingId: null } }),
            prisma.$executeRawUnsafe(`DELETE FROM offers WHERE "listingId" = $1`, listingId),
            prisma.listing.delete({ where: { id: listingId } }),
        ]);

        return res.status(204).send();
    } catch (error) {
        console.error('Error deleting listing:', error);
        return res.status(500).json({ error: 'Internal server error' });
    }
};

export const changeListingStatus = async (req: Request, res: Response) => {
    try {
        const userId = requireAuth(req);
        if (!userId) {
            return res.status(401).json({ error: 'Unauthorized' });
        }

        const listingId = parseInt(req.params.listingId as string);
        if (isNaN(listingId)) {
            return res.status(400).json({ error: 'Invalid listingId' });
        }

        const existing = await prisma.listing.findUnique({
            where: { id: listingId },
            select: { id: true, userId: true },
        });

        if (!existing) {
            return res.status(404).json({ error: 'Listing not found' });
        }

        if (existing.userId !== userId) {
            return res.status(403).json({ error: 'Forbidden' });
        }

        const rawStatus = typeof req.body?.status === 'string' ? req.body.status.trim().toUpperCase() : '';
        if (!['ACTIVE', 'SOLD', 'INACTIVE'].includes(rawStatus)) {
            return res.status(400).json({ error: 'Invalid status. Must be ACTIVE, SOLD, or INACTIVE.' });
        }

        const updated = await prisma.listing.update({
            where: { id: listingId },
            data: {
                status: rawStatus as ListingStatus,
                soldAt: rawStatus === 'SOLD' ? new Date() : null,
            },
            select: { id: true, status: true, soldAt: true },
        });

        return res.status(200).json({
            id: updated.id,
            status: updated.status,
            soldAt: updated.soldAt,
        });
    } catch (error) {
        console.error('Error changing listing status:', error);
        return res.status(500).json({ error: 'Internal server error' });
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
                listingTradeCategories: {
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

        let userId = req.session?.userId;
        if (!userId) {
            const mockUser = await prisma.user.findFirst();
            userId = mockUser?.id || 1;
        }

        if (userId) {
            const existingView = await prisma.recentViewed.findFirst({
                where: { userId, listingId }
            });
            if (existingView) {
                await prisma.recentViewed.update({
                    where: { id: existingView.id },
                    data: { clickedOn: new Date() }
                });
            } else {
                await prisma.recentViewed.create({
                    data: { userId, listingId }
                });
            }
        }

        let isFavorited = false;
        if (req.session?.userId) {
            const favorite = await prisma.favorite.findFirst({
                where: {
                    userId: req.session.userId,
                    listingId: listing.id
                }
            });
            if (favorite) {
                isFavorited = true;
            }
        }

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
            tradePreferences: listing.listingTradeCategories.map(tc => ({ id: tc.category.id, name: tc.category.name })),
            listingType: listing.type,
            images: listing.listingImages.map(img => ({ id: img.id, imageUrl: img.imageUrl, displayOrder: img.displayOrder })),
            location: "TBD",
            latitude: null,
            longitude: null,
            distance: null,
            isTradeable: listing.isTradable,
            status: listing.status,
            viewsCount: listing.viewsCount + 1, // Reflect latest state
            isFavorited,
            createdAt: listing.createdAt,
            updatedAt: listing.updatedAt
        };

        res.status(200).json(formattedListing);
    } catch (error) {
        console.error('Error fetching listing details:', error);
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

        const inferredBaseUrl = `${req.protocol}://${req.get('host')}`;
        const serverUrl = (process.env.API_URL && process.env.API_URL.trim()) || inferredBaseUrl;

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

