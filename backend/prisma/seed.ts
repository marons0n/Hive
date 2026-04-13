import 'dotenv/config';
import { ListingType, ListingStatus } from '@prisma/client';
import bcrypt from 'bcrypt';

import prisma from '../src/utils/prisma';

async function main() {
  console.log('Starting to seed database...');

  // 1. Clean existing tables using a sequential approach to avoid foreign key violations
  console.log('Cleaning up existing data...');
  await prisma.favorite.deleteMany();
  await prisma.review.deleteMany();
  await prisma.message.deleteMany();
  await prisma.conversation.deleteMany();
  await prisma.offer.deleteMany();
  await prisma.recentViewed.deleteMany();
  await prisma.recentSearch.deleteMany();
  await prisma.listingImage.deleteMany();
  await prisma.listingCategory.deleteMany();
  await prisma.listing.deleteMany();
  await prisma.category.deleteMany();
  await prisma.user.deleteMany();

  // 2. Create users
  console.log('Creating users...');
  const salt = await bcrypt.genSalt(10);
  const passwordHash = await bcrypt.hash('SecurePass123!', salt);

  const john = await prisma.user.create({
    data: {
      email: 'john.doe@lehigh.edu',
      passwordHash,
      firstName: 'John',
      lastName: 'Doe',
      university: 'Lehigh University',
      graduationYear: 2026,
      phoneNumber: '555-0100',
      profilePictureUrl: 'https://images.unsplash.com/photo-1599566150163-29194dcaad36?w=400&h=400&fit=crop',
      bio: 'CS major moving out, selling mostly tech and furniture.',
      rating: 4.8,
      totalReviews: 12,
    },
  });

  const sarah = await prisma.user.create({
    data: {
      email: 'sarah.smith@lehigh.edu',
      passwordHash,
      firstName: 'Sarah',
      lastName: 'Smith',
      university: 'Lehigh University',
      graduationYear: 2025,
      phoneNumber: '555-0101',
      profilePictureUrl: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=400&h=400&fit=crop',
      bio: 'Design student. I have an eye for good quality items.',
      rating: 4.9,
      totalReviews: 24,
    },
  });

  const mike = await prisma.user.create({
    data: {
      email: 'mike.williams@lehigh.edu',
      passwordHash,
      firstName: 'Mike',
      lastName: 'Williams',
      university: 'Lehigh University',
      graduationYear: 2027,
      phoneNumber: '555-0102',
      profilePictureUrl: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=400&h=400&fit=crop',
      bio: 'Just looking for good deals on campus.',
      rating: 4.5,
      totalReviews: 8,
    },
  });

  // 3. Create Categories
  console.log('Creating categories...');
  const catTech = await prisma.category.create({
    data: { name: 'Electronics', description: 'Laptops, phones, and other tech gadgets' },
  });

  const catFurniture = await prisma.category.create({
    data: { name: 'Furniture', description: 'Beds, desks, chairs, storage' },
  });

  const catClothing = await prisma.category.create({
    data: { name: 'Clothing', description: 'Jackets, shirts, pants, shoes' },
  });

  const catTextbooks = await prisma.category.create({
    data: { name: 'Textbooks', description: 'Course materials, textbooks, calculators' },
  });

  const catDorm = await prisma.category.create({
    data: { name: 'Dorm Essentials', description: 'Mini-fridges, microwaves, decor, organizers' },
  });

  const catTickets = await prisma.category.create({
    data: { name: 'Tickets & Events', description: 'Sports tickets, concerts, campus events' },
  });

  const catTransportation = await prisma.category.create({
    data: { name: 'Transportation', description: 'Bicycles, scooters, skateboards, carpool' },
  });

  const catFitness = await prisma.category.create({
    data: { name: 'Fitness & Sports', description: 'Workout gear, weights, sports equipment' },
  });

  const catServices = await prisma.category.create({
    data: { name: 'Services', description: 'Tutoring, moving help, cleaning, odd jobs' },
  });

  const catHousing = await prisma.category.create({
    data: { name: 'Housing & Subleases', description: 'Apartment subleases, room rentals' },
  });

  const catFree = await prisma.category.create({
    data: { name: 'Free', description: 'Items being given away for free' },
  });

  // 4. Create Listings with Images and Categories
  console.log('Creating listings...');
  
  const listing1 = await prisma.listing.create({
    data: {
      userId: john.id,
      title: 'MacBook Pro M1 2020',
      description: 'Perfect condition, used for coding. Battery health at 92%. Comes with original charger and box.',
      price: '850.00',
      type: ListingType.ITEM,
      isTradable: false,
      status: ListingStatus.ACTIVE,
      viewsCount: 145,
      listingImages: {
        create: [
          {
            imageUrl: 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?fit=crop&w=800&q=80',
            thumbnailUrl: 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?fit=crop&w=400&q=80',
            displayOrder: 0,
          }
        ]
      },
      listingCategories: {
        create: [{ categoryId: catTech.id, displayOrder: 0 }]
      }
    }
  });

  const listing2 = await prisma.listing.create({
    data: {
      userId: sarah.id,
      title: 'Vintage Leather Jacket',
      description: 'Beautiful brown leather jacket in great condition. Size Medium. Very warm and stylish.',
      price: '120.00',
      type: ListingType.ITEM,
      isTradable: true,
      status: ListingStatus.ACTIVE,
      viewsCount: 89,
      listingImages: {
        create: [
          {
            imageUrl: 'https://images.unsplash.com/photo-1551028719-00167b16eac5?fit=crop&w=800&q=80',
            thumbnailUrl: 'https://images.unsplash.com/photo-1551028719-00167b16eac5?fit=crop&w=400&q=80',
            displayOrder: 0,
          }
        ]
      },
      listingCategories: {
        create: [{ categoryId: catClothing.id, displayOrder: 0 }]
      }
    }
  });

  const listing3 = await prisma.listing.create({
    data: {
      userId: john.id,
      title: 'Mechanical Keyboard (Cherry MX Brown)',
      description: 'Used for a semester. Great tactile feedback without being too loud. RGB backlit.',
      price: '45.00',
      type: ListingType.ITEM,
      isTradable: true,
      status: ListingStatus.ACTIVE,
      viewsCount: 34,
      listingImages: {
        create: [
          {
            imageUrl: 'https://images.unsplash.com/photo-1595225476474-97560ac0526e?fit=crop&w=800&q=80',
            thumbnailUrl: 'https://images.unsplash.com/photo-1595225476474-97560ac0526e?fit=crop&w=400&q=80',
            displayOrder: 0,
          }
        ]
      },
      listingCategories: {
        create: [{ categoryId: catTech.id, displayOrder: 0 }]
      }
    }
  });

  const listing4 = await prisma.listing.create({
    data: {
      userId: mike.id,
      title: 'Wooden Study Desk',
      description: 'Sturdy wooden desk perfect for dorm rooms. Has 2 drawers. Minor scratches on surface.',
      price: '60.00',
      type: ListingType.ITEM,
      isTradable: false,
      status: ListingStatus.ACTIVE,
      viewsCount: 56,
      listingImages: {
        create: [
          {
            imageUrl: 'https://images.unsplash.com/photo-1518455027359-f3f8164ba6bd?fit=crop&w=800&q=80',
            thumbnailUrl: 'https://images.unsplash.com/photo-1518455027359-f3f8164ba6bd?fit=crop&w=400&q=80',
            displayOrder: 0,
          }
        ]
      },
      listingCategories: {
        create: [{ categoryId: catFurniture.id, displayOrder: 0 }]
      }
    }
  });

  // 5. Create Favorites (Simulating the test data the user wants to see populated)
  console.log('Creating favorites...');
  // Assuming John is our main test user if not otherwise logged in, give him some favorites.
  // And give some to Sarah.
  
  await prisma.favorite.createMany({
    data: [
      { userId: john.id, listingId: listing2.id }, // John favorited Sarah's jacket
      { userId: john.id, listingId: listing4.id }, // John favorited Mike's desk
      { userId: sarah.id, listingId: listing1.id }, // Sarah favorited John's Macbook
    ],
    skipDuplicates: true,
  });

  console.log('Database seeding completed successfully!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
