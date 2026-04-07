import 'dotenv/config';
import prisma from './src/utils/prisma';

async function main() {
    console.log('Seeding fake data...');

    // Clear existing tables
    await prisma.offer.deleteMany();
    await prisma.message.deleteMany();
    await prisma.conversation.deleteMany();
    await prisma.listingImage.deleteMany();
    await prisma.listingCategory.deleteMany();
    await prisma.recentViewed.deleteMany();
    await prisma.recentSearch.deleteMany();
    await prisma.favorite.deleteMany();
    await prisma.review.deleteMany();
    await prisma.listing.deleteMany();
    await prisma.category.deleteMany();
    await prisma.user.deleteMany();

    // 1. Create a user
    const user = await prisma.user.create({
        data: {
            email: 'test@lehigh.edu',
            passwordHash: 'hashedpass',
            firstName: 'Lehigh',
            lastName: 'Student',
            university: 'Lehigh University',
            graduationYear: 2026,
            phoneNumber: '123-456-7890',
            rating: 5.0,
        }
    });

    const user2 = await prisma.user.create({
        data: {
            email: 'seller@lehigh.edu',
            passwordHash: 'hashedpass',
            firstName: 'Jane',
            lastName: 'Doe',
            university: 'Lehigh University',
            graduationYear: 2025,
            phoneNumber: '098-765-4321',
            rating: 4.8,
        }
    });

    // 2. Create categories
    const categoriesData = [
        { name: 'Clothes', description: 'Apparel and accessories' },
        { name: 'Textbooks', description: 'Course materials' },
        { name: 'Furniture', description: 'Dorm and apartment furniture' },
        { name: 'Electronics', description: 'Gadgets and devices' },
        { name: 'Services', description: 'Tutoring, moving, styling, etc.' },
    ];

    const createdCategories = [];
    for (const cat of categoriesData) {
        const createdCat = await prisma.category.create({ data: cat });
        createdCategories.push(createdCat);
    }

    // 3. Create listings
    const listingsData = [
        { title: 'Calculus Textbook', description: 'Used for Math 21', price: '$30', type: 'ITEM' as const, isTradable: false, status: 'ACTIVE' as const, userId: user2.id },
        { title: 'Desk Lamp', description: 'Great condition, adjustable', price: '$15', type: 'ITEM' as const, isTradable: true, status: 'ACTIVE' as const, userId: user2.id },
        { title: 'Computer Science Tutoring', description: 'Help with Java & C++', price: '$20/hr', type: 'SERVICE' as const, isTradable: false, status: 'ACTIVE' as const, userId: user2.id },
        { title: 'Graphic T-Shirt', price: '$10', description: 'Size M, worn once', type: 'ITEM' as const, isTradable: true, status: 'ACTIVE' as const, userId: user.id },
    ];

    const createdListings = [];
    for (const data of listingsData) {
        const listing = await prisma.listing.create({ data });
        createdListings.push(listing);

        // Add categories to listings (randomly picking one)
        const cat = createdCategories[Math.floor(Math.random() * createdCategories.length)];
        await prisma.listingCategory.create({
            data: {
                listingId: listing.id,
                categoryId: cat.id,
                displayOrder: 1,
            }
        });

        // Add fake images (optional but good for testing UI)
        await prisma.listingImage.create({
            data: {
                listingId: listing.id,
                imageUrl: 'https://via.placeholder.com/300',
                thumbnailUrl: 'https://via.placeholder.com/150',
                displayOrder: 0,
            }
        });
    }

    // 4. Create Recently Viewed
    await prisma.recentViewed.createMany({
        data: [
            { userId: user.id, listingId: createdListings[0].id },
            { userId: user.id, listingId: createdListings[1].id },
            { userId: user.id, listingId: createdListings[3].id },
        ]
    });

    // 5. Create an Offer & Conversation Flow
    const conversation = await prisma.conversation.create({
        data: {
            userAId: user.id,
            userBId: user2.id,
        }
    });

    const offer = await prisma.offer.create({
        data: {
            listingId: createdListings[0].id,
            buyerId: user.id,
            sellerId: user2.id,
            offeredPrice: 20.0,
            status: 'PENDING',
        }
    });

    await prisma.message.create({
        data: {
            conversationId: conversation.id,
            senderId: user.id,
            recipientId: user2.id,
            listingId: createdListings[0].id,
            offerId: offer.id,
            type: 'OFFER_INITIATED',
            content: 'Hi Jane! Would you take $20 for the Calculus Textbook?',
        }
    });

    console.log('Database seeded successfully!');
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
