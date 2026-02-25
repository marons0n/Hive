import { Request, Response } from 'express';
import prisma from '../utils/prisma';

/**
 * GET /api/v1/home
 *
 * Aggregates data needed for the Home tab.
 *
 * Returns:
 *  - categories: same shape as GET /categories
 *  - recentlyViewed: same shape as GET /listings/recently-viewed (listings array)
 *  - forYou: same shape as GET /listings (content array), but trimmed
 */
export const getHome = async (req: Request, res: Response) => {
  try {
    // Categories
    const categories = await prisma.category.findMany({
      include: {
        _count: {
          select: { listingCategories: true },
        },
      },
    });

    const formattedCategories = categories.map((cat) => ({
      id: cat.id,
      name: cat.name,
      description: cat.description,
      listingCount: cat._count.listingCategories,
    }));

    // Recently viewed (same fallback behavior as listingController)
    let userId = req.session.userId;
    if (!userId) {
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
              take: 1,
            },
          },
        },
      },
    });

    const formattedRecentlyViewed = recentlyViewed.map((rv) => {
      const listing = rv.listing;
      const thumbnail =
        listing.listingImages[0]?.thumbnailUrl || listing.listingImages[0]?.imageUrl || null;

      return {
        id: listing.id,
        title: listing.title,
        price: listing.price,
        thumbnailUrl: thumbnail,
        viewedAt: rv.clickedOn,
      };
    });

    // For you: latest active listings
    const forYouSize = Math.min(parseInt((req.query.forYouSize as string) || '10', 10) || 10, 50);

    const forYouListings = await prisma.listing.findMany({
      where: { status: 'ACTIVE' },
      include: {
        user: {
          select: { id: true, firstName: true, lastName: true, profilePictureUrl: true },
        },
        listingCategories: {
          include: { category: true },
        },
        listingImages: {
          orderBy: { displayOrder: 'asc' },
          take: 1,
        },
      },
      orderBy: { createdAt: 'desc' },
      take: forYouSize,
    });

    const formattedForYou = forYouListings.map((l) => ({
      id: l.id,
      userId: l.userId,
      userName: `${l.user.firstName} ${l.user.lastName}`,
      userProfilePicture: l.user.profilePictureUrl,
      title: l.title,
      description: l.description,
      price: l.price,
      condition: 'GOOD',
      categories: l.listingCategories.map((lc) => ({ id: lc.category.id, name: lc.category.name })),
      images: l.listingImages.map((img) => ({ thumbnailUrl: img.thumbnailUrl || img.imageUrl })),
      location: 'TBD',
      isTradeable: l.isTradable,
      viewsCount: l.viewsCount,
      isFavorited: false,
      createdAt: l.createdAt,
    }));

    res.status(200).json({
      categories: formattedCategories,
      recentlyViewed: formattedRecentlyViewed,
      forYou: formattedForYou,
    });
  } catch (error) {
    console.error('Error fetching home data:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};
